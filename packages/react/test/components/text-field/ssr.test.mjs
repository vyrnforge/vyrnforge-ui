import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { requireSsrElement, assertSsrAttributes, assertSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TextField } from '@vyrnforge/react/text-field';

test('TextField keeps native controls and authored relationships', () => {
  const html = renderToStaticMarkup(h(TextField, { label: 'Email', id: 'email', name: 'email', type: 'email', required: true,
    description: 'Help', error: 'Try again', 'aria-describedby': 'external external', defaultValue: 'x' }));
  const elements = readSsrOpeningTags(html);
  const label = requireSsrElement(elements, { tag: 'LABEL', attributes: { id: 'email-label' } }, 'TextField label');
  assertSsrAttributes(label, { for: 'email', 'data-vf-text-field-label': true }, 'TextField label');
  const input = requireSsrElement(elements, { tag: 'INPUT', attributes: { id: 'email' } }, 'TextField editor');
  assertSsrAttributes(input, { 'data-vf-input': true, 'aria-invalid': 'true', name: 'email', type: 'email', required: true, value: 'x' }, 'TextField editor');
  const ids = input.attributes.get('aria-describedby')?.split(/\s+/);
  assert.equal(ids?.length, 3);
  assert.equal(new Set(ids).size, 3);
  assert.equal(ids[0], 'external');
  assertSsrAttributes(requireSsrElement(elements, { attributes: { id: ids[1] } }, 'TextField description'),
    { 'data-vf-text-field-description': true }, 'TextField description');
  assertSsrAttributes(requireSsrElement(elements, { attributes: { id: ids[2] } }, 'TextField error'),
    { 'data-vf-text-field-error': true }, 'TextField error');
  assert.doesNotMatch(html, /role="alert"/);
  const multi = renderToStaticMarkup(h(TextField, { label: 'Notes', multiline: true, rows: 4, defaultValue: 'alpha', readOnly: true }));
  assertSsrElement(multi, { tag: 'TEXTAREA', attributes: { 'data-vf-textarea': true } }, { rows: '4', readonly: true }, 'TextField multiline editor');
  assert.match(multi, />alpha<\/textarea>/);
  assert.doesNotMatch(multi, /multiline=|autosize=/);
});

test('autosize alone selects native textarea before hydration; false keeps input', () => {
  const html = renderToStaticMarkup(h(TextField, { label: 'Message', id: 'message', name: 'message', autosize: true, minRows: 1, maxRows: 6, labelPlacement: 'floating', defaultValue: 'First\nSecond' }));
  assertSsrElement(html, { tag: 'TEXTAREA', attributes: { id: 'message' } }, {
    rows: '1', 'data-vf-textarea-autosize': true,
  }, 'Autosize editor');
  assertSsrElement(html, { tag: 'DIV', attributes: { 'data-vf-text-field': true } }, {
    'data-vf-text-field-always-raised': true,
  }, 'Autosize field');
  assertSsrElement(html, { tag: 'LABEL', attributes: { id: 'message-label' } }, { for: 'message' }, 'Autosize label');
  assert.match(html, /First\nSecond<\/textarea>/);
  assert.doesNotMatch(html, /<input|\smultiline=|\sautosize=/);
  assertSsrElement(renderToStaticMarkup(h(TextField, { label: 'Name', autosize: false })),
    { tag: 'INPUT', attributes: { 'data-vf-input': true } }, {}, 'Non-autosizing editor');
});
