// The security headers that the site image sends, read from its nginx.conf,
// so the preview server (serve.mjs) and the tests send and check the same ones.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  HASHES_VARIABLE,
  SNIPPET_PATH,
  parseSnippet,
} from '../src/csp-hashes.mjs';

export const NGINX_CONF = fileURLToPath(
  new URL('../container/nginx.conf', import.meta.url),
);

/** Set per path by nginx; the preview server keeps its own caching. */
const SKIPPED = new Set(['cache-control']);
const ADD_HEADER =
  /^[ \t]*add_header[ \t]+([\w-]+)[ \t]+(?:"([^"]*)"|([^\s"]+))[ \t]+always;/gm;

/**
 * Every `add_header` of an nginx config except Cache-Control, with
 * `$csp_script_hashes` taken from the snippet. Throws rather than return a
 * policy with a missing piece.
 *
 * @param {string} nginxConf
 * @param {string} snippetText
 * @returns {Record<string, string>}
 */
export function securityHeaders(nginxConf, snippetText) {
  const hashes = parseSnippet(snippetText);
  if (hashes === undefined)
    throw new Error(
      `The hash snippet is not one set $${HASHES_VARIABLE} line of script hashes`,
    );
  /** @type {Record<string, string>} */
  const headers = {};
  const uncommented = nginxConf.replace(/#.*$/gm, '');
  const directives = uncommented.match(/\badd_header\b/g) ?? [];
  const parsed = nginxConf.match(ADD_HEADER) ?? [];
  if (parsed.length !== directives.length)
    throw new Error(
      `nginx.conf has an add_header that is not one add_header <Name> "<value>" always; line`,
    );
  for (const [, name, quoted, bare] of nginxConf.matchAll(ADD_HEADER)) {
    if (SKIPPED.has(name.toLowerCase())) continue;
    const value = (quoted ?? bare).replaceAll(`$${HASHES_VARIABLE}`, hashes);
    const unresolved = /\$\w+/.exec(value);
    if (unresolved)
      throw new Error(`${name} uses ${unresolved[0]}, which only nginx knows`);
    headers[name] = value;
  }
  return headers;
}

/**
 * The headers for a build in `outDir`, from the image's nginx.conf.
 *
 * @param {string} outDir
 * @returns {Record<string, string>}
 */
export function readSecurityHeaders(outDir) {
  return securityHeaders(
    readFileSync(NGINX_CONF, 'utf-8'),
    readFileSync(join(outDir, SNIPPET_PATH), 'utf-8'),
  );
}
