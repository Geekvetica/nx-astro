import { ProjectGraphExternalNode } from '@nx/devkit';
import { vol } from 'memfs';
import { createSpecifierResolver } from './specifier-resolver';

jest.mock('fs', () => require('memfs').fs);
jest.mock('fs/promises', () => require('memfs').fs.promises);

const ROOT = '/workspace';

function resolverFor(
  files: Record<string, string>,
  projects: Record<string, string>,
  npm: string[] = [],
) {
  vol.reset();
  vol.fromJSON(files, ROOT);
  const externalNodes: Record<string, ProjectGraphExternalNode> = {};
  for (const name of npm) {
    externalNodes[`npm:${name}`] = {
      name: `npm:${name}`,
      type: 'npm',
      data: { packageName: name, version: '1.0.0' },
    };
  }
  return createSpecifierResolver({
    workspaceRoot: ROOT,
    projects: Object.fromEntries(
      Object.entries(projects).map(([name, root]) => [name, { root }]),
    ),
    externalNodes,
  });
}

const paths = (value: Record<string, string[]>, extra = {}) =>
  JSON.stringify({ compilerOptions: { paths: value, ...extra } });

const SOURCE = 'apps/app/src/pages/index.astro';
const PROJECTS = { app: 'apps/app', ui: 'libs/ui', shared: 'libs/shared' };

describe('createSpecifierResolver', () => {
  afterEach(() => vol.reset());

  describe('path mappings with several targets', () => {
    it('should use the first target that exists, like TypeScript', () => {
      const resolve = resolverFor(
        {
          'apps/app/tsconfig.json': paths({
            '@my/*': ['./overrides/*', '../../libs/*/src/index.ts'],
          }),
          'libs/ui/src/index.ts': '',
        },
        PROJECTS,
      );

      expect(resolve('@my/ui', SOURCE, 'app')).toBe('ui');
    });

    it('should prefer an existing target of the app itself over later ones', () => {
      const resolve = resolverFor(
        {
          'apps/app/tsconfig.json': paths({
            '@my/*': ['./overrides/*.ts', '../../libs/*/src/index.ts'],
          }),
          'apps/app/overrides/ui.ts': '',
          'libs/ui/src/index.ts': '',
        },
        PROJECTS,
      );

      expect(resolve('@my/ui', SOURCE, 'app')).toBe('app');
    });

    it('should not let an existing root project target shadow a later project target', () => {
      const resolve = resolverFor(
        {
          'tsconfig.base.json': paths({
            '@my/ui': ['dist/libs/ui', 'libs/ui/src/index.ts'],
          }),
          'dist/libs/ui/index.js': '',
          'libs/ui/src/index.ts': '',
        },
        { ...PROJECTS, root: '.' },
      );

      expect(resolve('@my/ui', SOURCE, 'app')).toBe('ui');
    });

    it('should accept extensionless files and directory indexes', () => {
      const resolve = resolverFor(
        {
          'tsconfig.base.json': paths({
            '@a': ['libs/ui/src/a'],
            '@b': ['libs/shared/src'],
          }),
          'libs/ui/src/a.astro': '',
          'libs/shared/src/index.mts': '',
        },
        PROJECTS,
      );

      expect(resolve('@a', SOURCE, 'app')).toBe('ui');
      expect(resolve('@b', SOURCE, 'app')).toBe('shared');
    });

    it('should fall back to a missing target of another project', () => {
      const resolve = resolverFor(
        { 'tsconfig.base.json': paths({ '@my/ui': ['libs/ui/src/index.ts'] }) },
        PROJECTS,
      );

      expect(resolve('@my/ui', SOURCE, 'app')).toBe('ui');
    });

    it('should not resolve a missing target to the source project or the root project', () => {
      const resolve = resolverFor(
        {
          'tsconfig.base.json': paths({
            '@self': ['apps/app/src/missing.ts'],
            '@root': ['tools/missing.ts'],
          }),
        },
        { ...PROJECTS, root: '.' },
      );

      expect(resolve('@self', SOURCE, 'app')).toBeUndefined();
      expect(resolve('@root', SOURCE, 'app')).toBeUndefined();
    });

    it('should not let a catch-all mapping hide workspace packages and npm', () => {
      const resolve = resolverFor(
        {
          'apps/app/tsconfig.json': paths({ '*': ['./types/*'] }),
          'libs/ui/package.json': JSON.stringify({ name: '@acme/ui' }),
        },
        PROJECTS,
        ['react'],
      );

      expect(resolve('@acme/ui', SOURCE, 'app')).toBe('ui');
      expect(resolve('react', SOURCE, 'app')).toBe('npm:react');
    });
  });

  describe('specifiers that look like they would be ignored', () => {
    it('should try path mappings for #, ~ and other prefixes first', () => {
      const resolve = resolverFor(
        {
          'tsconfig.base.json': paths({
            '#ui/*': ['libs/ui/src/*'],
            '~shared': ['libs/shared/src/index.ts'],
            'astro:custom': ['libs/ui/src/virtual.ts'],
          }),
        },
        PROJECTS,
      );

      expect(resolve('#ui/button', SOURCE, 'app')).toBe('ui');
      expect(resolve('~shared', SOURCE, 'app')).toBe('shared');
      expect(resolve('astro:custom', SOURCE, 'app')).toBe('ui');
    });

    it('should still ignore virtual modules, builtins and urls that no mapping matches', () => {
      const resolve = resolverFor({}, PROJECTS, ['fs', 'content']);

      for (const specifier of [
        'node:fs',
        'fs',
        'astro:content',
        'virtual:x',
        'https://x.dev/a.js',
        '/abs/path',
        '#internal',
      ]) {
        expect(resolve(specifier, SOURCE, 'app')).toBeUndefined();
      }
    });
  });

  describe('wildcard substitution', () => {
    it('should substitute only the first star and treat the match literally', () => {
      const resolve = resolverFor(
        { 'tsconfig.base.json': paths({ '@my/*': ['libs/*/src/*'] }) },
        PROJECTS,
      );

      // the second star stays literal; a "$&" in the match must not expand
      expect(resolve('@my/ui$&', SOURCE, 'app')).toBeUndefined();
      expect(resolve('@my/ui', SOURCE, 'app')).toBe('ui');
    });
  });

  it('should resolve relative imports across project roots', () => {
    const resolve = resolverFor({}, PROJECTS);

    expect(resolve('../../../../libs/ui/src/a.ts?raw', SOURCE, 'app')).toBe(
      'ui',
    );
    expect(resolve('../components/B.astro', SOURCE, 'app')).toBe('app');
  });
});
