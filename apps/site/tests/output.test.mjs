import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { test } from 'node:test';
import {
  creditLinks,
  docsPages,
  exists,
  files,
  pages,
  read,
  outputRoot,
  tags,
  textOf,
} from './site-output.mjs';

const TRACKER = '/umami/script.js';
const STATS_HOST = 'https://stats.geekvetica.cloud';
/** Umami 3.4.0's tracker (ghcr.io/umami-software/umami@sha256:85909afc...). */
const TRACKER_SHA256 =
  '654f12c7548be726eba5b71d5ef8bffc2a41a39a0053e2a49a847869ccd7ac3f';

test('[273-S01] loads the Umami tracker on every page', () => {
  assert.ok(pages.includes('index.html') && pages.includes('404.html'));
  for (const page of pages) {
    const trackers = tags(read(page), 'script').filter(
      ({ src }) => src === TRACKER,
    );
    assert.equal(trackers.length, 1, `${page} has ${trackers.length} trackers`);
    const [tracker] = trackers;
    assert.equal(
      tracker['data-website-id'],
      'f9f07bf4-3394-4fd6-b5ef-ad76cacb9b5d',
      page,
    );
    assert.equal(tracker['data-host-url'], STATS_HOST, page);
    assert.equal(tracker['data-domains'], 'nx-astro.geekveti.ca', page);
    assert.equal(tracker['data-do-not-track'], 'true', page);
    assert.ok('defer' in tracker, `${page}: the tracker is not deferred`);
  }
});

test('[277-AC1] checks Global Privacy Control before every send, on every page', () => {
  for (const page of pages) {
    const html = read(page);
    const [tracker] = tags(html, 'script').filter(({ src }) => src === TRACKER);
    const guard = tracker['data-before-send'];
    assert.ok(guard, `${page}: the tracker has no before-send guard`);
    const defined = html.indexOf(`window.${guard}=`);
    assert.ok(
      defined >= 0 && defined < html.indexOf(TRACKER),
      `${page}: the guard is not defined before the tracker`,
    );
  }
});

test('[277-AC2] keeps query strings out of the statistics on every page', () => {
  for (const page of pages) {
    const [tracker] = tags(read(page), 'script').filter(
      ({ src }) => src === TRACKER,
    );
    assert.equal(tracker['data-exclude-search'], 'true', page);
  }
});

test('[273-S08] serves the pinned Umami tracker from the site itself', () => {
  for (const page of pages) {
    const trackers = tags(read(page), 'script').filter(({ src }) =>
      src?.includes('umami'),
    );
    assert.equal(trackers.length, 1, page);
    assert.equal(trackers[0].src, '/umami/script.js', page);
    assert.equal(trackers[0]['data-host-url'], STATS_HOST, page);
  }
  const hash = createHash('sha256')
    .update(readFileSync(join(outputRoot, 'umami', 'script.js')))
    .digest('hex');
  assert.equal(hash, TRACKER_SHA256, 'the vendored tracker changed');
  assert.ok(exists('umami/LICENSE'), 'the Umami licence is missing');
});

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

test('[273-S03] marks every credit link as a credit-click with its placement', () => {
  const placements = (page) =>
    creditLinks(read(page)).map((link) => {
      assert.equal(link['data-umami-event'], 'credit-click', page);
      return link['data-umami-event-placement'];
    });
  assert.deepEqual(placements('index.html').sort(), [
    'landing-footer',
    'maintainer',
  ]);
  assert.ok(docsPages.length >= 3);
  assert.ok(docsPages.includes('docs/help/index.html'));
  for (const page of docsPages) {
    const expected =
      page === 'docs/help/index.html'
        ? ['docs-footer', 'help']
        : ['docs-footer'];
    assert.deepEqual(placements(page).sort(), expected, page);
  }
});

test('[278-S02] counts clicks on the docs header GitHub link', () => {
  for (const page of docsPages) {
    const links = tags(read(page), 'a').filter(
      ({ href }) => href === 'https://github.com/Geekvetica/nx-astro',
    );
    assert.ok(links.length >= 1, `${page} has no GitHub link`);
    for (const link of links) {
      assert.equal(link['data-umami-event'], 'repo-click', page);
      assert.equal(link['data-umami-event-placement'], 'docs-header', page);
      assert.equal(link.target, '_blank', page);
      assert.match(link.rel ?? '', /\bnoopener\b/, page);
    }
    const names = [
      ...read(page).matchAll(
        /<a\b[^>]*href="https:\/\/github\.com\/Geekvetica\/nx-astro"[^>]*>([\s\S]*?)<\/a>/g,
      ),
    ].map(([, inner]) => textOf(inner));
    assert.deepEqual(
      [...new Set(names)],
      ['nx-astro on GitHub'],
      `${page}: the GitHub link has no accessible name`,
    );
  }
});

test('[273-S05] explains what is counted on a Privacy page that every footer links to', () => {
  assert.ok(exists('docs/privacy/index.html'), 'docs/privacy is missing');
  const text = textOf(read('docs/privacy/index.html')).toLowerCase();
  for (const term of [
    'cookies',
    'ip address',
    'do not track',
    'global privacy control',
    'query string',
    'page views',
    'install',
    'credit',
    'stats.geekvetica.cloud',
  ]) {
    assert.ok(text.includes(term), `the Privacy page lacks "${term}"`);
  }
  for (const page of ['index.html', ...docsPages]) {
    const links = tags(read(page), 'a').filter(
      ({ href }) => href === '/docs/privacy/',
    );
    assert.ok(links.length >= 1, `${page} does not link to the Privacy page`);
  }
});

test('[278-S03] names the GitHub and npm click events on the Privacy page', () => {
  const text = textOf(read('docs/privacy/index.html'));
  for (const event of ['repo-click', 'npm-click']) {
    assert.ok(text.includes(event), `the Privacy page lacks ${event}`);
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

/** An asset URL on another site. */
const isOutside = (url) => /^(https?:)?\/\//.test(url);

test('[273-S04] loads no script from another origin, the tracker included', () => {
  for (const url of [
    'https://stats.geekvetica.cloud/script.js',
    '//stats.geekvetica.cloud/script.js',
    'http://example.com/script.js',
  ]) {
    assert.equal(isOutside(url), true, url);
  }
  assert.equal(isOutside('/umami/script.js'), false);
  for (const page of pages) {
    const html = read(page);
    for (const { src } of tags(html, 'script')) {
      assert.ok(!src || !isOutside(src), `${page}: script ${src}`);
    }
    // The stats host is only ever the tracker's data-host-url
    const hosts = [...html.matchAll(/stats\.geekvetica\.cloud/g)].length;
    const asHostUrl = tags(html, 'script').filter(
      (tag) => tag['data-host-url'] === STATS_HOST,
    ).length;
    if (!page.startsWith('docs/privacy/'))
      assert.equal(hosts, asHostUrl, `${page}: stats host used elsewhere`);
  }
});

test('[255-S04] loads no asset from another site', () => {
  const external = [];
  const check = (page, url) => {
    if (url && isOutside(url)) external.push(`${page}: ${url}`);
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
