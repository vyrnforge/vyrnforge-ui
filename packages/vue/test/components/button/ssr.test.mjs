import { test } from 'vitest';
import { assertLoadingButtonSsr } from '../../../../../product/components/interactive-controls/button/test/ssr/button-ssr-contract.mjs';
import { createSSRApp, h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { Button } from '@vyrnforge/vue/button';

test('Vue Button server output is native-complete and preserves native attributes', async () => {
  const app = createSSRApp({ render: () => h(Button, { loading: true, name: 'save', value: 'yes' }, () => 'Save') });
  const html = await renderToString(app);
  assertLoadingButtonSsr(html);
});
