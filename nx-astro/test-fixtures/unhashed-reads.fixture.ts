import {
  closeSync,
  copyFileSync,
  cpSync,
  createReadStream,
  mkdtempSync,
  openSync,
  readFileSync,
  rmSync,
} from 'fs';
import { cp, open, readFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { pathToFileURL } from 'url';

/**
 * Not part of the suite: `workspace-reads.spec.ts` runs it in its own jest
 * and expects `test-setup.ts` to fail it. That spec also creates the files
 * read here, and each one is read in another way.
 */
const workspaceRoot = join(__dirname, '..', '..');
const unhashed = process.env.UNHASHED_READS_DIR as string;

// Jest runs the root hooks in the order of their definition
afterAll(() => {
  readFileSync(join(unhashed, 'after-all.txt'));
});

describe('a spec that reads workspace files', () => {
  let outside: string;

  beforeEach(() => {
    outside = mkdtempSync(join(tmpdir(), 'unhashed-reads-'));
  });

  afterEach(() => {
    rmSync(outside, { recursive: true });
  });

  it('reads files that are not inputs', async () => {
    readFileSync(join(unhashed, 'read-sync.txt'), 'utf-8');
    await readFile(pathToFileURL(join(unhashed, 'read-promise.txt')));
    closeSync(openSync(join(unhashed, 'open-sync.txt'), 'r'));
    closeSync(openSync(join(unhashed, 'open-append.txt'), 'a+'));
    for await (const chunk of createReadStream(join(unhashed, 'stream.txt'))) {
      expect(chunk).toBeDefined();
    }
    await (await open(join(unhashed, 'open-promise.txt'))).close();
    copyFileSync(join(unhashed, 'copy-file.txt'), join(outside, 'copy.txt'));
    cpSync(join(unhashed, 'cp-file.txt'), join(outside, 'cp.txt'));
    await cp(join(unhashed, 'cp-directory'), join(outside, 'cp-directory'), {
      recursive: true,
    });
  });

  // Jest drops the first two module registries before the check runs
  it('imports files that are not inputs', () => {
    jest.isolateModules(() => {
      jest.requireActual(join(unhashed, 'import-isolated.js'));
      jest.requireActual(join(unhashed, 'import-isolated.json'));
    });
    jest.requireActual(join(unhashed, 'import-reset.js'));
    jest.requireActual(join(unhashed, 'import-reset.json'));
    jest.resetModules();
    jest.requireActual(join(unhashed, 'import.json'));
  });

  it('reads files that need no new input', () => {
    readFileSync(join(workspaceRoot, 'nx.json'), 'utf-8');
    readFileSync(join(__dirname, '..', 'package.json'), 'utf-8');
    readFileSync(join(workspaceRoot, 'node_modules', 'nx', 'package.json'));
    expect(() => readFileSync(join(workspaceRoot, 'missing.txt'))).toThrow();
    // Exists, but is opened only to write
    closeSync(openSync(join(unhashed, 'written.txt'), 'a'));
  });
});
