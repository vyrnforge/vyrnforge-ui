import assert from 'node:assert/strict';
import { test } from 'vitest';
import { isTypeOnly, measureLines } from '../../insights-source-lines.mjs';

const lines = (physical, blank, comment, sloc) => ({ status: 'measured', physical, blank, comment, sloc });
test('script trivia, line endings, shebang, mixed source and comments', () => {
  const text = '#!/usr/bin/env node\r\n// header\r\n\rconst x = 1; // inline\n/* first\n\nlast */\n';
  assert.deepEqual(measureLines(text, 'javascript'), lines(7, 1, 5, 1));
  assert.deepEqual(measureLines('', 'typescript'), lines(0, 0, 0, 0));
  assert.deepEqual(measureLines('  \n\t', 'typescript'), lines(2, 2, 0, 0));
});
test('parser preserves regex, strings and multiline templates', () => {
  const text = 'const regex = /[/*]/;\nconst string = "//";\nconst template = `one\n\n/* text */\n`;\n// comment';
  assert.deepEqual(measureLines(text, 'typescript'), lines(7, 0, 1, 6));
});
test('JSX text and expression trivia are distinct', () => {
  const text = 'const view = <div>\n  // markup\n  {/* comment */}\n  text\n</div>;';
  assert.deepEqual(measureLines(text, 'tsx'), lines(5, 0, 0, 5));
  assert.equal(measureLines('const x = <div>', 'tsx').status, 'failed');
});
test('CSS tokenizer preserves quoted and unquoted URL comment-like content', () => {
  const text = '/* comment\n\n*/\na {\n  content: "/* text */";\n  background: url(https://example.invalid/a/*b);\n}\n';
  assert.deepEqual(measureLines(text, 'css'), lines(7, 0, 3, 4));
  assert.equal(measureLines('a { color: red;', 'css').status, 'failed');
  assert.equal(measureLines('/* unclosed', 'css').status, 'failed');
});
test('HTML comments, raw text, meaningful whitespace and quoted attributes', () => {
  const text = '<div title="<!-- text -->">\n<!-- comment\n\n-->\n<pre>a\n\nb</pre>\n</div>';
  assert.deepEqual(measureLines(text, 'html'), lines(8, 0, 3, 5));
  assert.equal(measureLines('<!-- incomplete', 'html').status, 'failed');
});
test('JSON uses strict parsing, invalid and unsupported source stays unavailable', () => {
  assert.deepEqual(measureLines('{\n\n "value": "//"\n}', 'json'), lines(4, 1, 0, 3));
  assert.equal(measureLines('{ invalid }', 'json').status, 'failed');
  assert.equal(measureLines('unknown', 'vue').status, 'unsupported');
  assert.equal(isTypeOnly('export interface Example { value: string }', 'typescript'), true);
  assert.equal(isTypeOnly('export type Example = string; export const x = 1;', 'typescript'), false);
});
