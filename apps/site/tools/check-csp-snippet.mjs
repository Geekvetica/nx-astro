/**
 * Fails unless a built hash snippet is exactly the one `set` line of script
 * hashes that apps/site/src/csp-hashes.mjs writes. nginx includes the snippet
 * as server config, so the image job runs this on the downloaded build before
 * the snippet goes into the image.
 *
 * Usage: node apps/site/tools/check-csp-snippet.mjs <snippet path>
 */
import { readFile } from 'node:fs/promises';
import { HASHES_VARIABLE, parseSnippet } from '../src/csp-hashes.mjs';

const path = process.argv[2];
if (!path) {
  console.error('usage: check-csp-snippet.mjs <snippet path>');
  process.exit(2);
}
const hashes = parseSnippet(await readFile(path, 'utf-8'));
if (hashes === undefined) {
  console.error(
    `${path} is not exactly one set $${HASHES_VARIABLE} line of script hashes`,
  );
  process.exit(1);
}
console.log(`${path}: ${hashes.split(' ').length} script hashes`);
