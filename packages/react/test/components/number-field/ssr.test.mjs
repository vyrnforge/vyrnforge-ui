import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { requireSsrElement, assertSsrAttributes } from '../../../../../product/_test-support/ssr/assert-elements.mjs';

test('React NumberField server markup is one labeled native numeric input', async () => {
  const { NumberField } = await import('@vyrnforge/react/number-field');
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const html = renderToStaticMarkup(createElement(NumberField, {
    id: 'qty', label: 'Quantity', name: 'qty', defaultValue: 2, min: 0, max: 10,
    stepControls: 'horizontal', incrementLabel: 'Add item', decrementLabel: 'Remove item',
  }));
  const elements = readSsrOpeningTags(html);
  requireSsrElement(elements, { tag: 'LABEL', attributes: { for: 'qty' } }, 'NumberField label');
  assert.equal(elements.filter(({ tag }) => tag === 'INPUT').length, 1);
  const field = requireSsrElement(elements, { tag: 'INPUT', attributes: { id: 'qty' } }, 'NumberField editor');
  assertSsrAttributes(field, { type: 'number', name: 'qty', value: '2', min: '0', max: '10' }, 'NumberField editor');
  for (const [hook, label] of [['data-vf-number-field-increment', 'Add item'], ['data-vf-number-field-decrement', 'Remove item']]) {
    const action = requireSsrElement(elements, { tag: 'BUTTON', attributes: { [hook]: true } }, label);
    assertSsrAttributes(action, { type: 'button', 'aria-label': label }, label);
  }
});
