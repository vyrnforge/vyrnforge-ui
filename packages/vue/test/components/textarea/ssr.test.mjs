import { test } from 'vitest';
import { assertTextareaSsr } from '../../../../../product/components/interactive-controls/textarea/test/ssr/textarea-ssr-contract.mjs';
import { createSSRApp, h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { Textarea } from '@vyrnforge/vue/textarea';

test('Vue Textarea preserves native textarea semantics and attributes during SSR', async () => {
  const html = await renderToString(createSSRApp({
    render: () => h(Textarea, { id: 'notes', name: 'notes', rows: 4, cols: 30, wrap: 'soft', required: true, readonly: true, value: 'alpha\nbeta', 'aria-describedby': 'help' })
  }));
  assertTextareaSsr(html);
});
