import ts from 'typescript';
import { tokenize, TokenType } from '@csstools/css-tokenizer';
import parse5 from 'parse5';

const languageExtensions = new Map([
  ['ts', 'typescript'], ['mts', 'typescript'], ['cts', 'typescript'], ['tsx', 'tsx'],
  ['js', 'javascript'], ['mjs', 'javascript'], ['cjs', 'javascript'], ['jsx', 'jsx'],
  ['css', 'css'], ['html', 'html'], ['json', 'json'], ['md', 'markdown'],
  ['yaml', 'yaml'], ['yml', 'yaml'], ['vue', 'vue'],
]);
export const languageFor = path => languageExtensions.get(path.split('.').at(-1).toLowerCase()) ?? 'other';
export const unavailableLines = status => ({ status, physical: null, blank: null, comment: null, sloc: null });

function lineMap(text) {
  const starts = text.length ? [0] : [];
  for (let i = 0; i < text.length - 1; i++) if (text[i] === '\n') starts.push(i + 1);
  const marks = new Uint8Array(starts.length);
  function mark(start, end, kind) {
    if (start === end) return;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end > text.length || start > end) {
      throw new Error('Invalid parser source span');
    }
    let lo = 0;
    let hi = starts.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (starts[mid] <= start) lo = mid + 1;
      else hi = mid;
    }
    for (let i = lo - 1; i < starts.length && starts[i] < end; i++) {
      marks[i] = Math.max(marks[i], kind);
    }
  }
  function finish() {
    let blank = 0;
    let comment = 0;
    let sloc = 0;
    for (const value of marks) {
      if (value === 0) blank++;
      else if (value === 1) comment++;
      else sloc++;
    }
    return { status: 'measured', physical: starts.length, blank, comment, sloc };
  }
  return { mark, finish };
}

function markNonWhitespace(text, mark, start = 0, end = text.length) {
  for (let i = start; i < end; i++) if (!/\s/u.test(text[i])) mark(i, i + 1, 2);
}

function script(text, language, mark) {
  const scriptKind = {
    typescript: ts.ScriptKind.TS, tsx: ts.ScriptKind.TSX,
    javascript: ts.ScriptKind.JS, jsx: ts.ScriptKind.JSX,
  }[language];
  const source = ts.createSourceFile('source', text, ts.ScriptTarget.Latest, true, scriptKind);
  if (source.parseDiagnostics.length) throw new Error('Script parse failed');
  // The parser decides regex vs division, template continuations and JSX
  // text. Only the gaps between its real tokens are scanned as trivia.
  const spans = [];
  function walk(node) {
    if (node.kind === ts.SyntaxKind.EndOfFileToken ||
      (node.kind >= ts.SyntaxKind.FirstJSDocNode && node.kind <= ts.SyntaxKind.LastJSDocNode)) return;
    const children = node.getChildren(source);
    if (children.length) {
      for (const child of children) walk(child);
    } else if (node.kind !== ts.SyntaxKind.SyntaxList && node !== source) {
      const start = node.kind === ts.SyntaxKind.JsxText ? node.getFullStart() : node.getStart(source);
      if (start < node.end) spans.push([start, node.end]);
    }
  }
  walk(source);
  spans.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  function trivia(start, end) {
    if (start === end) return;
    const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard,
      text, () => { throw new Error('Script trivia scan failed'); }, start, end - start);
    for (let token = scanner.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scanner.scan()) {
      if (token === ts.SyntaxKind.SingleLineCommentTrivia || token === ts.SyntaxKind.MultiLineCommentTrivia ||
        token === ts.SyntaxKind.ShebangTrivia) mark(scanner.getTokenPos(), scanner.getTextPos(), 1);
      else if (token !== ts.SyntaxKind.WhitespaceTrivia && token !== ts.SyntaxKind.NewLineTrivia) {
        throw new Error('Uncovered script token');
      }
    }
  }
  let end = 0;
  for (const [start, stop] of spans) {
    if (start < end) throw new Error('Overlapping script tokens');
    trivia(end, start);
    mark(start, stop, 2);
    end = stop;
  }
  trivia(end, text.length);
}

function css(text, mark) {
  const tokens = tokenize({ css: text }, { onParseError() { throw new Error('CSS tokenization failed'); } });
  const stack = [];
  for (const [type, raw, start, end] of tokens) {
    if (type === TokenType.EOF || type === TokenType.Whitespace) continue;
    if (type === TokenType.Comment) { mark(start, end + 1, 1); continue; }
    if (type === TokenType.BadString || type === TokenType.BadURL) throw new Error('CSS invalid token');
    if (type === TokenType.Function) stack.push(')');
    else if (raw === '(' || raw === '[' || raw === '{') stack.push({ '(': ')', '[': ']', '{': '}' }[raw]);
    else if (raw === ')' || raw === ']' || raw === '}') {
      if (stack.pop() !== raw) throw new Error('CSS unmatched block');
    }
    mark(start, end + 1, 2);
  }
  if (stack.length) throw new Error('CSS unclosed block');
}

function html(text, mark) {
  const errors = [];
  const options = { sourceCodeLocationInfo: true, onParseError: error => errors.push(error.code) };
  const root = /^\s*(?:<!doctype|<html[\s>])/iu.test(text) ? parse5.parse(text, options) : parse5.parseFragment(text, options);
  if (errors.some(code => code !== 'missing-doctype')) throw new Error('HTML parse failed');
  const comments = [];
  const literalSpans = [];
  function walk(node, preserve = false) {
    const loc = node.sourceCodeLocation;
    if (node.nodeName === '#comment') {
      if (!loc) throw new Error('Missing HTML comment location');
      comments.push([loc.startOffset, loc.endOffset]);
      return;
    }
    if (node.nodeName === '#text' && loc && (preserve || /\S/u.test(node.value))) {
      literalSpans.push([loc.startOffset, loc.endOffset]);
    }
    for (const attribute of Object.values(loc?.attrs ?? {})) {
      literalSpans.push([attribute.startOffset, attribute.endOffset]);
    }
    const preserveChildren = preserve || ['pre', 'textarea', 'script', 'style'].includes(node.tagName);
    for (const child of node.childNodes ?? []) walk(child, preserveChildren);
    if (node.content) walk(node.content, preserveChildren);
  }
  walk(root);
  comments.sort((a, b) => a[0] - b[0]);
  let end = 0;
  for (const [start, stop] of comments) {
    if (start < end) throw new Error('Overlapping HTML comments');
    markNonWhitespace(text, mark, end, start);
    mark(start, stop, 1);
    end = stop;
  }
  markNonWhitespace(text, mark, end);
  for (const [start, stop] of literalSpans) {
    if (comments.some(([a, b]) => start < b && stop > a)) throw new Error('Conflicting HTML source locations');
    mark(start, stop, 2);
  }
}

export function measureLines(content, language) {
  const text = content.replace(/\r\n?/gu, '\n');
  const { mark, finish } = lineMap(text);
  try {
    if (['typescript', 'tsx', 'javascript', 'jsx'].includes(language)) script(text, language, mark);
    else if (language === 'css') css(text, mark);
    else if (language === 'html') html(text, mark);
    else if (language === 'json') {
      JSON.parse(text.replace(/^\uFEFF/u, ''));
      markNonWhitespace(text, mark);
    } else return unavailableLines('unsupported');
    return finish();
  } catch {
    // No source excerpts or parser diagnostics escape the collector.
    return unavailableLines('failed');
  }
}

// Only standalone declaration syntax is admitted as type-only. Mixed source
// remains runtime; ambiguous or empty source is never excluded by this check.
export function isTypeOnly(content, language) {
  if (!['typescript', 'tsx'].includes(language)) return false;
  const source = ts.createSourceFile('source', content, ts.ScriptTarget.Latest, true,
    language === 'tsx' ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  return !source.parseDiagnostics.length && source.statements.length > 0 && source.statements.every(node =>
    ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node) ||
    (ts.isImportDeclaration(node) && node.importClause?.isTypeOnly === true) ||
    (ts.isExportDeclaration(node) && node.isTypeOnly === true) ||
    (ts.canHaveModifiers(node) && ts.getModifiers(node)?.some(modifier => modifier.kind === ts.SyntaxKind.DeclareKeyword)));
}
