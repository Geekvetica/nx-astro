import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const workspaceRoot = fileURLToPath(
  new URL('../../../', import.meta.url),
);
export const outputRoot = join(workspaceRoot, 'dist', 'apps', 'site');

/** Every built file, as a URL path such as `docs/index.html`. */
export const files = readdirSync(outputRoot, {
  recursive: true,
  withFileTypes: true,
})
  .filter((entry) => entry.isFile())
  .map((entry) =>
    relative(outputRoot, join(entry.parentPath, entry.name))
      .split(sep)
      .join('/'),
  );

export const exists = (path) => existsSync(join(outputRoot, path));
export const read = (path) => readFileSync(join(outputRoot, path), 'utf-8');

const isRedirect = (path) => /<meta http-equiv="refresh"/.test(read(path));

/** Every built page, without the redirect stubs. */
export const pages = files.filter(
  (path) => path.endsWith('.html') && !isRedirect(path),
);
export const docsPages = pages.filter(
  (path) => path.startsWith('docs/') || path === '404.html',
);

const ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  '#39': "'",
  '#x3C': '<',
  '#x27': "'",
  nbsp: ' ',
};
export const decode = (text) =>
  text.replace(/&(#?\w+);/g, (entity, name) => ENTITIES[name] ?? entity);

/** The visible text of an HTML fragment, with collapsed whitespace. */
export function textOf(html) {
  let text = '';
  let inTag = false;
  for (const char of html) {
    if (char === '<') inTag = true;
    else if (char === '>') inTag = false;
    else if (!inTag) text += char;
  }
  return decode(text).replace(/\s+/g, ' ').trim();
}

/**
 * Drops what lies between each `open` and the next `close`, matched without
 * regard to case. `keep` keeps the opening tag itself, up to its `>`.
 */
function cut(html, open, close, keep = false) {
  const lower = html.toLowerCase();
  let result = '';
  let from = 0;
  for (;;) {
    const start = lower.indexOf(open, from);
    if (start < 0) return result + html.slice(from);
    const tagEnd = keep ? lower.indexOf('>', start) + 1 : start;
    const end = lower.indexOf(close, Math.max(tagEnd, start + open.length));
    result += html.slice(from, keep ? tagEnd : start);
    if (end < 0) return result;
    from = keep ? end : end + close.length;
  }
}

/** The attributes of every `<name …>` tag. */
export function tags(html, name) {
  const source = cut(
    // The source a code block's copy button copies, which may hold tags
    cut(html, '<!--', '-->').replace(/\sdata-code="[^"]*"/g, ''),
    '<script',
    '</script',
    true,
  );
  return [...source.matchAll(new RegExp(`<${name}\\b([^>]*)>`, 'g'))].map(
    ([, attributes]) =>
      Object.fromEntries(
        [
          ...attributes.matchAll(
            /([\w:-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g,
          ),
        ].map(([, key, double, single, bare]) => [
          key,
          decode(double ?? single ?? bare ?? ''),
        ]),
      ),
  );
}

export const creditLinks = (html) =>
  tags(html, 'a').filter(({ href }) =>
    /^https?:\/\/(www\.)?geekveti\.ca/.test(href ?? ''),
  );

/** Rows of the first table after the heading with the given id. */
export function tableAfter(html, headingId) {
  const start = html.indexOf(`id="${headingId}"`);
  if (start < 0) return undefined;
  const table = /<table[\s\S]*?<\/table>/.exec(html.slice(start))?.[0];
  return (
    table &&
    [...table.matchAll(/<tr[\s\S]*?<\/tr>/g)]
      .slice(1)
      .map(([row]) =>
        [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map(
          ([, cell]) => cell,
        ),
      )
  );
}
