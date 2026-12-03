import {
  CreateDependenciesContext,
  DependencyType,
  FileData,
  ProjectConfiguration,
} from '@nx/devkit';
import { vol } from 'memfs';
import { createDependencies } from './dependencies';

jest.mock('fs', () => require('memfs').fs);
jest.mock('fs/promises', () => require('memfs').fs.promises);

const ROOT = '/workspace';

interface ContextOptions {
  files: Record<string, string>;
  projects: Record<string, string>;
  /** Files given to the plugin; defaults to every .astro file. */
  process?: string[];
  externalNodes?: string[];
}

function buildContext(options: ContextOptions): CreateDependenciesContext {
  vol.reset();
  vol.fromJSON(options.files, ROOT);

  const projects: Record<string, ProjectConfiguration> = {};
  for (const [name, root] of Object.entries(options.projects)) {
    projects[name] = { root };
  }

  const projectFileMap = (paths: string[]) => {
    const map: Record<string, FileData[]> = {};
    for (const name of Object.keys(projects)) map[name] = [];
    for (const file of paths) {
      const owner = Object.entries(options.projects)
        .filter(([, root]) => file.startsWith(`${root}/`))
        .sort(([, a], [, b]) => b.length - a.length)[0];
      if (owner) map[owner[0]].push({ file, hash: 'h' });
    }
    return map;
  };

  const allFiles = Object.keys(options.files);
  const toProcess =
    options.process ?? allFiles.filter((file) => file.endsWith('.astro'));

  const externalNodes: CreateDependenciesContext['externalNodes'] = {};
  for (const name of options.externalNodes ?? []) {
    externalNodes[name] = {
      name,
      type: 'npm',
      data: { packageName: name.replace('npm:', ''), version: '1.0.0' },
    };
  }

  return {
    workspaceRoot: ROOT,
    projects,
    externalNodes,
    nxJsonConfiguration: {},
    fileMap: {
      nonProjectFiles: [],
      projectFileMap: projectFileMap(allFiles),
    },
    filesToProcess: {
      nonProjectFiles: [],
      projectFileMap: projectFileMap(toProcess),
    },
  };
}

const run = (options: ContextOptions) =>
  createDependencies({}, buildContext(options));

const page = (imports: string) => `---\n${imports}\n---\n<p>page</p>\n`;

const baseTsconfig = (paths: Record<string, string[]>, extra = {}) =>
  JSON.stringify({ compilerOptions: { paths, ...extra } });

describe('createDependencies', () => {
  afterEach(() => vol.reset());

  it('should add a static dependency for an alias imported from an .astro file', async () => {
    const deps = await run({
      projects: { app: 'apps/app', ui: 'libs/ui' },
      files: {
        'tsconfig.base.json': baseTsconfig({
          '@my/ui': ['libs/ui/src/index.ts'],
        }),
        'apps/app/src/pages/index.astro': page(`import { x } from '@my/ui';`),
        'libs/ui/src/index.ts': 'export const x = 1;',
      },
    });

    expect(deps).toEqual([
      {
        source: 'app',
        target: 'ui',
        sourceFile: 'apps/app/src/pages/index.astro',
        type: DependencyType.static,
      },
    ]);
  });

  it('should return nothing and read no files when there are no .astro files to process', async () => {
    const context = buildContext({
      projects: { app: 'apps/app' },
      files: { 'apps/app/src/main.ts': `import '@my/ui';` },
    });
    const fs = require('fs');
    const read = jest.spyOn(fs, 'readFileSync');

    expect(await createDependencies({}, context)).toEqual([]);
    expect(read).not.toHaveBeenCalled();
    read.mockRestore();
  });

  it('should only analyse the files to process', async () => {
    const deps = await run({
      projects: { app: 'apps/app', ui: 'libs/ui' },
      files: {
        'tsconfig.base.json': baseTsconfig({
          '@my/ui': ['libs/ui/src/index.ts'],
        }),
        'apps/app/src/pages/a.astro': page(`import '@my/ui';`),
        'apps/app/src/pages/b.astro': page(`import '@my/ui';`),
      },
      process: ['apps/app/src/pages/b.astro'],
    });

    expect(deps.map((d) => 'sourceFile' in d && d.sourceFile)).toEqual([
      'apps/app/src/pages/b.astro',
    ]);
  });

  it('should resolve wildcard aliases', async () => {
    const deps = await run({
      projects: { app: 'apps/app', ui: 'libs/ui' },
      files: {
        'tsconfig.base.json': baseTsconfig({
          '@my/*': ['libs/*/src/index.ts'],
        }),
        'apps/app/src/pages/index.astro': page(`import '@my/ui';`),
      },
    });

    expect(deps).toHaveLength(1);
    expect(deps[0]).toMatchObject({ source: 'app', target: 'ui' });
  });

  it('should prefer the longest matching wildcard and exact matches', async () => {
    const deps = await run({
      projects: { app: 'apps/app', ui: 'libs/ui', shared: 'libs/shared' },
      files: {
        'tsconfig.base.json': baseTsconfig({
          '@my/*': ['libs/shared/src/*'],
          '@my/ui/*': ['libs/ui/src/*'],
        }),
        'apps/app/src/pages/index.astro': page(
          `import '@my/ui/button';\nimport '@my/other';`,
        ),
      },
    });

    expect(deps.map((d) => d.target).sort()).toEqual(['shared', 'ui']);
  });

  it('should respect the baseUrl of the root tsconfig', async () => {
    const deps = await run({
      projects: { app: 'apps/app', ui: 'libs/ui' },
      files: {
        'tsconfig.base.json': baseTsconfig(
          { '@my/ui': ['ui/src/index.ts'] },
          { baseUrl: 'libs' },
        ),
        'apps/app/src/pages/index.astro': page(`import '@my/ui';`),
      },
    });

    expect(deps).toHaveLength(1);
    expect(deps[0].target).toBe('ui');
  });

  it('should fall back to the root tsconfig.json and accept comments in it', async () => {
    const deps = await run({
      projects: { app: 'apps/app', ui: 'libs/ui' },
      files: {
        'tsconfig.json': `{
          // workspace aliases
          "compilerOptions": { "paths": { "@my/ui": ["./libs/ui/src/index.ts"], }, },
        }`,
        'apps/app/src/pages/index.astro': page(`import '@my/ui';`),
      },
    });

    expect(deps).toHaveLength(1);
  });

  it('should use the paths of the project tsconfig and what it extends', async () => {
    const deps = await run({
      projects: { app: 'apps/app', ui: 'libs/ui', theme: 'libs/theme' },
      files: {
        'apps/app/tsconfig.base.json': JSON.stringify({
          compilerOptions: {
            paths: { '@theme': ['../../libs/theme/src/x.ts'] },
          },
        }),
        'apps/app/tsconfig.json': JSON.stringify({
          extends: './tsconfig.base.json',
          compilerOptions: {
            baseUrl: '.',
            paths: { '@/*': ['./src/*'], '@ui': ['../../libs/ui/src/x.ts'] },
          },
        }),
        'apps/app/src/pages/index.astro': page(
          `import '@/components/Header.astro';\nimport '@ui';`,
        ),
      },
    });

    expect(deps.map((d) => d.target)).toEqual(['ui']);
  });

  it('should add dependencies for relative imports that cross project roots', async () => {
    const deps = await run({
      projects: { app: 'apps/app', ui: 'libs/ui' },
      files: {
        'apps/app/src/pages/index.astro': page(
          `import A from '../../../../libs/ui/src/A.astro';\nimport B from '../components/B.astro';`,
        ),
      },
    });

    expect(deps).toHaveLength(1);
    expect(deps[0]).toMatchObject({ source: 'app', target: 'ui' });
  });

  it('should add dependencies for workspace packages by package.json name', async () => {
    const deps = await run({
      projects: { app: 'apps/app', ui: 'libs/ui' },
      files: {
        'libs/ui/package.json': JSON.stringify({ name: '@acme/ui' }),
        'apps/app/package.json': JSON.stringify({ name: '@acme/app' }),
        'apps/app/src/pages/index.astro': page(
          `import '@acme/ui';\nimport '@acme/ui/button';\nimport '@acme/app';`,
        ),
      },
    });

    expect(deps.map((d) => d.target)).toEqual(['ui']);
  });

  it('should add dependencies on external npm nodes that exist', async () => {
    const deps = await run({
      projects: { app: 'apps/app' },
      externalNodes: ['npm:react', 'npm:@astrojs/react'],
      files: {
        'apps/app/src/pages/index.astro': page(
          `import R from 'react';\nimport 'react/jsx-runtime';\nimport I from '@astrojs/react/client.js';\nimport 'unknown-pkg';\nimport 'node:fs';\nimport 'astro:content';`,
        ),
      },
    });

    expect(deps.map((d) => d.target)).toEqual([
      'npm:react',
      'npm:@astrojs/react',
    ]);
  });

  it('should mark dynamic imports as dynamic dependencies', async () => {
    const deps = await run({
      projects: { app: 'apps/app', ui: 'libs/ui' },
      files: {
        'tsconfig.base.json': baseTsconfig({
          '@my/ui': ['libs/ui/src/index.ts'],
        }),
        'apps/app/src/pages/index.astro': `<script>const m = import('@my/ui');</script>`,
      },
    });

    expect(deps).toEqual([
      {
        source: 'app',
        target: 'ui',
        sourceFile: 'apps/app/src/pages/index.astro',
        type: DependencyType.dynamic,
      },
    ]);
  });

  it('should not add self dependencies or dependencies on unknown projects', async () => {
    const deps = await run({
      projects: { app: 'apps/app' },
      files: {
        'tsconfig.base.json': baseTsconfig({
          '@my/app': ['apps/app/src/index.ts'],
          '@my/ghost': ['libs/ghost/src/index.ts'],
        }),
        'apps/app/src/pages/index.astro': page(
          `import '@my/app';\nimport '@my/ghost';\nimport '../layouts/L.astro';`,
        ),
      },
    });

    expect(deps).toEqual([]);
  });

  it('should list each target once per file and type', async () => {
    const deps = await run({
      projects: { app: 'apps/app', ui: 'libs/ui' },
      files: {
        'tsconfig.base.json': baseTsconfig({ '@my/ui': ['libs/ui/src/i.ts'] }),
        'apps/app/src/pages/index.astro': page(
          `import a from '@my/ui';\nimport b from '@my/ui';`,
        ),
      },
    });

    expect(deps).toHaveLength(1);
  });

  it('should not throw for unreadable or malformed files and tsconfigs', async () => {
    const context = buildContext({
      projects: { app: 'apps/app', ui: 'libs/ui' },
      files: {
        'tsconfig.base.json': '{ not json',
        'apps/app/tsconfig.json': '{ "extends": "./missing.json" ',
        'apps/app/src/pages/broken.astro': `---\nimport { from '@my/ui\n<script>`,
        'apps/app/src/pages/ok.astro': page(
          `import '../../../../libs/ui/src/a.ts';`,
        ),
      },
    });
    context.filesToProcess.projectFileMap['app'].push({
      file: 'apps/app/src/pages/deleted.astro',
      hash: 'h',
    });

    const deps = await createDependencies({}, context);

    expect(deps).toHaveLength(1);
    expect(deps[0]).toMatchObject({ target: 'ui' });
  });

  it('should not throw when analysing a file fails unexpectedly', async () => {
    const extract = jest
      .spyOn(require('./utils/astro-imports'), 'extractAstroImports')
      .mockImplementationOnce(() => {
        throw new Error('boom');
      });
    const context = buildContext({
      projects: { app: 'apps/app', ui: 'libs/ui' },
      files: {
        'apps/app/src/pages/a.astro': page(`import '@my/a';`),
        'apps/app/src/pages/b.astro': page(
          `import '../../../../libs/ui/src/a.ts';`,
        ),
      },
    });

    const deps = await createDependencies({}, context);

    expect(deps.map((d) => 'sourceFile' in d && d.sourceFile)).toEqual([
      'apps/app/src/pages/b.astro',
    ]);
    extract.mockRestore();
  });
});
