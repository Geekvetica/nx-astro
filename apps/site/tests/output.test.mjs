import assert from 'node:assert/strict';
import { dirname, posix } from 'node:path';
import { test } from 'node:test';
import {
  creditLinks,
  docsPages,
  exists,
  files,
  pages,
  read,
  tags,
} from './site-output.mjs';

test('[255-S01] writes the documentation pages and a 404 page', () => {
  for (const page of [
    'docs/guides/getting-started/index.html',
    'docs/reference/generators/application/index.html',
    '404.html',
  ]) {
    assert.ok(exists(page), `${page} is missing`);
  }
});

test('[255-S02] ends every docs page with one Geekvetica credit', () => {
  assert.ok(docsPages.length >= 3);
  for (const page of docsPages.filter(
    (path) => path !== 'docs/help/index.html',
  )) {
    const links = creditLinks(read(page));
    assert.equal(links.length, 1, `${page} has ${links.length} credits`);
    assert.equal(links[0].href, 'https://geekveti.ca', page);
    assert.equal(links[0].target, '_blank', page);
    assert.equal(links[0].rel, 'noopener noreferrer', page);
    assert.equal(links[0]['aria-label'], 'Geekvetica website', page);

    const html = read(page);
    const footer = html.indexOf('<footer');
    assert.ok(
      footer >= 0 && html.indexOf('https://geekveti.ca"') > footer,
      `${page}: the credit is not in the footer`,
    );
  }
});

test('[255-S03] [257-S04] resolves every internal link and anchor', () => {
  const ids = new Map(
    pages.map((page) => [
      page,
      new Set(
        [...read(page).matchAll(/\sid="?([^"\s>]+)/g)].map(([, id]) => id),
      ),
    ]),
  );
  const broken = [];
  let checked = 0;
  for (const page of pages) {
    const base = new URL(
      `https://site.invalid/${page.replace(/index\.html$/, '')}`,
    );
    for (const { href } of tags(read(page), 'a')) {
      if (!href) continue;
      const url = new URL(href, base);
      if (url.origin !== base.origin) continue;
      checked += 1;
      const path = decodeURIComponent(url.pathname).slice(1);
      const target = [path, posix.join(path, 'index.html')].find((file) =>
        files.includes(file),
      );
      if (!target) broken.push(`${page}: ${href}`);
      else if (
        url.hash &&
        ids.has(target) &&
        !ids.get(target).has(decodeURIComponent(url.hash.slice(1)))
      ) {
        broken.push(`${page}: no id for ${href}`);
      }
    }
  }
  assert.ok(checked > 0);
  assert.deepEqual(broken, []);
});

test('[255-S04] loads no asset from another site', () => {
  const external = [];
  const check = (page, url) => {
    if (url && /^(https?:)?\/\//.test(url)) external.push(`${page}: ${url}`);
  };
  for (const page of pages) {
    const html = read(page);
    for (const name of [
      'script',
      'img',
      'source',
      'iframe',
      'video',
      'audio',
      'object',
      'embed',
    ]) {
      for (const { src, srcset, data } of tags(html, name)) {
        check(page, src);
        check(page, data);
        srcset
          ?.split(',')
          .forEach((candidate) => check(page, candidate.trim()));
      }
    }
    for (const { rel, href } of tags(html, 'link')) {
      if (!/\b(canonical|sitemap|alternate)\b/.test(rel ?? ''))
        check(page, href);
    }
  }
  for (const file of files.filter((path) => /\.(css|html)$/.test(path))) {
    for (const [, url] of read(file).matchAll(
      /(?:url\(|@import\s+)["']?((?:https?:)?\/\/[^"')\s;]+)/g,
    )) {
      check(file, url);
    }
  }
  assert.deepEqual(external, []);
});

test('[255-S04] ships the fonts', () => {
  for (const name of ['inter', 'plus-jakarta-sans', 'jetbrains-mono']) {
    assert.ok(
      files.some(
        (path) =>
          path.endsWith('.woff2') &&
          path.includes(name) &&
          dirname(path) !== '.',
      ),
      `${name} is missing`,
    );
  }
});

test('[255-S03] ships every stylesheet and script the pages load', () => {
  const missing = [];
  for (const page of pages) {
    const html = read(page);
    const urls = [
      ...tags(html, 'script').map(({ src }) => src),
      ...tags(html, 'img').map(({ src }) => src),
      ...tags(html, 'link')
        .filter(({ rel }) => /stylesheet|icon|modulepreload/.test(rel ?? ''))
        .map(({ href }) => href),
    ];
    for (const url of urls) {
      if (url?.startsWith('/') && !exists(url.slice(1)))
        missing.push(`${page}: ${url}`);
    }
  }
  assert.deepEqual(
    missing,
    [],
    'Remove apps/site/node_modules/.astro if its cached content is stale',
  );
});
