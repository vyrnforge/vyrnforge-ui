import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Backdrop } from '@vyrnforge/react/backdrop';
test('Backdrop is a server-safe decorative native div', () => {
  const html = renderToStaticMarkup(h(Backdrop, { id: 'scrim', hidden: true }));
  const elements = readSsrOpeningTags(html);
  assert.equal(elements.length, 1);
  assert.equal(elements[0].tag, 'DIV');
  const { attributes } = elements[0];
  assert.equal(attributes.get('id'), 'scrim');
  assert.ok(attributes.has('hidden'));
  assert.equal(attributes.get('aria-hidden'), 'true');
  assert.ok(attributes.has('data-vf-backdrop'));
  assert.match(html, /^<div\b[^>]*><\/div>$/);
  assert.doesNotMatch(html, /role=|tabindex=|aria-modal=/i);
});
