import { registerVueNativeControlSsrTest } from '../../../../../product/_test-support/native-controls/native-control-ssr.mjs';
await registerVueNativeControlSsrTest('toggle-button');

import { test } from 'vitest';
import { assertSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';

test('Vue icon-only ToggleButton SSR preserves the named native pressed button', async () => {
  const { createSSRApp, h } = await import('vue');
  const { renderToString } = await import('@vue/server-renderer');
  const { ToggleButton } = await import('@vyrnforge/vue/toggle-button');
  const html = await renderToString(createSSRApp({ render: () =>
    h(ToggleButton, { iconOnly: true, pressed: true, 'aria-label': 'Pin document' },
      () => h('svg', { 'aria-hidden': 'true' })) }));
  assertSsrElement(html, { tag: 'BUTTON', attributes: { 'aria-label': 'Pin document' } }, {
    'data-vf-toggle-button': true,
    'data-vf-button': true,
    'data-vf-icon-only': true,
    'aria-pressed': 'true',
    type: 'button',
  }, 'vue icon-only ToggleButton');
});
