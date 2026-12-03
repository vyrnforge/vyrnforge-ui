import { test } from 'vitest';
import { assertTextSsr } from '../../../../../product/components/elemental-primitives/typography/text/test/ssr/text-ssr-contract.mjs';
import assert from 'node:assert/strict';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Text } from '@vyrnforge/react/text';

test('React Text preserves approved native semantics and typography roles during SSR', () => {
  const html = renderToStaticMarkup(createElement(Fragment, null,
    createElement(Text, { as: 'h2', variant: 'heading-md', id: 'title' }, 'Typography'),
    createElement(Text, { as: 'time', variant: 'caption', dateTime: '2026-11-10' }, 'November 10'),
    createElement(Text, { as: 'blockquote', variant: 'body-lg', cite: 'https://example.com/source' }, 'Quotation'),
    createElement(Text, { as: 'mark', variant: 'body-md' }, 'Highlighted'),
  ));
  assertTextSsr(html, { headingTag: 'H2', headingId: 'title', headingVariant: 'heading-md' });
  assert.match(html, /^<h2\b[^>]*>Typography<\/h2>/);
});
