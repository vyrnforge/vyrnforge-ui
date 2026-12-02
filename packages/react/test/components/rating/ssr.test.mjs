import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Rating, RatingRoot } from '@vyrnforge/react/rating';

test('Rating preserves legacy export and renders native fractional choices', () => {
  assert.ok(RatingRoot);
  const html = renderToStaticMarkup(createElement(Rating, { defaultValue: 3.5, precision: 0.5, name: 'score', 'aria-label': 'Score' }));
  const radios = readSsrOpeningTags(html).filter(({ tag, attributes }) => tag === 'INPUT' && attributes.get('type') === 'radio');
  assert.equal(radios.length, 10);
  assert.deepEqual(radios.map(({ attributes }) => attributes.get('value')), Array.from({ length: 10 }, (_, index) => String((index + 1) / 2)));
  assert.deepEqual(radios.filter(({ attributes }) => attributes.has('checked')).map(({ attributes }) => attributes.get('value')), ['3.5']);
  for (const { attributes } of radios) assert.equal(attributes.get('name'), 'score');
});
test('display is non-interactive and preserves fractional paint', () => {
  const html = renderToStaticMarkup(createElement(Rating, { value: 4.75, readOnly: true, 'aria-label': '4.75 of 5' }));
  assert.match(html, /role="img"/);
  assert.match(html, /--_vf-rating-fill:75%/);
  assert.doesNotMatch(html, /type="radio"/);
});
