import { test } from 'vitest';
import { assertTextSsr } from '../../../../../product/components/elemental-primitives/typography/text/test/ssr/text-ssr-contract.mjs';
import { createSSRApp, h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { Text } from '@vyrnforge/vue/text';

test('Vue Text preserves approved native semantics and typography roles during SSR', async () => {
  const html = await renderToString(createSSRApp({
    render: () => h('div', null, [
      h(Text, { as: 'h3', variant: 'title-md', id: 'section-title' }, () => 'Section'),
      h(Text, { as: 'blockquote', variant: 'body-lg', cite: 'https://example.com/source' }, () => 'Quotation'),
      h(Text, { as: 'time', variant: 'caption', datetime: '2026-11-10' }, () => 'November 10'),
      h(Text, { as: 'mark', variant: 'body-md' }, () => 'Highlighted'),
    ])
  }));

  assertTextSsr(html, { headingTag: 'H3', headingId: 'section-title', headingVariant: 'title-md' });
});
