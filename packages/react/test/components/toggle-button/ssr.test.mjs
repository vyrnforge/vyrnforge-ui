import { registerReactNativeControlSsrTest } from '../../../../../product/_test-support/native-controls/native-control-ssr.mjs';
await registerReactNativeControlSsrTest('toggle-button');

import { test } from 'vitest';
import { assertSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';

test('React icon-only ToggleButton SSR preserves the accessible pressed native button', async () => {
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { ToggleButton } = await import('@vyrnforge/react/toggle-button');
  const html = renderToStaticMarkup(createElement(ToggleButton,
    { iconOnly: true, pressed: true, 'aria-label': 'Pin document' },
    createElement('svg', { 'aria-hidden': true })));
  assertSsrElement(html, { tag: 'BUTTON', attributes: { 'aria-label': 'Pin document' } }, {
    'data-vf-toggle-button': true,
    'data-vf-button': true,
    'data-vf-icon-only': true,
    'aria-pressed': 'true',
    type: 'button',
  }, 'react icon-only ToggleButton');
});
