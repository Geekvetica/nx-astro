/**
 * Extraction of module specifiers from `.astro` files.
 *
 * Nx does not understand `.astro` files, so imports made there are invisible
 * to the project graph. This is a small, dependency-free scanner that finds
 * the imports that matter: the ones in the frontmatter and in processed
 * `<script>` blocks. It tokenises just enough JavaScript (comments, strings,
 * template literals and regex literals) to avoid reporting imports that only
 * appear inside them, and it never throws.
 */

export interface AstroImport {
  specifier: string;
  type: 'static' | 'dynamic';
}

/**
 * Returns the specifiers imported by an `.astro` source, in source order.
 */
export function extractAstroImports(source: string): AstroImport[] {
  const { frontmatter, markup } = splitFrontmatter(
    source.charCodeAt(0) === 0xfeff ? source.slice(1) : source,
  );
  const imports = scanScript(frontmatter);
  const { scripts, text } = findProcessedScripts(markup);
  for (const body of scripts) {
    imports.push(...scanScript(body));
  }
  imports.push(...findMarkupDynamicImports(text));
  return imports;
}

function splitFrontmatter(source: string): {
  frontmatter: string;
  markup: string;
} {
  const start = skipLeadingComments(source);
  const open = /^---[ \t]*\r?\n/.exec(source.slice(start));
  if (!open) {
    return { frontmatter: '', markup: source };
  }
  const rest = source.slice(start + open[0].length);
  const close = /(^|\n)[ \t]*---[ \t]*(\r?\n|$|(?=<))/.exec(rest);
  if (!close) {
    return { frontmatter: rest, markup: '' };
  }
  return {
    frontmatter: rest.slice(0, close.index),
    markup: rest.slice(close.index + close[0].length),
  };
}

/**
 * Returns the index after leading whitespace and HTML comments. A loop rather
 * than a regex: a starred comment pattern backtracks exponentially.
 */
function skipLeadingComments(source: string): number {
  let i = 0;
  for (;;) {
    while (i < source.length && /\s/.test(source[i])) i++;
    if (!source.startsWith('<!--', i)) return i;
    const end = source.indexOf('-->', i + 4);
    if (end === -1) return i;
    i = end + 3;
  }
}

// ---------------------------------------------------------------------------
// Markup: locate processed <script> blocks
// ---------------------------------------------------------------------------

/**
 * Finds every processed `<script>` body in the markup. Markup expressions are
 * deliberately not parsed: a script inside `{cond && <script>...</script>}` is
 * found like any other, and text that merely looks like a script (for example
 * in a template string) yields an extra edge at worst, which is harmless.
 * A missed script would drop a real dependency, so all scanning here
 * resynchronises instead of giving up when it meets something odd.
 */
function findProcessedScripts(markup: string): {
  scripts: string[];
  /** The markup outside comments, styles and script blocks. */
  text: string;
} {
  const scripts: string[] = [];
  const text: string[] = [];
  let textStart = 0;
  let i = 0;

  const skipTo = (from: number, to: number) => {
    text.push(markup.slice(textStart, from));
    textStart = to;
    i = to;
  };

  while (i < markup.length) {
    if (markup.startsWith('<!--', i)) {
      const end = markup.indexOf('-->', i + 4);
      if (end === -1) i++;
      else skipTo(i, end + 3);
    } else if (
      markup[i] === '{' &&
      /^\{\s*\/\*/.test(markup.slice(i, i + 40))
    ) {
      const end = markup.indexOf('*/', i);
      if (end === -1) i++;
      else skipTo(i, end + 2);
    } else if (/^<style[\s/>]/i.test(markup.slice(i, i + 7))) {
      const tagEnd = findTagEnd(markup, i + 6);
      if (markup.slice(i, tagEnd).endsWith('/>')) {
        skipTo(i, tagEnd);
        continue;
      }
      const end = indexOfClosingTag(markup, 'style', tagEnd);
      skipTo(i, end === -1 ? tagEnd : end + 7);
    } else if (/^<script[\s/>]/i.test(markup.slice(i, i + 8))) {
      const tagEnd = findTagEnd(markup, i + 7);
      const attributes = markup.slice(i + 7, tagEnd);
      if (attributes.endsWith('/>')) {
        skipTo(i, tagEnd);
        continue;
      }
      const bodyEnd = indexOfClosingTag(markup, 'script', tagEnd);
      const body = markup.slice(tagEnd, bodyEnd === -1 ? undefined : bodyEnd);
      if (isProcessedScript(attributes)) {
        scripts.push(body);
      }
      skipTo(i, bodyEnd === -1 ? markup.length : bodyEnd + 8);
    } else {
      i++;
    }
  }
  text.push(markup.slice(textStart));
  return { scripts, text: text.join('\n') };
}

function indexOfClosingTag(markup: string, tag: string, from: number): number {
  const closing = new RegExp(`</${tag}`, 'gi');
  closing.lastIndex = from;
  return closing.exec(markup)?.index ?? -1;
}

/** `import('literal')` in markup expressions, e.g. `<Image src={import('./a.png')} />`. */
function findMarkupDynamicImports(text: string): AstroImport[] {
  const found: AstroImport[] = [];
  const pattern = /\bimport\s*\(\s*(['"`])([^'"`\n$]+)\1\s*[,)]/g;
  for (const match of text.matchAll(pattern)) {
    found.push({ specifier: match[2], type: 'dynamic' });
  }
  return found;
}

function isProcessedScript(attributes: string): boolean {
  if (/(^|\s)(is:inline|define:vars)\b/.test(attributes)) {
    return false;
  }
  const type = /(^|\s)type\s*=\s*["']?([^\s"'>]+)/i.exec(attributes);
  return !type || type[2].toLowerCase() === 'module';
}

/**
 * Returns the index just after the `>` that closes an opening tag. A quote
 * only hides a `>` when it is closed before the tag could end anyway, so an
 * odd quote cannot swallow the scripts that follow.
 */
function findTagEnd(markup: string, from: number): number {
  let i = from;
  while (i < markup.length) {
    const char = markup[i];
    if (char === '"' || char === "'") {
      const close = markup.indexOf(char, i + 1);
      const limit = markup.indexOf('</script', i);
      if (close !== -1 && (limit === -1 || close < limit)) {
        i = close + 1;
        continue;
      }
    } else if (char === '>') {
      return i + 1;
    }
    i++;
  }
  return markup.length;
}

function skipLineString(text: string, from: number): number {
  const quote = text[from];
  let i = from + 1;
  while (i < text.length && text[i] !== '\n') {
    if (text[i] === '\\') i++;
    else if (text[i] === quote) return i + 1;
    i++;
  }
  return i;
}

// ---------------------------------------------------------------------------
// JavaScript / TypeScript scanner
// ---------------------------------------------------------------------------

const REGEX_PRECEDERS = '(,=:[!&|?{};+-*%<>~^';

/** Keywords after which a `/` starts a regex literal rather than a division. */
const REGEX_KEYWORDS = new Set([
  'return',
  'typeof',
  'instanceof',
  'in',
  'of',
  'case',
  'do',
  'else',
  'void',
  'delete',
  'new',
  'throw',
  'yield',
  'await',
]);

// Any non-ASCII character counts as an identifier character, which covers
// unicode identifiers without a full ID_Start/ID_Continue check.
function isIdentifierStart(char: string): boolean {
  return /[A-Za-z_$]/.test(char) || char > '\x7f';
}

function isIdentifierPart(char: string): boolean {
  return /[A-Za-z0-9_$]/.test(char) || char > '\x7f';
}

function startsRegex(previous: string, previousWord: string): boolean {
  return (
    previous === '' ||
    REGEX_PRECEDERS.includes(previous) ||
    (previous === 'a' && REGEX_KEYWORDS.has(previousWord))
  );
}

function scanScript(code: string): AstroImport[] {
  unterminatedTemplates = new Set();
  templateDepth = 0;
  const imports: AstroImport[] = [];
  let previous = '';
  let previousWord = '';
  let i = 0;

  while (i < code.length) {
    const char = code[i];

    if (char === '/' && code[i + 1] !== '/' && code[i + 1] !== '*') {
      i = startsRegex(previous, previousWord) ? skipRegex(code, i) : i + 1;
      previous = '/';
      continue;
    }

    const afterNonCode = skipNonCode(code, i);
    if (afterNonCode !== i) {
      if (char !== '/') previous = '"';
      i = afterNonCode;
      continue;
    }

    if (isIdentifierStart(char)) {
      let end = i + 1;
      while (end < code.length && isIdentifierPart(code[end])) end++;
      const word = code.slice(i, end);
      const isMemberAccess = previous === '.';
      previous = 'a';
      previousWord = word;
      i = end;
      if (isMemberAccess) continue;
      if (word === 'import') {
        i = readImport(code, i, imports);
      } else if (word === 'export') {
        i = readExport(code, i, imports);
      }
      continue;
    }

    if (!/\s/.test(char)) previous = char;
    i++;
  }
  return imports;
}

/**
 * When a comment, string or template literal starts at `from`, returns the
 * index after it; otherwise returns `from`.
 */
function skipNonCode(code: string, from: number): number {
  const char = code[from];
  if (char === '/' && code[from + 1] === '/') {
    const end = code.indexOf('\n', from);
    return end === -1 ? code.length : end;
  }
  if (char === '/' && code[from + 1] === '*') {
    const end = code.indexOf('*/', from + 2);
    // An unterminated comment is not trusted to swallow the rest of the file
    return end === -1 ? from : end + 2;
  }
  if (char === '"' || char === "'") {
    return skipLineString(code, from);
  }
  if (char === '`') {
    const end = skipTemplate(code, from);
    // An unterminated template is not trusted to swallow the rest of the file
    return end === -1 ? from : end;
  }
  return from;
}

/**
 * Positions of templates already known to be unterminated, so that nested
 * unterminated templates are scanned once instead of exponentially often.
 * Reset by every scanScript call; scanning is synchronous.
 */
let unterminatedTemplates = new Set<number>();
let templateDepth = 0;
const MAX_TEMPLATE_DEPTH = 32;

function skipTemplate(code: string, from: number): number {
  if (unterminatedTemplates.has(from) || templateDepth >= MAX_TEMPLATE_DEPTH) {
    return -1;
  }
  templateDepth++;
  try {
    const end = scanTemplate(code, from);
    if (end === -1) unterminatedTemplates.add(from);
    return end;
  } finally {
    templateDepth--;
  }
}

function scanTemplate(code: string, from: number): number {
  let i = from + 1;
  while (i < code.length) {
    const char = code[i];
    if (char === '\\') {
      i += 2;
    } else if (char === '`') {
      return i + 1;
    } else if (char === '$' && code[i + 1] === '{') {
      i = skipBalancedBraces(code, i + 2);
    } else {
      i++;
    }
  }
  return -1;
}

function skipBalancedBraces(code: string, from: number): number {
  let depth = 1;
  let previous = '';
  let previousWord = '';
  let i = from;
  while (i < code.length && depth > 0) {
    const char = code[i];
    if (char === '/' && code[i + 1] !== '/' && code[i + 1] !== '*') {
      i = startsRegex(previous, previousWord) ? skipRegex(code, i) : i + 1;
      previous = '/';
      continue;
    }
    const next = skipNonCode(code, i);
    if (next !== i) {
      i = next;
      previous = '"';
      continue;
    }
    if (isIdentifierStart(char)) {
      let end = i + 1;
      while (end < code.length && isIdentifierPart(code[end])) end++;
      previous = 'a';
      previousWord = code.slice(i, end);
      i = end;
      continue;
    }
    if (char === '{') depth++;
    if (char === '}') depth--;
    if (!/\s/.test(char)) previous = char;
    i++;
  }
  return i;
}

function skipRegex(code: string, from: number): number {
  let inClass = false;
  let i = from + 1;
  while (i < code.length && code[i] !== '\n') {
    const char = code[i];
    if (char === '\\') {
      i++;
    } else if (char === '[') {
      inClass = true;
    } else if (char === ']') {
      inClass = false;
    } else if (char === '/' && !inClass) {
      i++;
      while (i < code.length && isIdentifierPart(code[i])) i++;
      return i;
    }
    i++;
  }
  return from + 1;
}

function skipTrivia(code: string, from: number): number {
  let i = from;
  while (i < code.length) {
    if (/\s/.test(code[i])) {
      i++;
    } else if (
      code[i] === '/' &&
      (code[i + 1] === '/' || code[i + 1] === '*')
    ) {
      const next = skipNonCode(code, i);
      // An unterminated comment makes no progress: stop instead of looping
      if (next === i) break;
      i = next;
    } else {
      break;
    }
  }
  return i;
}

function readIdentifier(
  code: string,
  from: number,
): { word: string; end: number } {
  let end = from;
  while (end < code.length && isIdentifierPart(code[end])) end++;
  return { word: code.slice(from, end), end };
}

/** Reads a quoted string or a template literal without substitutions. */
function readLiteral(
  code: string,
  from: number,
): { value: string; end: number } | undefined {
  const quote = code[from];
  if (quote !== '"' && quote !== "'" && quote !== '`') return undefined;
  const end =
    quote === '`' ? skipTemplate(code, from) : skipLineString(code, from);
  if (end <= from + 1 || code[end - 1] !== quote) return undefined;
  const value = code.slice(from + 1, end - 1);
  if (quote === '`' && value.includes('${')) return undefined;
  return { value, end };
}

function readImport(code: string, from: number, out: AstroImport[]): number {
  let i = skipTrivia(code, from);
  const char = code[i];

  if (char === '.') return i;

  if (char === '(') {
    i = skipTrivia(code, i + 1);
    const literal = readLiteral(code, i);
    if (!literal) return i;
    const next = code[skipTrivia(code, literal.end)];
    if (next === ')' || next === ',') {
      out.push({ specifier: literal.value, type: 'dynamic' });
    }
    return literal.end;
  }

  const sideEffect = readLiteral(code, i);
  if (sideEffect) {
    out.push({ specifier: sideEffect.value, type: 'static' });
    return sideEffect.end;
  }

  return readImportClause(code, i, out);
}

/** Reads `default, * as ns, { a, b as c } from 'specifier'`. */
function readImportClause(
  code: string,
  from: number,
  out: AstroImport[],
): number {
  let i = from;
  let braceDepth = 0;
  let sawFrom = false;
  while (i < code.length) {
    i = skipTrivia(code, i);
    const char = code[i];
    if (char === '{') {
      braceDepth++;
      i++;
    } else if (char === '}') {
      braceDepth--;
      i++;
    } else if (char === ',' || char === '*') {
      i++;
    } else if (char === '"' || char === "'") {
      const literal = readLiteral(code, i);
      if (!literal) return i;
      if (braceDepth === 0 && sawFrom) {
        out.push({ specifier: literal.value, type: 'static' });
        return literal.end;
      }
      if (braceDepth === 0) return literal.end;
      i = literal.end;
    } else if (char !== undefined && isIdentifierStart(char)) {
      const { word, end } = readIdentifier(code, i);
      if (word === 'from' && braceDepth === 0) sawFrom = true;
      i = end;
    } else {
      return i;
    }
  }
  return i;
}

/** Reads `export * from '...'`, `export * as ns from '...'`, `export { a } from '...'`. */
function readExport(code: string, from: number, out: AstroImport[]): number {
  let i = skipTrivia(code, from);

  if (isIdentifierStart(code[i] ?? '')) {
    const { word, end } = readIdentifier(code, i);
    if (word !== 'type') return i;
    i = skipTrivia(code, end);
  }

  if (code[i] === '{') {
    i = skipBalancedBraces(code, i + 1);
  } else if (code[i] === '*') {
    i = skipTrivia(code, i + 1);
    if (isIdentifierStart(code[i] ?? '')) {
      const { word, end } = readIdentifier(code, i);
      if (word === 'as') {
        i = skipTrivia(code, end);
        i = readIdentifier(code, i).end;
      }
    }
  } else {
    return i;
  }

  i = skipTrivia(code, i);
  const keyword = readIdentifier(code, i);
  if (keyword.word !== 'from') return i;
  i = skipTrivia(code, keyword.end);
  const literal = readLiteral(code, i);
  if (!literal) return i;
  out.push({ specifier: literal.value, type: 'static' });
  return literal.end;
}
