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
  for (const body of findProcessedScripts(markup)) {
    imports.push(...scanScript(body));
  }
  return imports;
}

function splitFrontmatter(source: string): {
  frontmatter: string;
  markup: string;
} {
  const open = /^\s*---[ \t]*\r?\n/.exec(source);
  if (!open) {
    return { frontmatter: '', markup: source };
  }
  const rest = source.slice(open[0].length);
  const close = /(^|\n)---[ \t]*(\r?\n|$)/.exec(rest);
  if (!close) {
    return { frontmatter: rest, markup: '' };
  }
  return {
    frontmatter: rest.slice(0, close.index),
    markup: rest.slice(close.index + close[0].length),
  };
}

// ---------------------------------------------------------------------------
// Markup: locate processed <script> blocks
// ---------------------------------------------------------------------------

function findProcessedScripts(markup: string): string[] {
  const bodies: string[] = [];
  let i = 0;
  while (i < markup.length) {
    const char = markup[i];
    if (markup.startsWith('<!--', i)) {
      i = skipPast(markup, '-->', i + 4);
    } else if (char === '{') {
      i = skipMarkupExpression(markup, i + 1);
    } else if (/^<style[\s>]/i.test(markup.slice(i, i + 7))) {
      i = skipPast(markup, '</style', i + 6);
    } else if (/^<script[\s/>]/i.test(markup.slice(i, i + 8))) {
      const tagEnd = skipTag(markup, i + 7);
      const attributes = markup.slice(i + 7, tagEnd);
      if (attributes.endsWith('/>') || !markup.startsWith('>', tagEnd - 1)) {
        i = tagEnd;
        continue;
      }
      const rest = markup.slice(tagEnd);
      const bodyEnd = rest.search(/<\/script/i);
      const body = bodyEnd === -1 ? rest : rest.slice(0, bodyEnd);
      if (isProcessedScript(attributes)) {
        bodies.push(body);
      }
      i = bodyEnd === -1 ? markup.length : tagEnd + bodyEnd + 8;
    } else {
      i++;
    }
  }
  return bodies;
}

function isProcessedScript(attributes: string): boolean {
  if (/(^|\s)(is:inline|define:vars)\b/.test(attributes)) {
    return false;
  }
  const type = /(^|\s)type\s*=\s*["']?([^\s"'>]+)/i.exec(attributes);
  return !type || type[2].toLowerCase() === 'module';
}

function skipPast(text: string, marker: string, from: number): number {
  const at = text.indexOf(marker, from);
  return at === -1 ? text.length : at + marker.length;
}

/** Skips from inside an opening tag to just after its closing `>`. */
function skipTag(markup: string, from: number): number {
  let i = from;
  while (i < markup.length) {
    const char = markup[i];
    if (char === '"' || char === "'") {
      const end = markup.indexOf(char, i + 1);
      i = end === -1 ? markup.length : end + 1;
    } else if (char === '{') {
      i = skipMarkupExpression(markup, i + 1);
    } else if (char === '>') {
      return i + 1;
    } else {
      i++;
    }
  }
  return i;
}

/**
 * Skips a `{ ... }` expression in markup, starting just after the `{`.
 * A quote only starts a string when it is closed on the same line, so that an
 * apostrophe in nested markup text cannot swallow the rest of the file.
 */
function skipMarkupExpression(markup: string, from: number): number {
  let depth = 1;
  let i = from;
  while (i < markup.length && depth > 0) {
    const char = markup[i];
    if (char === '`') {
      i = skipTemplate(markup, i);
    } else if ((char === '"' || char === "'") && closesOnSameLine(markup, i)) {
      i = skipLineString(markup, i);
    } else {
      if (char === '{') depth++;
      if (char === '}') depth--;
      i++;
    }
  }
  return i;
}

function closesOnSameLine(text: string, quoteAt: number): boolean {
  const lineEnd = text.indexOf('\n', quoteAt);
  const close = text.indexOf(text[quoteAt], quoteAt + 1);
  return close !== -1 && (lineEnd === -1 || close < lineEnd);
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

function isIdentifierStart(char: string): boolean {
  return /[A-Za-z_$]/.test(char);
}

function isIdentifierPart(char: string): boolean {
  return /[A-Za-z0-9_$]/.test(char);
}

function scanScript(code: string): AstroImport[] {
  const imports: AstroImport[] = [];
  let previous = '';
  let i = 0;

  while (i < code.length) {
    const char = code[i];

    if (char === '/' && code[i + 1] !== '/' && code[i + 1] !== '*') {
      i =
        previous === '' || REGEX_PRECEDERS.includes(previous)
          ? skipRegex(code, i)
          : i + 1;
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
    return skipPast(code, '*/', from + 2);
  }
  if (char === '"' || char === "'") {
    return skipLineString(code, from);
  }
  if (char === '`') {
    return skipTemplate(code, from);
  }
  return from;
}

function skipTemplate(code: string, from: number): number {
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
  return code.length;
}

function skipBalancedBraces(code: string, from: number): number {
  let depth = 1;
  let i = from;
  while (i < code.length && depth > 0) {
    const next = skipNonCode(code, i);
    if (next !== i) {
      i = next;
      continue;
    }
    if (code[i] === '{') depth++;
    if (code[i] === '}') depth--;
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
      i = skipNonCode(code, i);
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
