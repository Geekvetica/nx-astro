import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  pages,
  read,
  tableAfter,
  tags,
  textOf,
  workspaceRoot,
} from './site-output.mjs';

const pluginRoot = join(workspaceRoot, 'nx-astro');
const json = (path) =>
  JSON.parse(readFileSync(join(pluginRoot, path), 'utf-8'));

const registries = {
  generators: json('generators.json').generators,
  executors: json('executors.json').executors,
};
const entries = Object.entries(registries).flatMap(([kind, registry]) =>
  Object.entries(registry).map(([name, { schema }]) => ({
    kind,
    name,
    schema: json(schema),
    page: `docs/reference/${kind}/${name}/index.html`,
  })),
);

function typeOf({ type, oneOf }) {
  return (oneOf ?? [{ type }]).map((option) => option.type).join(' | ');
}

function defaultOf(property) {
  return 'default' in property ? String(property.default) : 'none';
}

/** The options table of a page, as `{ name, required, deprecated, type, default }`. */
function documentedOptions(page) {
  const rows = tableAfter(read(page), 'options');
  assert.ok(rows, `${page} has no options table`);
  return rows.map(([option, type, value, description]) => ({
    name: textOf(/<code[^>]*>([\s\S]*?)<\/code>/.exec(option)[1]),
    required: /\(required\)/.test(textOf(option)),
    deprecated: /^Deprecated/.test(textOf(description)),
    type: textOf(type),
    default: textOf(value),
    description: textOf(description),
  }));
}

test('[257-S01] has one page per generator and executor, and no other', () => {
  for (const kind of Object.keys(registries)) {
    const documented = pages
      .map((page) => page.match(`^docs/reference/${kind}/([^/]+)/`)?.[1])
      .filter(Boolean);
    assert.deepEqual(
      documented.sort(),
      Object.keys(registries[kind]).sort(),
      kind,
    );
  }
});

test('[257-S01] lists every generator and executor in the sidebar', () => {
  const links = new Set(
    tags(read('docs/guides/getting-started/index.html'), 'a').map(
      ({ href }) => href,
    ),
  );
  for (const { page } of entries) {
    const url = `/${page.replace('index.html', '')}`;
    assert.ok(links.has(url), `${url} is not linked`);
  }
});

for (const { kind, name, schema, page } of entries) {
  test(`[257-S02] documents the options of the ${name} ${kind.slice(0, -1)}`, () => {
    const expected = Object.entries(schema.properties).map(
      ([option, property]) => ({
        name: option,
        required: (schema.required ?? []).includes(option),
        type: typeOf(property),
        default: defaultOf(property),
      }),
    );
    const documented = documentedOptions(page).map(
      ({ name, required, type, default: value }) => ({
        name,
        required,
        type,
        default: value,
      }),
    );
    const byName = (a, b) => a.name.localeCompare(b.name);
    assert.deepEqual(documented.sort(byName), expected.sort(byName));
  });

  test(`[257-S02] names every allowed value of the ${name} ${kind.slice(0, -1)}`, () => {
    const documented = new Map(
      documentedOptions(page).map((option) => [option.name, option]),
    );
    for (const [option, { enum: values = [] }] of Object.entries(
      schema.properties,
    )) {
      for (const value of values) {
        assert.ok(
          documented.get(option)?.description.includes(value),
          `${option} does not name ${value}`,
        );
      }
    }
  });

  test(`[257-S03] marks the deprecated options of the ${name} ${kind.slice(0, -1)}`, () => {
    const expected = Object.entries(schema.properties)
      .filter(([, property]) => property['x-deprecated'])
      .map(([option]) => option);
    const documented = documentedOptions(page)
      .filter(({ deprecated }) => deprecated)
      .map(({ name }) => name);
    assert.deepEqual(documented.sort(), expected.sort());
  });
}

for (const { kind, name, page } of entries.filter(
  ({ kind }) => kind === 'generators',
)) {
  test(`[257-S02] names the aliases of the ${name} generator`, () => {
    const text = textOf(read(page));
    for (const alias of registries[kind][name].aliases ?? []) {
      assert.ok(text.includes(`nx-astro:${alias}`), `alias ${alias}`);
    }
  });
}
