import { extractAstroImports } from './astro-imports';

const specifiers = (source: string, type?: 'static' | 'dynamic') =>
  extractAstroImports(source)
    .filter((i) => !type || i.type === type)
    .map((i) => i.specifier);

describe('extractAstroImports', () => {
  describe('frontmatter', () => {
    it('should find a named static import', () => {
      const source = `---\nimport { x } from '@my/ui';\n---\n<p>hi</p>`;
      expect(extractAstroImports(source)).toEqual([
        { specifier: '@my/ui', type: 'static' },
      ]);
    });

    it('should find default, namespace and side-effect imports', () => {
      const source = `---
import Layout from "../layouts/Layout.astro";
import * as utils from '@my/utils';
import '@my/styles/global.css';
---`;
      expect(specifiers(source)).toEqual([
        '../layouts/Layout.astro',
        '@my/utils',
        '@my/styles/global.css',
      ]);
    });

    it('should find type imports and multi-line imports', () => {
      const source = `---
import type { Props } from '@my/types';
import {
  a,
  b as c,
} from '@my/multi';
import { type D, e } from '@my/inline-type';
---`;
      expect(specifiers(source)).toEqual([
        '@my/types',
        '@my/multi',
        '@my/inline-type',
      ]);
    });

    it('should find export-from re-exports', () => {
      const source = `---
export * from '@my/star';
export * as ns from '@my/ns';
export { a, b } from '@my/named';
export type { T } from '@my/type-only';
---`;
      expect(specifiers(source)).toEqual([
        '@my/star',
        '@my/ns',
        '@my/named',
        '@my/type-only',
      ]);
    });

    it('should not treat plain exports as imports', () => {
      const source = `---
export const label = 'not-an-import';
export { local };
export default 'x';
---`;
      expect(specifiers(source)).toEqual([]);
    });

    it('should find dynamic imports with literal strings as dynamic', () => {
      const source = `---
const mod = await import('@my/lazy');
const other = await import(\`@my/tpl\`);
---`;
      expect(extractAstroImports(source)).toEqual([
        { specifier: '@my/lazy', type: 'dynamic' },
        { specifier: '@my/tpl', type: 'dynamic' },
      ]);
    });

    it('should ignore dynamic imports with computed specifiers', () => {
      const source = `---\nconst m = await import(name);\nconst n = await import('a' + b);\n---`;
      expect(specifiers(source, 'dynamic')).toEqual([]);
    });

    it('should ignore import.meta', () => {
      const source = `---\nconst u = import.meta.env.BASE_URL;\n---`;
      expect(specifiers(source)).toEqual([]);
    });

    it('should ignore imports in comments', () => {
      const source = `---
// import { a } from '@my/line-comment';
/* import { b } from '@my/block-comment'; */
/**
 * import { c } from '@my/jsdoc';
 */
import { real } from '@my/real';
---`;
      expect(specifiers(source)).toEqual(['@my/real']);
    });

    it('should ignore imports inside strings and template literals', () => {
      const source = `---
const a = "import x from '@my/dq'";
const b = 'import y from "@my/sq"';
const c = \`
import z from '@my/tpl';
\${await import('@my/inside-expression')}
\`;
import { real } from '@my/real';
---`;
      expect(specifiers(source, 'static')).toEqual(['@my/real']);
    });

    it('should not be confused by regex literals containing quotes', () => {
      const source = `---
const re = /['"]/g;
import { real } from '@my/real';
---`;
      expect(specifiers(source)).toEqual(['@my/real']);
    });

    it('should handle regex literals inside template substitutions', () => {
      const source = `---
const s = \`\${x.replace(/"/g, '&quot;')}\`;
const m = await import('@my/lazy');
---`;
      expect(specifiers(source)).toEqual(['@my/lazy']);
    });

    it('should treat a slash after return as a regex', () => {
      const source = `---
function f(v) { return /\`/.test(v); }
import { real } from '@my/real';
---`;
      expect(specifiers(source)).toEqual(['@my/real']);
    });

    it('should recover from an unterminated template literal', () => {
      const source = `---
const a = (b) /\`/ c;
import { real } from '@my/real';
---`;
      expect(specifiers(source)).toEqual(['@my/real']);
    });

    it('should support unicode identifiers', () => {
      const source = `---
import Żaba from '@my/x';
import { Ünï as ñ } from '@my/y';
---`;
      expect(specifiers(source)).toEqual(['@my/x', '@my/y']);
    });

    it('should not match identifiers that merely contain import', () => {
      const source = `---
const myimport = 1;
obj.import('@my/method');
reimport('@my/fn');
---`;
      expect(specifiers(source)).toEqual([]);
    });

    it('should not be confused by an import object key or division', () => {
      const source = `---
const o = { import: 'x from "@my/key"' };
const half = total / 2; const q = 'it' + "/";
import { real } from '@my/real';
---`;
      expect(specifiers(source)).toEqual(['@my/real']);
    });

    it('should handle windows line endings', () => {
      const source = `---\r\nimport a from '@my/crlf';\r\n---\r\n<p/>`;
      expect(specifiers(source)).toEqual(['@my/crlf']);
    });

    it('should not scan content without a closing fence as a script', () => {
      const source = `---\nimport { a } from '@my/a';\n`;
      expect(specifiers(source)).toEqual(['@my/a']);
    });
  });

  describe('markup', () => {
    it('should find imports in processed script blocks', () => {
      const source = `---
---
<button>x</button>
<script>
  import { init } from '@my/client';
  init();
</script>`;
      expect(specifiers(source)).toEqual(['@my/client']);
    });

    it('should find imports in script blocks with type=module', () => {
      const source = `<script type="module">import '@my/mod';</script>`;
      expect(specifiers(source)).toEqual(['@my/mod']);
    });

    it('should find dynamic imports in script blocks', () => {
      const source = `<script>const m = import('@my/lazy');</script>`;
      expect(extractAstroImports(source)).toEqual([
        { specifier: '@my/lazy', type: 'dynamic' },
      ]);
    });

    it('should ignore is:inline scripts', () => {
      const source = `<script is:inline>import '@my/inline';</script>`;
      expect(specifiers(source)).toEqual([]);
    });

    it('should ignore scripts that are not javascript modules', () => {
      const source = `<script type="application/ld+json">{"import":"x from '@my/json'"}</script>
<script define:vars={{ a }}>import '@my/vars';</script>`;
      expect(specifiers(source)).toEqual([]);
    });

    it('should ignore script tags inside html comments', () => {
      const source = `<!-- <script>import '@my/commented';</script> -->`;
      expect(specifiers(source)).toEqual([]);
    });

    it('should ignore imports written as markup text or code examples', () => {
      const source = `---
---
<pre><code>import { a } from '@my/text';</code></pre>
<p>import { b } from '@my/paragraph'</p>
<p>&lt;script&gt;import '@my/escaped';&lt;/script&gt;</p>`;
      expect(specifiers(source)).toEqual([]);
    });

    it('should ignore scripts inside JavaScript comments in expressions', () => {
      const source = `{/* <script>import '@my/commented';</script> */}\n<script>import '@my/real';</script>`;
      expect(specifiers(source)).toEqual(['@my/real']);
    });

    it('should find scripts inside markup expressions', () => {
      const source = `{show && <script>import { open } from '@my/modal';</script>}`;
      expect(specifiers(source)).toEqual(['@my/modal']);
    });

    it('should find scripts after apostrophes in expressions and text', () => {
      const source = `<p>{isNew && <b>Don't miss it</b>} - it's free</p>\n<script>import '@my/after';</script>`;
      expect(specifiers(source)).toEqual(['@my/after']);
    });

    it('should find scripts after an unbalanced brace in a comment', () => {
      const source = `{/* TODO: handle { */}\n<script>import '@my/after';</script>`;
      expect(specifiers(source)).toEqual(['@my/after']);
    });

    it('should resynchronise after an unterminated html comment', () => {
      const source = `<!-- oops\n<script>import '@my/after';</script>`;
      expect(specifiers(source)).toEqual(['@my/after']);
    });

    it('should resynchronise after odd quotes in a tag', () => {
      const source = `<script data-x="it's>import '@my/odd';</script>\n<script>import '@my/next';</script>`;
      expect(specifiers(source)).toContain('@my/next');
    });

    it('should combine frontmatter and script imports', () => {
      const source = `---
import A from '@my/a';
---
<script>import B from '@my/b';</script>`;
      expect(specifiers(source)).toEqual(['@my/a', '@my/b']);
    });
  });

  describe('document structure', () => {
    it('should allow html comments before the opening fence', () => {
      const source = `<!-- generated -->\n---\nimport a from '@my/a';\n---\n<p/>`;
      expect(specifiers(source)).toEqual(['@my/a']);
    });

    it('should accept an indented closing fence', () => {
      const source = `---\nimport a from '@my/a';\n  ---\n<script>import b from '@my/b';</script>`;
      expect(specifiers(source)).toEqual(['@my/a', '@my/b']);
    });

    it('should accept a closing fence directly followed by markup', () => {
      const source = `---\nimport a from '@my/a';\n---<script>import b from '@my/b';</script>`;
      expect(specifiers(source)).toEqual(['@my/a', '@my/b']);
    });

    it('should find dynamic imports with literal specifiers in markup', () => {
      const source = `<Image src={import('@my/a.png')} alt="" />`;
      expect(extractAstroImports(source)).toEqual([
        { specifier: '@my/a.png', type: 'dynamic' },
      ]);
    });

    it('should not report a script dynamic import twice', () => {
      const source = `<script>const m = import('@my/lazy');</script>`;
      expect(specifiers(source)).toEqual(['@my/lazy']);
    });

    it('should not be swallowed by a self-closing style tag', () => {
      const source = `<style set:html={css} />\n<script>import '@my/after';</script>`;
      expect(specifiers(source)).toEqual(['@my/after']);
    });

    it('should not look for a style end before the style tag', () => {
      const source = `<style>a{}</style>\n<style>b{}</style>\n<script>import '@my/s';</script>`;
      expect(specifiers(source)).toEqual(['@my/s']);
    });
  });
});
