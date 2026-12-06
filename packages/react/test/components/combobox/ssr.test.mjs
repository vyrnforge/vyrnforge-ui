import { test } from 'vitest';
import assert from 'node:assert/strict';
import { assertSsrAttributes, requireSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

test('Autocomplete SSR keeps one input, closed native surface and stable label relationship', async () => {
  const { Autocomplete } = await import('@vyrnforge/react/combobox');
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

test('authored Combobox parts expose initial query, committed option and native popup relationship', async () => {
  const { ComboboxRoot, ComboboxInput, ComboboxContent, ComboboxOption } = await import('@vyrnforge/react/combobox');
  const html = renderToString(createElement(ComboboxRoot, { id: 'authored', defaultValue: 'id', defaultQuery: 'Indonesia', filter: false },
    createElement(ComboboxInput, { 'aria-label': 'Country' }),
    createElement(ComboboxContent, null,
      createElement(ComboboxOption, { id: 'option-id', value: 'id', textValue: 'Indonesia' }, 'Indonesia'),
      createElement(ComboboxOption, { id: 'option-sg', value: 'sg', disabled: true }, 'Singapore'))));
  const elements = readSsrOpeningTags(html);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'INPUT', attributes: { id: 'authored-input' } }, 'Authored editor'), {
    role: 'combobox', 'aria-label': 'Country', 'aria-controls': 'authored-listbox', 'aria-expanded': 'false', value: 'Indonesia', 'aria-activedescendant': null,
  }, 'Authored editor');
  assertSsrAttributes(requireSsrElement(elements, { tag: 'DIV', attributes: { id: 'authored-listbox' } }, 'Authored listbox'), {
    role: 'listbox', popover: 'auto', 'aria-labelledby': 'authored-input', 'data-vf-open': null,
  }, 'Authored listbox');
  assertSsrAttributes(requireSsrElement(elements, { tag: 'BUTTON', attributes: { id: 'option-id' } }, 'Committed option'), {
    role: 'option', 'aria-selected': 'true', 'data-vf-combobox-committed': true, tabindex: '-1', disabled: null,
  }, 'Committed option');
  assertSsrAttributes(requireSsrElement(elements, { tag: 'BUTTON', attributes: { id: 'option-sg' } }, 'Disabled option'), {
    role: 'option', 'aria-selected': 'false', 'data-vf-combobox-committed': null, tabindex: '-1', disabled: true,
  }, 'Disabled option');
});
