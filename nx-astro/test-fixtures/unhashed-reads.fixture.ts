import {
  closeSync,
  copyFileSync,
  createReadStream,
  mkdtempSync,
  openSync,
  readFileSync,
  rmSync,
} from 'fs';
import { open, readFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { pathToFileURL } from 'url';

/**
 * Not part of the suite: `workspace-reads.spec.ts` runs it in its own jest
 * and expects `test-setup.ts` to fail it. Each file is read in another way.
 */
const workspaceRoot = join(__dirname, '..', '..');

describe('a spec that reads workspace files', () => {
  it('reads files that are not inputs', async () => {
    readFileSync(join(workspaceRoot, 'LICENSE'), 'utf-8');
    await readFile(pathToFileURL(join(workspaceRoot, 'README.md')));
    closeSync(openSync(join(workspaceRoot, 'RELEASING.md'), 'r'));
    for await (const chunk of createReadStream(
      join(workspaceRoot, 'CONTRIBUTING.md'),
    )) {
      expect(chunk).toBeDefined();
    }
    await (await open(join(workspaceRoot, 'SUPPORT.md'))).close();
    const outside = mkdtempSync(join(tmpdir(), 'unhashed-reads-'));
    copyFileSync(join(workspaceRoot, 'SECURITY.md'), join(outside, 'copy.md'));
    rmSync(outside, { recursive: true });
    // An import does not go through the fs functions a spec can call
    jest.requireActual('../../tsconfig.json');
  });

  it('reads files that need no new input', () => {
    readFileSync(join(workspaceRoot, 'nx.json'), 'utf-8');
    readFileSync(join(__dirname, '..', 'package.json'), 'utf-8');
    readFileSync(join(workspaceRoot, 'node_modules', 'nx', 'package.json'));
    expect(() => readFileSync(join(workspaceRoot, 'missing.txt'))).toThrow();
    // Opened only to write, and left as it is
    closeSync(openSync(join(workspaceRoot, 'CHANGELOG.md'), 'a'));
  });
});
