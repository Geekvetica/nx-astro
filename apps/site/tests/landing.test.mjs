import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  creditLinks,
  exists,
  read,
  tags,
  textOf,
  workspaceRoot,
} from './site-output.mjs';

const html = read('index.html');
const manifest = JSON.parse(
  readFileSync(join(workspaceRoot, 'nx-astro', 'package.json'), 'utf-8'),
);

test('[256-S01] has the sections in the approved order', () => {
  const headings = [...html.matchAll(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/g)].map(
    ([, text]) => textOf(text),
  );
  assert.deepEqual(headings, [
    'Add Astro to your Nx monorepo.',
    'Generators, executors and inferred tasks for Astro projects.',
    'Four commands to a running app',
    'Start with the getting started guide.',
    'Who maintains this',
  ]);
  const features = [
    ...html.matchAll(/<h3\b[^>]*id="feature-[^>]*>([\s\S]*?)<\/h3>/g),
  ].map(([, text]) => textOf(text));
  assert.deepEqual(features, [
    'Generate a new Astro app',
    'Import an Astro project you already have',
    'Tasks inferred from your Astro config',
    'Cached builds and affected runs',
    'Share code between apps',
    'Supported versions',
  ]);
  assert.ok(textOf(html).includes('illustrative output'));
});

test('tells Yarn Classic users to add -W in the hero', () => {
  const hero = html.slice(
    html.indexOf('<section class="hero'),
    html.indexOf('</section>'),
  );
  assert.ok(
    textOf(hero).includes('Yarn Classic needs -W in a workspace root.'),
  );
});

test('[256-S02] shows the version and the ranges of the package', () => {
  const text = textOf(html);
  assert.ok(text.includes(`v${manifest.version}`));
  const ranges = [
    ['Nx', manifest.dependencies['@nx/devkit'], 'Range of @nx/devkit'],
    ['Astro', manifest.peerDependencies.astro, 'Peer range'],
  ];
  for (const [name, range, label] of ranges) {
    const [, from, until] = /^>=(\d+)\.0\.0 <(\d+)\.0\.0$/.exec(range);
    const last = Number(until) - 1;
    assert.ok(text.includes(`${label} ${range}`), `${label} ${range}`);
    assert.ok(
      text.includes(`${name} ${from} to ${last}`),
      `${name} ${from} to ${last}`,
    );
  }
});

test('[256-S03] lists the targets that the plugin infers', () => {
  const require = createRequire(import.meta.url);
  const { buildAstroTasks } = require(
    join(workspaceRoot, 'dist/nx-astro/src/utils/task-builder.js'),
  );
  const root = mkdtempSync(join(tmpdir(), 'site-targets-'));
  writeFileSync(
    join(root, 'package.json'),
    '{"devDependencies":{"vitest":"*"}}',
  );
  const names = ['dev', 'build', 'preview', 'check', 'test', 'sync'];
  const options = Object.fromEntries(
    names.map((name) => [`${name}TargetName`, name]),
  );
  const tasks = buildAstroTasks('apps/example', {}, options, root);
  rmSync(root, { recursive: true });

  const table =
    /<table\b[^>]*data-targets[\s\S]*?<\/table>/.exec(html)?.[0] ?? '';
  const shown = [
    ...table.matchAll(/<tr\b[^>]*data-target="(\w+)"[\s\S]*?<\/tr>/g),
  ].map(([row, name]) => {
    const cell = (label) =>
      textOf(
        new RegExp(`data-label="${label}"[^>]*>([\\s\\S]*?)</td>`).exec(row)[1],
      );
    return [
      name,
      cell('Cached'),
      cell('Runs first').replace(' of its dependencies', ''),
    ];
  });
  const expected = Object.entries(tasks).map(([name, { cache, dependsOn }]) => [
    name,
    cache ? 'yes' : 'no',
    dependsOn?.join(', ') ?? 'nothing',
  ]);
  assert.deepEqual(shown.sort(), expected.sort());
});

test('[256-S04] credits Geekvetica twice, late in the page', () => {
  const links = creditLinks(html);
  assert.equal(links.length, 2);
  for (const link of links) {
    assert.equal(link.href, 'https://geekveti.ca');
    assert.equal(link.target, '_blank');
    assert.equal(link.rel, 'noopener noreferrer');
    assert.equal(link['aria-label'], 'Geekvetica website');
  }
  assert.ok(
    html.indexOf('href="https://geekveti.ca"') >
      html.indexOf('Four commands to a running app'),
  );
  assert.ok(!textOf(html).includes('geekveti.ca'));
});

test('[273-S02] counts a copy of every command, with the command it copies', () => {
  const buttons = tags(html, 'button').filter(
    (button) => 'data-copy' in button,
  );
  assert.equal(buttons.length, 7);
  for (const button of buttons) {
    assert.equal(button['data-umami-event'], 'install-copy');
    assert.ok(
      button['aria-label'].startsWith(
        `Copy ${button['data-umami-event-command']} command`,
      ),
    );
  }
  assert.deepEqual(
    buttons.map((button) => button['data-umami-event-command']).sort(),
    ['dev', 'generate', 'generate', 'import', 'init', 'install', 'install'],
  );
});

test('[256-S04] has the page metadata', () => {
  const meta = Object.fromEntries(
    tags(html, 'meta').map(({ name, property, content }) => [
      name ?? property,
      content,
    ]),
  );
  const canonical = tags(html, 'link').find(({ rel }) => rel === 'canonical');
  assert.match(textOf(/<title>(.*?)<\/title>/.exec(html)[1]), /nx-astro/);
  assert.ok(meta.description.length > 50);
  assert.equal(canonical.href, 'https://nx-astro.geekveti.ca/');
  assert.equal(meta['og:url'], canonical.href);
  assert.equal(meta['twitter:card'], 'summary_large_image');
  const image = new URL(meta['og:image']);
  assert.equal(image.origin, 'https://nx-astro.geekveti.ca');
  assert.ok(exists(image.pathname.slice(1)));
});

test('keeps the spaces around inline code', () => {
  const glued = html.match(/[a-z,]<code\b|<\/code>[a-z0-9]/g) ?? [];
  assert.deepEqual(glued, []);
});

test('[278-S01] counts clicks on the GitHub and npm links with their placement', () => {
  const links = tags(html, 'a');
  const placements = (href, event) =>
    links
      .filter((link) => link.href === href)
      .map((link) => {
        assert.equal(link['data-umami-event'], event, href);
        assert.equal(link.target, '_blank', href);
        assert.match(link.rel ?? '', /\bnoopener\b/, href);
        return link['data-umami-event-placement'];
      })
      .sort();
  assert.deepEqual(
    placements('https://github.com/Geekvetica/nx-astro', 'repo-click'),
    ['closing', 'header', 'landing-footer'],
  );
  assert.deepEqual(
    placements(
      'https://www.npmjs.com/package/@geekvetica/nx-astro',
      'npm-click',
    ),
    ['landing-footer'],
  );
});
