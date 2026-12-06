import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Image } from '@vyrnforge/react/image';

test('React Image renders exactly a native img with the shared Web hook and authored attributes', () => {
  const html = renderToStaticMarkup(createElement(Image, {
    id: 'photo',
    src: '/photo.webp',
    alt: 'Tree beside a lake',
    width: 640,
    height: 320,
    loading: 'lazy',
    decoding: 'async',
    fetchPriority: 'low',
    referrerPolicy: 'no-referrer',
    className: 'consumer-image',
    'aria-describedby': 'caption',
  }));
  const elements = readSsrOpeningTags(html);
  assert.equal(elements.length, 1);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'IMG', attributes: { id: 'photo' } }, 'Image'), {
    'data-vf-image': true, src: '/photo.webp', alt: 'Tree beside a lake',
    width: '640', height: '320', loading: 'lazy', decoding: 'async',
    fetchpriority: 'low', referrerpolicy: 'no-referrer', class: 'consumer-image', 'aria-describedby': 'caption',
  }, 'Image');
});

test('React Image does not invent alternative text for decorative images', () => {
  const html = renderToStaticMarkup(createElement(Image, { src: '/ornament.svg', alt: '' }));
  const elements = readSsrOpeningTags(html);
  const img = requireSsrElement(elements, { tag: 'IMG' }, 'Decorative Image');
  assertSsrAttributes(img, { src: '/ornament.svg', alt: '', 'aria-label': null, role: null, tabindex: null }, 'Decorative Image');
  assert.ok(elements.every(({ tag }) => tag === 'IMG' || tag === 'LINK'), 'no wrapper or interactive element');
});
