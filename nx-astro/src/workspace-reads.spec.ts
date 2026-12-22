import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

const workspaceRoot = join(__dirname, '..', '..');

/**
 * Node loads the code behind `cp` on its first call and keeps the fs functions
 * of that moment. An earlier spec file in the same worker can have made it.
 */
const loadCp = `data:text/javascript,${encodeURIComponent(`
  import { cpSync, promises } from 'node:fs';
  try { cpSync('missing', 'copy'); } catch {}
  await promises.cp('missing', 'copy').catch(() => {});
`)}`;

/** Runs a fixture as a spec of this project, with its real jest config. */
function runFixture(name: string, env: NodeJS.ProcessEnv) {
  const result = spawnSync(
    process.execPath,
    [
      '--import',
      loadCp,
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
      env: { ...process.env, ...env, FORCE_COLOR: '0' },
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
  // In the workspace but ignored by git. Real workspace files would make this
  // spec depend on files that the test target does not hash.
  const ignored = join(workspaceRoot, 'tmp');
  const files = [
    'after-all.txt',
    'copy-file.txt',
    'cp-directory/nested/file.txt',
    'cp-file.txt',
    'import-isolated.js',
    'import-isolated.json',
    'import-reset.js',
    'import-reset.json',
    'import.json',
    'open-append.txt',
    'open-promise.txt',
    'open-sync.txt',
    'read-promise.txt',
    'read-sync.txt',
    'stream.txt',
  ];
  let unhashed: string;

  beforeEach(() => {
    mkdirSync(ignored, { recursive: true });
    unhashed = mkdtempSync(join(ignored, 'unhashed-reads-'));
    for (const file of [...files, 'written.txt']) {
      mkdirSync(dirname(join(unhashed, file)), { recursive: true });
      writeFileSync(join(unhashed, file), '{}');
    }
  });

  afterEach(() => {
    rmSync(unhashed, { recursive: true, force: true });
  });

  it('fails a spec that reads files outside the test target inputs, naming each', () => {
    const { status, output } = runFixture('unhashed-reads', {
      UNHASHED_READS_DIR: unhashed,
    });
    const named = output.match(/^ +- \{workspaceRoot\}\/.+$/gm) ?? [];

    // The reads fail the spec file, not a test in it
    expect(output).toMatch(/3 passed, 3 total/);
    expect(status).toBe(1);
    expect([...new Set(named.map((line) => line.trim()))]).toEqual(
      files.map(
        (file) => `- {workspaceRoot}/tmp/${basename(unhashed)}/${file}`,
      ),
    );
  }, 60_000);
});
