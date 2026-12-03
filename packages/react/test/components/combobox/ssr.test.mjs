import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

test('Autocomplete SSR keeps one input, closed native surface and stable label relationship', async () => {
  const { Autocomplete, ComboboxRoot } = await import('@vyrnforge/react/combobox');
  assert.ok(ComboboxRoot);
  const html = renderToString(createElement(Autocomplete, {
    id: 'country', label: 'Country', labelPlacement: 'floating',
    options: [{ value: 'id', label: 'Indonesia' }], defaultValue: 'id',
  }));
  const elements = readSsrOpeningTags(html);
  const editors = elements.filter(({ attributes }) => attributes.get('role') === 'combobox');
  assert.equal(editors.length, 1);
  assert.equal(editors[0].tag, 'INPUT');
  assert.equal(elements.filter(({ tag }) => tag === 'INPUT').length, 1);
  const editor = editors[0].attributes;
  assert.equal(editor.get('id'), 'country-input');
  assert.equal(editor.get('aria-controls'), 'country-listbox');
  assert.equal(editor.get('aria-expanded'), 'false');
  assert.equal(editor.get('value'), 'Indonesia');
  assert.equal(elements.filter(({ tag, attributes }) => tag === 'LABEL' && attributes.get('for') === 'country-input').length, 1);
  const listbox = elements.filter(({ attributes }) => attributes.get('id') === 'country-listbox');
  assert.equal(listbox.length, 1);
  assert.equal(listbox[0].attributes.get('role'), 'listbox');
  const popup = elements.filter(({ attributes }) => attributes.get('id') === 'country-popup');
  assert.equal(popup.length, 1);
  assert.equal(popup[0].attributes.get('popover'), 'auto');
});
