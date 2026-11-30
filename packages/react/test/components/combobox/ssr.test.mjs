import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

test('React Combobox SSR', async () => {
  assert.ok((await import('@vyrnforge/react/combobox')).ComboboxRoot);
});

test('Autocomplete SSR keeps one input, closed native surface and stable label relationship', async () => {
  const { Autocomplete } = await import('@vyrnforge/react/combobox');
  const html = renderToString(createElement(Autocomplete, {
    id: 'country', label: 'Country', labelPlacement: 'floating',
    options: [{ value: 'id', label: 'Indonesia' }], defaultValue: 'id',
  }));
  assert.match(html, /id="country-input"/);
  assert.match(html, /for="country-input"/);
  assert.match(html, /aria-controls="country-listbox"/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /id="country-listbox"/);
  assert.match(html, /popover="auto"/);
  assert.match(html, /value="Indonesia"/);
  assert.equal((html.match(/role="combobox"/g) ?? []).length, 1);
});
