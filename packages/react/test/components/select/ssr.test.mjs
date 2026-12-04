import { test } from 'vitest';
import assert from 'node:assert/strict';
import { assertSsrAttributes, requireSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';

import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { Select, SelectRoot, SelectTrigger, SelectContent, SelectOption, SelectFormControl } from '@vyrnforge/react/select';

test('Select renders the selected label and native options on the server', () => {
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

test('authored Select parts share initial committed selection and native form state', () => {
  const options = [{ value: 'id', label: 'Indonesia' }, { value: 'sg', label: 'Singapore', disabled: true }];
  const html = renderToString(createElement(SelectRoot, { id: 'authored', defaultValue: 'id' },
    createElement('label', { htmlFor: 'authored-trigger' }, 'Country'),
    createElement(SelectTrigger, null, 'Indonesia'),
    createElement(SelectContent, null,
      createElement(SelectOption, { value: 'id' }, 'Indonesia'),
      createElement(SelectOption, { value: 'sg', disabled: true }, 'Singapore')),
    createElement(SelectFormControl, { name: 'country', required: true, options })));
  const elements = readSsrOpeningTags(html);
  requireSsrElement(elements, { tag: 'LABEL', attributes: { for: 'authored-trigger' } }, 'Authored label');
  assertSsrAttributes(requireSsrElement(elements, { tag: 'BUTTON', attributes: { id: 'authored-trigger' } }, 'Authored trigger'), {
    type: 'button', 'aria-controls': 'authored-listbox', 'aria-haspopup': 'listbox', 'aria-expanded': 'false',
  }, 'Authored trigger');
  assertSsrAttributes(requireSsrElement(elements, { tag: 'DIV', attributes: { id: 'authored-listbox' } }, 'Authored listbox'), {
    role: 'listbox', popover: 'auto', tabindex: '-1', 'data-vf-open': null,
  }, 'Authored listbox');
  for (const [value, selected, disabled] of [['id', 'true', null], ['sg', 'false', true]]) {
    assertSsrAttributes(requireSsrElement(elements, { tag: 'BUTTON', attributes: { 'data-vf-value': value } }, value), {
      role: 'option', 'aria-selected': selected, disabled, tabindex: '-1',
    }, value);
  }
  assertSsrAttributes(requireSsrElement(elements, { tag: 'SELECT' }, 'Native form select'), {
    name: 'country', required: true, hidden: true, 'aria-hidden': 'true', tabindex: '-1',
  }, 'Native form select');
  assertSsrAttributes(requireSsrElement(elements, { tag: 'OPTION', attributes: { value: 'id' } }, 'Native selection'), { selected: true, disabled: null }, 'Native selection');
  assertSsrAttributes(requireSsrElement(elements, { tag: 'OPTION', attributes: { value: 'sg' } }, 'Native disabled option'), { selected: null, disabled: true }, 'Native disabled option');
});
