import { test } from 'vitest';
import assert from 'node:assert/strict';
import { assertSsrAttributes, requireSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Backdrop } from '@vyrnforge/react/backdrop';
test('Backdrop is a server-safe decorative native div', () => {
  const html = renderToStaticMarkup(h(Backdrop, { id: 'scrim', hidden: true }));
  const elements = readSsrOpeningTags(html);
  assert.equal(elements.length, 1);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'DIV', attributes: { id: 'scrim' } }, 'Backdrop'), {
    hidden: true, 'aria-hidden': 'true', 'data-vf-backdrop': true, role: null, tabindex: null, 'aria-modal': null,
  }, 'Backdrop');
  assert.match(html, /^<div\b[^>]*><\/div>$/);
});
