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
/** The one file that nginx.conf includes, where the image holds it. */
const INCLUDED = `/usr/share/nginx/html/${SNIPPET_PATH}`;
/**
 * The tokens of an nginx config: quoted strings, comments, braces, semicolons
 * and bare words. As in nginx, a quote or a `#` inside a bare word is part of
 * the word, and so is the brace of `${name}`.
 */
const TOKEN =
  /"(?:\\[^]|[^"\\])*"|'(?:\\[^]|[^'\\])*'|#.*|[{};]|(?:\\[^]|\$\{|[^\s;{\\])+/g;
/**
 * A header value without escapes, which this reader does not resolve, and not
 * empty, because nginx sends no header then.
 */
const VALUE = /^(?:"([^"\\\n]+)"|'([^'\\\n]+)'|([^"'\\]+))$/;

/**
 * A word as nginx compares it: `"add_header"` names the same directive as
 * `add_header`.
 *
 * @param {string} word
 */
const unquote = (word) => word.replace(/^(["'])(.*)\1$/, '$2');

/**
 * Every directive that ends with a semicolon, with the names of the blocks
 * around it, outermost first. Its own name is unquoted, the other words are
 * as written. Throws where a missing semicolon would hide an `add_header`,
 * and on a second `server` block.
 *
 * @param {string} nginxConf
 * @returns {{ words: string[], blocks: string[] }[]}
 */
function directives(nginxConf) {
  const found = [];
  /** @type {string[]} */
  const blocks = [];
  let servers = 0;
  /** @type {string[]} */
  let words = [];
  const refuseUnfinished = () => {
    if (words.length > 0)
      throw new Error(`nginx.conf has no ; after "${words.join(' ')}"`);
  };
  /** @param {number} from the first word that cannot be an add_header */
  const refuseHidden = (from) => {
    if (words.includes('add_header', from))
      throw new Error(
        `nginx.conf has no ; before or after the add_header in "${words.join(' ')}"`,
      );
  };
  for (const [token] of nginxConf.matchAll(TOKEN)) {
    if (token.startsWith('#')) continue;
    if (token === ';') {
      refuseHidden(1);
      found.push({ words, blocks: [...blocks] });
      words = [];
    } else if (token === '{') {
      refuseHidden(0);
      // Each server sends only its own headers; the preview server is one.
      if (words[0] === 'server' && servers++ > 0)
        throw new Error('nginx.conf has more than one server block');
      blocks.push(words[0]);
      words = [];
    } else if (token === '}') {
      refuseUnfinished();
      blocks.pop();
    } else {
      words.push(words.length === 0 ? unquote(token) : token);
    }
  }
  refuseUnfinished();
  return found;
}

/**
 * Every `add_header` of an nginx config except Cache-Control, with
 * `$csp_script_hashes` taken from the snippet. nginx drops the inherited
 * headers in a block that has its own, so each must be directly in `server`.
 * Throws rather than return a policy with a missing piece.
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
  const sent = new Set();
  for (const { words, blocks } of directives(nginxConf)) {
    const [directive, first = '', raw = '', always] = words;
    const name = unquote(first);
    if (directive === 'include' && name !== INCLUDED)
      throw new Error(
        `nginx.conf includes ${name}, which this reader does not follow`,
      );
    if (directive === 'add_header_inherit')
      throw new Error(
        'nginx.conf uses add_header_inherit, which this reader does not follow',
      );
    if (directive !== 'add_header') continue;
    if (blocks.join() !== 'server')
      throw new Error(
        `nginx.conf has an add_header in ${blocks.join(' > ') || 'the top level'}, not directly in the server block`,
      );
    const match = VALUE.exec(raw);
    if (
      !match ||
      !/^[\w-]+$/.test(name) ||
      always !== 'always' ||
      words.length !== 4
    )
      throw new Error(
        `nginx.conf has an add_header that is not add_header <Name> "<value>" always;`,
      );
    if (SKIPPED.has(name.toLowerCase())) continue;
    const value = (match[1] ?? match[2] ?? match[3]).replaceAll(
      `$${HASHES_VARIABLE}`,
      hashes,
    );
    const unresolved = /\$\{?\w+/.exec(value);
    if (unresolved)
      throw new Error(`${name} uses ${unresolved[0]}, which only nginx knows`);
    // nginx sends a repeated header twice, which this record cannot hold.
    if (sent.has(name.toLowerCase()))
      throw new Error(`nginx.conf sets ${name} twice`);
    sent.add(name.toLowerCase());
    headers[name] = value;
  }
  return headers;
}

/**
 * Makes every response of a `ServerResponse` prototype carry `headers`, in
 * place of any same-named header that the server sets itself.
 *
 * @param {import('node:http').ServerResponse} prototype
 * @param {Record<string, string>} headers
 */
export function alwaysSend(prototype, headers) {
  /** @type {(this: unknown, status: number, ...rest: any[]) => any} */
  const writeHead = prototype.writeHead;
  const names = new Set(Object.keys(headers).map((name) => name.toLowerCase()));
  /** @param {string} name */
  const isOther = (name) => !names.has(name.toLowerCase());
  // `rest` is an optional reason, then optional headers, as an object or a
  // flat [name, value, …] array. Those win over setHeader, so drop ours there.
  prototype.writeHead = function (
    /** @type {number} */ status,
    /** @type {any[]} */ ...rest
  ) {
    const own = typeof rest.at(-1) === 'object' ? rest.pop() : undefined;
    const others = Array.isArray(own)
      ? own.filter((_, index) => isOther(own[index - (index % 2)]))
      : Object.fromEntries(
          Object.entries(own ?? {}).filter(([name]) => isOther(name)),
        );
    for (const [name, value] of Object.entries(headers))
      this.setHeader(name, value);
    return writeHead.call(this, status, ...rest, others);
  };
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
