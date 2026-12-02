import { test } from 'vitest';
import assert from 'node:assert/strict';
import { assertSsrElement } from './assert-elements.mjs';

test('SSR fixture oracle requires exact identity and attributes on the same native element', () => {
  const selector = { tag: 'INPUT', attributes: { id: 'email' } };
  const expected = { type: 'email', required: true, disabled: null };
  const check = (html) => assertSsrElement(html, selector, expected, 'Email');
  assert.doesNotThrow(() => check('<input required id="email" type="email">'));
  for (const html of [
    '<input id="other" data-id="email" type="email" required>',
    '<input id="email" type="text" required><input type="email">',
    '<input id="email" type="email" title="required">',
    '<input id="email" type="email" required disabled>',
    '<input id="email" type="email" required><input id="email" type="email" required>',
    '<!-- <input id="email" type="email" required> -->',
    '<script type="application/json"><input id="email" type="email" required></script>',
  ]) assert.throws(() => check(html), /Email:/);
});
