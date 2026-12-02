import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';

import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { Select, SelectRoot } from '@vyrnforge/react/select';

test('Select renders the selected label and native options on the server', () => {
  assert.ok(SelectRoot);
  const html = renderToString(createElement(Select, {
    label: 'Country', name: 'country', defaultValue: 'id',
    options: [{ value: 'id', label: 'Indonesia' }, { value: 'sg', label: 'Singapore' }],
  }));
  const elements = readSsrOpeningTags(html);
  const native = elements.filter(({ tag, attributes }) => tag === 'SELECT' && attributes.get('name') === 'country');
  assert.equal(native.length, 1);
  const options = elements.filter(({ tag }) => tag === 'OPTION');
  assert.deepEqual(options.map(({ attributes }) => attributes.get('value')), ['', 'id', 'sg']);
  assert.deepEqual(options.filter(({ attributes }) => attributes.has('selected')).map(({ attributes }) => attributes.get('value')), ['id']);
  assert.match(html, /<label\b[^>]*>Country<\/label>/);
  assert.match(html, /<span\b[^>]*data-vf-select-value[^>]*>Indonesia<\/span>/);
  assert.match(html, /<option\b[^>]*value="id"[^>]*>Indonesia<\/option>/);
});
