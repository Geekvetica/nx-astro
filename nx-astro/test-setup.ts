import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Fails every spec file that reads a workspace file outside this project
 * which the `test` target does not hash: Nx would replay the cached result
 * after that file changes. It records the reads while the specs run, so no
 * list of files needs updating. Not seen: reads in a child process, and imports
 * into a module registry that Jest drops before the end, as with
 * `jest.resetModules()` and `jest.isolateModules()`.
 */

// require() returns the object the specs and the plugin call through; an
// import would give this file a copy, and replacing its functions no effect
const fs = require('node:fs') as typeof import('node:fs');
const { readdirSync, readFileSync, statSync } = fs;

const workspaceRoot = resolve(__dirname, '..');
const unhashedDirectories = ['.git', '.nx', 'node_modules'];
const reads = new Set<string>();

function recordRead(path: unknown): void {
  // A number is the descriptor of a file that was recorded when it was opened
  if (typeof path === 'number') return;
  const file = resolve(path instanceof URL ? fileURLToPath(path) : `${path}`);
  if (
    file.startsWith(workspaceRoot + sep) &&
    !file.startsWith(__dirname + sep) &&
    statSync(file, { throwIfNoEntry: false })?.isFile()
  ) {
    reads.add(relative(workspaceRoot, file).split(sep).join('/'));
  }
}

/** `cp` also copies directories, and need not call the functions below. */
function recordCopy(source: unknown): void {
  recordRead(source);
  const directory = source as string | URL;
  if (statSync(directory, { throwIfNoEntry: false })?.isDirectory()) {
    const root =
      directory instanceof URL ? fileURLToPath(directory) : directory;
    readdirSync(root, { encoding: 'utf-8', recursive: true }).forEach((name) =>
      recordRead(join(root, name)),
    );
  }
}

function opensForReading(flags: unknown): boolean {
  return typeof flags === 'number'
    ? (flags & fs.constants.O_WRONLY) === 0
    : typeof flags !== 'string' || /r|\+/.test(flags);
}

const restore: (() => void)[] = [];

function watch(
  target: object,
  name: string,
  record: (args: unknown[]) => void = ([path]) => recordRead(path),
): void {
  const functions = target as Record<string, (...args: unknown[]) => unknown>;
  const original = functions[name];
  functions[name] = function (this: unknown, ...args: unknown[]) {
    record(args);
    return original.apply(this, args);
  };
  restore.push(() => {
    functions[name] = original;
  });
}

for (const name of ['readFile', 'copyFile']) {
  watch(fs, name);
  watch(fs, `${name}Sync`);
  watch(fs.promises, name);
}
watch(fs, 'createReadStream');

const recordOpen = ([path, flags]: unknown[]) => {
  if (opensForReading(flags)) recordRead(path);
};
watch(fs, 'open', recordOpen);
watch(fs, 'openSync', recordOpen);
watch(fs.promises, 'open', recordOpen);

const recordCp = ([source]: unknown[]) => recordCopy(source);
watch(fs, 'cp', recordCp);
watch(fs, 'cpSync', recordCp);
watch(fs.promises, 'cp', recordCp);

// `test-environment.ts` moves this hook after those of the spec file
afterAll(() => {
  // The worker shares these functions with the next spec file
  restore.forEach((undo) => undo());
  // Jest reads imported files itself, but lists them in its module registry
  Object.keys(require.cache).forEach(recordRead);

  const project = JSON.parse(
    readFileSync(join(__dirname, 'project.json'), 'utf-8'),
  ) as { targets: { test: { inputs: unknown[] } } };
  const { inputs } = project.targets.test;
  const unhashed = [...reads]
    .filter(
      (file) =>
        !file.split('/').some((part) => unhashedDirectories.includes(part)),
    )
    .map((file) => `{workspaceRoot}/${file}`)
    .filter((input) => !inputs.includes(input))
    .sort();

  if (unhashed.length > 0) {
    throw new Error(
      [
        'This spec file reads workspace files that the nx-astro test target does not hash:',
        ...unhashed.map((input) => `  - ${input}`),
        'Add each one, as written here, to the inputs of the test target in nx-astro/project.json.',
      ].join('\n'),
    );
  }
});
