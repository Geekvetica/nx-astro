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
  tableAfter,
  tags,
  textOf,
  workspaceRoot,
} from './site-output.mjs';

const PAGES = [
  'guides/configuration',
  'guides/ci-and-caching',
  'guides/examples',
  'guides/migration',
  'guides/how-it-works',
  'reference/compatibility',
  'help',
];

test('[258-S01] has every page, linked from the sidebar', () => {
  const links = new Set(
    tags(read('docs/guides/getting-started/index.html'), 'a').map(
      ({ href }) => href,
    ),
  );
  for (const page of PAGES) {
    assert.ok(exists(`docs/${page}/index.html`), `${page} is missing`);
    assert.ok(links.has(`/docs/${page}/`), `${page} is not in the sidebar`);
  }
});

test('[258-S01] links the help page from the landing page', () => {
  const links = tags(read('index.html'), 'a').map(({ href }) => href);
  assert.ok(links.includes('/docs/help/'));
});

test('[258-S02] states the Nx and Astro ranges of the package', () => {
  const { dependencies, peerDependencies } = JSON.parse(
    readFileSync(join(workspaceRoot, 'nx-astro/package.json'), 'utf-8'),
  );
  const rows = tableAfter(
    read('docs/reference/compatibility/index.html'),
    'nx-and-astro',
  ).map((row) => row.map(textOf));
  assert.deepEqual(
    Object.fromEntries(rows.map(([name, range]) => [name, range])),
    { Nx: dependencies['@nx/devkit'], Astro: peerDependencies.astro },
  );
});

/** The target name that each executor gets without plugin options. */
async function defaultTargetNames() {
  const require = createRequire(import.meta.url);
  const { createNodesV2 } = require(
    join(workspaceRoot, 'dist/nx-astro/src/index.js'),
  );
  const root = mkdtempSync(join(tmpdir(), 'site-nodes-'));
  try {
    writeFileSync(join(root, 'astro.config.mjs'), 'export default {};\n');
    writeFileSync(
      join(root, 'package.json'),
      '{"name":"example","devDependencies":{"vitest":"*"}}',
    );
    const [[, { projects }]] = await createNodesV2[1](
      ['astro.config.mjs'],
      undefined,
      { workspaceRoot: root, nxJsonConfiguration: {} },
    );
    const [project] = Object.values(projects);
    return Object.fromEntries(
      Object.entries(project.targets).map(([target, { executor }]) => [
        executor.split(':')[1],
        target,
      ]),
    );
  } finally {
    rmSync(root, { recursive: true });
  }
}

test('[258-S03] documents the plugin options with their defaults', async () => {
  const types = readFileSync(
    join(workspaceRoot, 'dist/nx-astro/src/types/plugin-options.d.ts'),
    'utf-8',
  );
  const names = [...types.matchAll(/^\s*(\w+)\?:\s*string;/gm)].map(
    ([, name]) => name,
  );
  assert.ok(names.length > 0);
  const defaults = await defaultTargetNames();
  const rows = tableAfter(
    read('docs/guides/configuration/index.html'),
    'plugin-options',
  ).map((row) => row.map(textOf));
  assert.deepEqual(
    rows.map(([name, value]) => [name, value]).sort(),
    names
      .map((name) => [name, defaults[name.replace(/TargetName$/, '')]])
      .sort(),
  );
});

test('[258-S04] has one Geekvetica link in the help text and one in the footer', () => {
  const html = read('docs/help/index.html');
  assert.equal(creditLinks(html).length, 2);
  const footer = html.indexOf('<footer');
  const [first, second] = [...html.matchAll(/https:\/\/geekveti\.ca"/g)].map(
    ({ index }) => index,
  );
  assert.ok(first < footer && second > footer);
  for (const { target, rel } of creditLinks(html)) {
    assert.equal(target, '_blank');
    assert.equal(rel, 'noopener noreferrer');
  }
});

test('[274-S07] gives every package-manager tab group a bun tab', () => {
  const html = read('docs/guides/getting-started/index.html');
  const synced = html
    .split('<starlight-tabs data-sync-key="package-manager"')
    .slice(1)
    .map((group) => group.slice(0, group.indexOf('</starlight-tabs>')));
  assert.equal(synced.length, 3);
  for (const group of synced) {
    assert.match(group, />\s*bun\s*</);
  }
  for (const command of [
    '--pm=bun',
    'bun add -d @geekvetica/nx-astro',
    'bun add -d @astrojs/check',
  ]) {
    assert.ok(textOf(html).includes(command), `missing ${command}`);
  }
});
