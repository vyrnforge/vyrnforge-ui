import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Code as RootCode, CodeBlock as RootCodeBlock } from '@vyrnforge/react';

test('Code and CodeBlock are the same public components at root and subpath', () => {
  assert.equal(Code, RootCode);
  assert.equal(CodeBlock, RootCodeBlock);
});

test('Code preserves native inline semantics and HTML attributes without extra layout', () => {
  const markup = renderToStaticMarkup(h(Code, {
    id: 'command', lang: 'en', dir: 'ltr', className: 'consumer-code',
    title: 'CLI command', 'aria-label': 'Install command',
  }, 'pnpm test'));
  const elements = readSsrOpeningTags(markup);
  assert.equal(elements.length, 1);
  const host = requireSsrElement(elements, { tag: 'CODE', attributes: { id: 'command' } }, 'Code');
  assertSsrAttributes(host, {
    'data-vf-code': true, lang: 'en', dir: 'ltr', class: 'consumer-code', title: 'CLI command',
    'aria-label': 'Install command', 'data-vf-text': null, role: null, tabindex: null,
  }, 'Code');
  assert.match(markup, />pnpm test<\/code>$/);
});

test('Code composes explicit native Text hooks only when requested', () => {
  const markup = renderToStaticMarkup(h(Code, { variant: 'body-lg' }, 'const x = 1'));
  const elements = readSsrOpeningTags(markup);
  assert.equal(elements.length, 1);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'CODE' }, 'Composed Code'), {
    'data-vf-code': true, 'data-vf-text': true, 'data-vf-text-variant': 'body-lg', variant: null,
  }, 'Composed Code');
});

test('CodeBlock preserves pre > code semantics, native props and text order', () => {
  const markup = renderToStaticMarkup(h(CodeBlock, { id: 'block', dir: 'ltr', 'aria-label': 'Example' }, 'pnpm build\npnpm test'));
  const elements = readSsrOpeningTags(markup);
  assert.deepEqual(elements.map(({ tag }) => tag), ['PRE', 'CODE']);
  assertSsrAttributes(elements[0], {
    id: 'block', dir: 'ltr', 'data-vf-code-block': true, 'aria-label': 'Example', role: null, contenteditable: null,
  }, 'CodeBlock');
  assertSsrAttributes(elements[1], { role: null, contenteditable: null }, 'CodeBlock code');
  assert.match(markup, /<code>pnpm build\npnpm test<\/code><\/pre>$/);
});
