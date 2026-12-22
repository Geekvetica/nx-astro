import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const workspaceRoot = join(__dirname, '..', '..');

/** Runs a fixture as a spec of this project, with its real jest config. */
function runFixture(name: string) {
  const result = spawnSync(
    process.execPath,
    [
      join(workspaceRoot, 'node_modules', 'jest', 'bin', 'jest.js'),
      '-c',
      'nx-astro/jest.config.ts',
      '--testMatch',
      `**/test-fixtures/${name}.fixture.ts`,
    ],
    {
      cwd: workspaceRoot,
      encoding: 'utf-8',
      // Nx forces colors, which would split the text to match
      env: { ...process.env, FORCE_COLOR: '0' },
    },
  );
  return { status: result.status, output: result.stdout + result.stderr };
}

/**
 * Guards the cache of this project's own test target: every workspace file a
 * spec reads outside the project must be an input, or Nx replays the result
 * of the old file. `test-setup.ts` checks the reads of every spec.
 */
describe('workspace files the specs read', () => {
  it('fails a spec that reads files outside the test target inputs, naming each', () => {
    const { status, output } = runFixture('unhashed-reads');
    const named = output.match(/^ +- \{workspaceRoot\}\/.+$/gm) ?? [];

    // The reads fail the spec file, not a test in it
    expect(output).toMatch(/2 passed, 2 total/);
    expect(status).toBe(1);
    expect([...new Set(named.map((line) => line.trim()))]).toEqual([
      '- {workspaceRoot}/CONTRIBUTING.md',
      '- {workspaceRoot}/LICENSE',
      '- {workspaceRoot}/README.md',
      '- {workspaceRoot}/RELEASING.md',
      '- {workspaceRoot}/SECURITY.md',
      '- {workspaceRoot}/SUPPORT.md',
      '- {workspaceRoot}/tsconfig.json',
    ]);
  }, 60_000);
});
