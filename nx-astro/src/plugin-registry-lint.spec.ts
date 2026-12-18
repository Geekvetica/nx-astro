import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const workspaceRoot = join(__dirname, '..', '..');
const eslintBin = join(
  workspaceRoot,
  'node_modules',
  'eslint',
  'bin',
  'eslint.js',
);

type Registry = 'generators' | 'executors';
type Entries = Record<string, Record<string, string>>;

function readRegistry(registry: Registry): Record<Registry, Entries> {
  return JSON.parse(
    readFileSync(join(__dirname, '..', `${registry}.json`), 'utf-8'),
  );
}

// Lints the given content as if it were nx-astro/<registry>.json, so the
// rule resolves the entries' paths against the real plugin sources.
function lintRegistry(registry: Registry, content: unknown) {
  const result = spawnSync(
    process.execPath,
    [eslintBin, '--stdin', '--stdin-filename', `nx-astro/${registry}.json`],
    {
      cwd: workspaceRoot,
      input: JSON.stringify(content, null, 2),
      encoding: 'utf-8',
    },
  );
  return { status: result.status, output: result.stdout + result.stderr };
}

function withEntry(
  registry: Registry,
  name: string,
  change: (entry: Record<string, string>) => void,
) {
  const content = readRegistry(registry);
  change(content[registry][name]);
  return content;
}

describe('lint of the plugin registries', () => {
  it.each<Registry>(['generators', 'executors'])(
    'should pass on the current %s.json',
    (registry) => {
      const { status, output } = lintRegistry(registry, readRegistry(registry));

      expect(output).toBe('');
      expect(status).toBe(0);
    },
  );

  it.each([
    {
      registry: 'generators' as const,
      problem: 'a wrong schema path',
      change: (entry: Record<string, string>) => {
        entry.schema = './src/generators/application/missing.json';
      },
    },
    {
      registry: 'generators' as const,
      problem: 'a missing schema',
      change: (entry: Record<string, string>) => {
        delete entry.schema;
      },
    },
    {
      registry: 'generators' as const,
      problem: 'a missing factory',
      change: (entry: Record<string, string>) => {
        delete entry.factory;
      },
    },
    {
      registry: 'generators' as const,
      problem: 'a wrong factory path',
      change: (entry: Record<string, string>) => {
        entry.factory = './src/generators/application/missing';
      },
    },
    {
      registry: 'executors' as const,
      problem: 'a wrong schema path',
      change: (entry: Record<string, string>) => {
        entry.schema = './src/executors/build/missing.json';
      },
    },
    {
      registry: 'executors' as const,
      problem: 'a missing schema',
      change: (entry: Record<string, string>) => {
        delete entry.schema;
      },
    },
    {
      registry: 'executors' as const,
      problem: 'a missing implementation',
      change: (entry: Record<string, string>) => {
        delete entry.implementation;
      },
    },
    {
      registry: 'executors' as const,
      problem: 'a wrong implementation path',
      change: (entry: Record<string, string>) => {
        entry.implementation = './src/executors/build/missing';
      },
    },
  ])('should fail on $problem in $registry.json', ({ registry, change }) => {
    const entry = registry === 'generators' ? 'application' : 'build';
    const { status, output } = lintRegistry(
      registry,
      withEntry(registry, entry, change),
    );

    expect(output).toContain('@nx/nx-plugin-checks');
    expect(status).toBe(1);
  });

  it('should rerun when the ESLint config or packages it runs change', () => {
    const project = JSON.parse(
      readFileSync(join(__dirname, '..', 'project.json'), 'utf-8'),
    );
    const inputs: unknown[] = project.targets.test.inputs;
    const externalDependencies = inputs.flatMap((input) =>
      typeof input === 'object' &&
      input !== null &&
      'externalDependencies' in input
        ? (input as { externalDependencies: string[] }).externalDependencies
        : [],
    );

    expect(inputs).toContain('{workspaceRoot}/eslint.config.mjs');
    expect(externalDependencies).toEqual(
      expect.arrayContaining([
        'eslint',
        '@nx/eslint-plugin',
        'jsonc-eslint-parser',
      ]),
    );
  });
});
