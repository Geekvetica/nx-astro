/**
 * The hashes of the site's inline scripts, for the Content-Security-Policy
 * that apps/site/container/nginx.conf sends.
 *
 * Starlight and the landing page render inline scripts whose bodies change
 * with every Astro or Starlight release, and Astro's own `security.csp` does
 * not hash Starlight's `is:inline` scripts. So after each build this
 * integration hashes every inline script of the finished pages and writes them
 * as an nginx snippet, which nginx.conf includes into `script-src`:
 * docs/decisions/maintenance/DEC-OPS-007-csp-script-hashes.md.
 */
import { createHash } from 'node:crypto';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Where the snippet lands, relative to the build output. */
export const SNIPPET_PATH = '_nginx/csp-script-hashes.conf';
/** The nginx variable that the snippet sets and nginx.conf uses. */
export const HASHES_VARIABLE = 'csp_script_hashes';

const INLINE_SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi;
const HAS_SRC = /(?:^|\s)src\s*=/i;

const hash = (body) =>
  `'sha256-${createHash('sha256').update(body).digest('base64')}'`;

/** The sorted, unique CSP hash sources of the inline scripts in a page. */
export function inlineScriptHashes(html) {
  const hashes = new Set();
  for (const [, attributes, body] of html.matchAll(INLINE_SCRIPT)) {
    if (!HAS_SRC.test(attributes)) hashes.add(hash(body));
  }
  return [...hashes].sort();
}

/** The nginx snippet that sets the hash list. */
export function snippet(hashes) {
  const sources = [...new Set(hashes)].sort().join(' ');
  return `set $${HASHES_VARIABLE} "${sources}";\n`;
}

const HASH_SOURCE = "'sha256-[A-Za-z0-9+/]+={0,2}'";
/**
 * nginx includes the snippet as server config, so it must be exactly the one
 * line that `snippet` writes, with nothing but hash sources in it.
 */
const SNIPPET = new RegExp(
  `^set \\$${HASHES_VARIABLE} "(${HASH_SOURCE}(?: ${HASH_SOURCE})*)";\\n?$`,
);

/**
 * The hash list that a snippet sets, or undefined unless the snippet is
 * exactly one `set` line of hash sources.
 */
export function parseSnippet(text) {
  return SNIPPET.exec(text)?.[1];
}

async function htmlFiles(dir) {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
    .map((entry) => join(entry.parentPath, entry.name));
}

/** Astro integration that writes the snippet after every build. */
export function cspHashes() {
  return {
    name: 'nx-astro-site:csp-hashes',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const hashes = [];
        for (const file of await htmlFiles(root)) {
          hashes.push(...inlineScriptHashes(await readFile(file, 'utf-8')));
        }
        const target = join(root, SNIPPET_PATH);
        await mkdir(join(target, '..'), { recursive: true });
        await writeFile(target, snippet(hashes));
        logger.info(
          `${new Set(hashes).size} inline script hashes in ${SNIPPET_PATH}`,
        );
      },
    },
  };
}
