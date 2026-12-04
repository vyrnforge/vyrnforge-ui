import { test } from 'vitest';
import assert from 'node:assert/strict';
import { assertSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StatusIndicator } from '@vyrnforge/react/status-indicator';
test('native readable status without automatic live region', () => {
  const html = renderToStaticMarkup(h(StatusIndicator, { severity: 'critical' }, 'Unavailable'));
  assertSsrElement(html, { tag: 'SPAN', attributes: { 'data-vf-status-indicator': true } }, {
    'data-vf-feedback-severity': 'critical', role: null, 'aria-live': null, tabindex: null,
  }, 'StatusIndicator');
  assertSsrElement(html, { tag: 'SPAN', attributes: { 'data-vf-status-indicator-dot': true } }, {
    'aria-hidden': 'true',
  }, 'StatusIndicator dot');
  assert.match(html, /Unavailable/);
  assert.doesNotMatch(html, /role=|aria-live=/);
});
