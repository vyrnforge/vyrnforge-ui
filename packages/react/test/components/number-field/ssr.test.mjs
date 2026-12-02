import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';

test('React NumberField server markup is one labeled native numeric input', async () => {
  const { NumberField } = await import('@vyrnforge/react/number-field');
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const html = renderToStaticMarkup(createElement(NumberField, {
    id: 'qty', label: 'Quantity', name: 'qty', defaultValue: 2, min: 0, max: 10,
    stepControls: 'horizontal', incrementLabel: 'Add item', decrementLabel: 'Remove item',
  }));
  assert.match(html, /<label[^>]*for="qty"/);
  const inputs = readSsrOpeningTags(html).filter(({ tag }) => tag === 'INPUT');
  assert.equal(inputs.length, 1);
  const { attributes } = inputs[0];
  for (const [name, value] of Object.entries({ id: 'qty', type: 'number', name: 'qty', value: '2', min: '0', max: '10' })) {
    assert.equal(attributes.get(name), value, name);
  }
  assert.match(html, /aria-label="Add item"/);
  assert.match(html, /aria-label="Remove item"/);
});
