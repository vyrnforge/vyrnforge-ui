import { test } from 'vitest';
import assert from 'node:assert/strict';
import { assertSsrAttributes, requireSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Rating, RatingRoot, RatingItem } from '@vyrnforge/react/rating';

test('Rating renders native fractional choices', () => {
  const html = renderToStaticMarkup(createElement(Rating, { defaultValue: 3.5, precision: 0.5, name: 'score', 'aria-label': 'Score' }));
  const elements = readSsrOpeningTags(html);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'DIV', attributes: { 'data-vf-rating-root': true } }, 'Rating'), {
    role: 'radiogroup', 'aria-label': 'Score',
  }, 'Rating');
  const radios = elements.filter(({ tag, attributes }) => tag === 'INPUT' && attributes.get('type') === 'radio');
  assert.equal(radios.length, 10);
  assert.deepEqual(radios.map(({ attributes }) => attributes.get('value')), Array.from({ length: 10 }, (_, index) => String((index + 1) / 2)));
  assert.deepEqual(radios.filter(({ attributes }) => attributes.has('checked')).map(({ attributes }) => attributes.get('value')), ['3.5']);
  for (const { attributes } of radios) assert.equal(attributes.get('name'), 'score');
});
test('display is non-interactive and preserves fractional paint', () => {
  const html = renderToStaticMarkup(createElement(Rating, { value: 4.75, readOnly: true, 'aria-label': '4.75 of 5' }));
  const elements = readSsrOpeningTags(html);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'DIV', attributes: { 'data-vf-rating-root': true } }, 'Readonly Rating'), {
    role: 'img', 'aria-label': '4.75 of 5', tabindex: null,
  }, 'Readonly Rating');
  const artwork = elements.filter(({ attributes }) => attributes.has('data-vf-rating-artwork'));
  assert.equal(artwork.length, 5);
  assert.deepEqual(artwork.map(({ attributes }) => attributes.get('style')), [
    '--_vf-rating-fill:100%', '--_vf-rating-fill:100%', '--_vf-rating-fill:100%', '--_vf-rating-fill:100%', '--_vf-rating-fill:75%',
  ]);
  assert.equal(elements.filter(({ tag }) => tag === 'INPUT').length, 0);
});

test('compound RatingRoot renders authored RatingItem choices with committed selection', () => {
  const html = renderToStaticMarkup(createElement(RatingRoot, { defaultValue: 2, name: 'compound-score', 'aria-label': 'Compound score' },
    createElement(RatingItem, { value: 1, label: 'One', disabled: true }),
    createElement(RatingItem, { value: 2, label: 'Two' })));
  const elements = readSsrOpeningTags(html);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'DIV', attributes: { 'data-vf-rating-root': true } }, 'Compound Rating'), {
    role: 'radiogroup', 'aria-label': 'Compound score',
  }, 'Compound Rating');
  const radios = elements.filter(({ tag }) => tag === 'INPUT');
  assert.equal(radios.length, 2);
  for (const [value, label, checked, disabled] of [['1', 'One', null, true], ['2', 'Two', true, null]]) {
    assertSsrAttributes(requireSsrElement(radios, { tag: 'INPUT', attributes: { value } }, label), {
      type: 'radio', name: 'compound-score', 'aria-label': label, checked, disabled,
    }, label);
  }
});
