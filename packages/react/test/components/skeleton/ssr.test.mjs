import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { assertSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Skeleton } from '@vyrnforge/react/skeleton';

test('Skeleton is independently importable and preserves native semantics on the server', () => {
  const html = renderToStaticMarkup(createElement(Skeleton, { shape: 'circle', animation: 'none' }));
  assert.equal(readSsrOpeningTags(html).length, 1);
  assertSsrElement(html, { tag: 'DIV', attributes: { 'data-vf-skeleton': true } }, {
    'aria-hidden': 'true',
    'data-vf-skeleton-shape': 'circle',
    'data-vf-skeleton-animation': 'none',
    role: null,
    tabindex: null,
  }, 'Skeleton');
});
