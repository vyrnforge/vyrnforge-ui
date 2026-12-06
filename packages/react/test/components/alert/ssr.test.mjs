import { test } from 'vitest';
import assert from 'node:assert/strict';
import { assertSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Alert } from '@vyrnforge/react/alert';
test('severity is independent of announcement and action semantics', () => {
  const staticHtml = renderToStaticMarkup(h(Alert, { severity: 'critical' }, 'Unavailable'));
  assertSsrElement(staticHtml, { tag: 'DIV', attributes: { 'data-vf-alert': true } }, {
    'data-vf-feedback-severity': 'critical',
    role: null,
    'aria-live': null,
  }, 'Static Alert root');
  assert.doesNotMatch(staticHtml, /role=|aria-live=/);
  const html = renderToStaticMarkup(h(Alert, { severity: 'success', announcement: 'polite', heading: 'Saved',
    actions: h('a', { href: '/details' }, 'Details'), dismiss: { label: 'Dismiss', onDismiss() {} } }, 'Done'));
  assertSsrElement(html, { tag: 'DIV', attributes: { 'data-vf-alert': true } }, {
    'data-vf-feedback-severity': 'success', role: null, 'aria-live': null,
  }, 'Alert root');
  assertSsrElement(html, { tag: 'DIV', attributes: { 'data-vf-alert-message': true } }, { role: 'status' }, 'Alert message');
  assertSsrElement(html, { tag: 'DIV', attributes: { 'data-vf-alert-actions': true } }, { role: null, 'aria-live': null }, 'Alert actions');
  assert.match(html, /<\/div><div data-vf-alert-actions=""/);
  assertSsrElement(html, { tag: 'BUTTON', attributes: { 'data-vf-alert-dismiss': true } }, {
    type: 'button', 'aria-label': 'Dismiss',
  }, 'Alert dismiss');
});
