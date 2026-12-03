import { extractAstroImports } from './astro-imports';

const TOKENS = [
  'import',
  'export',
  'from',
  'as',
  'type',
  '*',
  '"',
  "'",
  '`',
  '${',
  '{',
  '}',
  '(',
  ')',
  ',',
  ';',
  '/*',
  '*/',
  '//',
  '/',
  '\\',
  '<script>',
  '</script>',
  '<script is:inline>',
  '<style',
  '</style>',
  '<!--',
  '-->',
  '---',
  '\n',
  ' ',
  '@org/x',
  'x',
  '=',
  '>',
  '<',
];

/** Deterministic xorshift32 so that failures are reproducible. */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x100000000;
  };
}

describe('extractAstroImports robustness', () => {
  it('should terminate without throwing on thousands of random token soups', () => {
    const random = createRandom(20240601);
    const started = Date.now();

    for (let run = 0; run < 4000; run++) {
      const length = 3 + Math.floor(random() * 40);
      let source = random() < 0.5 ? '---\n' : '';
      for (let t = 0; t < length; t++) {
        source += TOKENS[Math.floor(random() * TOKENS.length)];
      }
      expect(() => extractAstroImports(source)).not.toThrow();
    }

    expect(Date.now() - started).toBeLessThan(10000);
  });

  it.each([
    [
      'unterminated comment inside an import clause',
      "---\nimport {\n a,\n /* b,\n} from '@org/x';\n---\n",
    ],
    ['unterminated comment after import', '---\nimport /* x\n---\n'],
    ['unterminated comment after export', '---\nexport /* x\n---\n'],
    ['unterminated comment in a dynamic import', "---\nimport('x' /* y\n---\n"],
    ['nested unterminated templates', '---\n' + '`${'.repeat(200) + '\n---\n'],
    ['deeply nested braces', '---\n' + '${'.repeat(5000) + '\n---\n'],
    ['many unterminated quotes in a tag', '<script ' + 'a="'.repeat(2000)],
    ['leading comments without a fence', '<!-- a -->\n'.repeat(200) + '<p/>'],
  ])('should terminate quickly for %s', (_name, source) => {
    const started = Date.now();

    expect(() => extractAstroImports(source)).not.toThrow();
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it('should find frontmatter imports after many leading comments', () => {
    const source =
      '\uFEFF' +
      '<!-- a -->\n'.repeat(200) +
      "---\nimport { x } from '@org/ui';\n---\n";

    expect(extractAstroImports(source).map((i) => i.specifier)).toEqual([
      '@org/ui',
    ]);
  });
});
