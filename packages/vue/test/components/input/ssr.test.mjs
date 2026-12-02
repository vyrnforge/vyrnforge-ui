import { test } from 'vitest';
import { assertInputSsr } from '../../../../../product/components/interactive-controls/input/test/ssr/input-ssr-contract.mjs';
import { createSSRApp, h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { Input } from '@vyrnforge/vue/input';

test('Vue Input preserves native input semantics and attributes during SSR', async () => {
  const html = await renderToString(createSSRApp({
    render: () => h(Input, { id: 'email', type: 'email', name: 'email', required: true, readonly: true, value: 'a@example.com', 'aria-describedby': 'help' })
  }));
  assertInputSsr(html);
});
