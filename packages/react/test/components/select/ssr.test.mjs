import { test } from 'vitest';import assert from'node:assert/strict';test('React Select SSR',async()=>assert.ok((await import('@vyrnforge/react/select')).SelectRoot));

import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { Select } from '@vyrnforge/react/select';

test('Select renders the selected label and native options on the server', () => {
  const html = renderToString(createElement(Select, {
    label: 'Country', name: 'country', defaultValue: 'id',
    options: [{ value: 'id', label: 'Indonesia' }, { value: 'sg', label: 'Singapore' }],
  }));
  assert.match(html, /Country/);
  assert.match(html, /Indonesia/);
  assert.match(html, /name="country"/);
  assert.match(html, /value="id" selected=""/);
});
