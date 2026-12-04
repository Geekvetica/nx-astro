import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(
  new URL('../src/styles/tokens.css', import.meta.url),
  'utf-8',
);

function tokens(selector) {
  const start = css.indexOf(`${selector} {`);
  assert.ok(start >= 0, `${selector} is missing`);
  const block = css.slice(start, css.indexOf('\n}', start));
  return Object.fromEntries(
    [...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      name,
      value,
    ]),
  );
}

const dark = tokens(':root');
const themes = {
  dark,
  light: { ...dark, ...tokens(":root[data-theme='light']") },
};

function parse(color) {
  if (color.startsWith('#')) {
    return [1, 3, 5]
      .map((at) => parseInt(color.slice(at, at + 2), 16))
      .concat(1);
  }
  const numbers = /^rgba?\(([^)]+)\)$/.exec(color)?.[1].split(',').map(Number);
  assert.ok(numbers, `Cannot read the color ${color}`);
  return numbers.length === 3 ? [...numbers, 1] : numbers;
}

const over = ([r, g, b, a], under) =>
  [r, g, b].map((value, i) => value * a + under[i] * (1 - a));

function luminance(rgb) {
  const [r, g, b] = rgb.map((value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(text, surface) {
  const background = parse(surface).slice(0, 3);
  const [high, low] = [
    luminance(over(parse(text), background)),
    luminance(background),
  ].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
}

const TEXT = [
  'on-surface',
  'on-muted',
  'on-subtle',
  'heading',
  'primary',
  'tertiary',
];
const SURFACES = ['surface', 'surface-lowest'];

for (const [theme, values] of Object.entries(themes)) {
  for (const text of TEXT) {
    for (const surface of SURFACES) {
      test(`[255-S05] ${theme}: ${text} is readable on ${surface}`, () => {
        const ratio = contrast(
          values[`--gv-${text}`],
          values[`--gv-${surface}`],
        );
        assert.ok(ratio >= 4.5, `contrast is ${ratio.toFixed(2)}`);
      });
    }
  }
}
