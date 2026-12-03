import { test } from 'vitest';
import { assertInitialTabsSsr } from '../../../../../product/components/composite-widgets/disclosure-view-switching/tabs/test/ssr/tabs-ssr-contract.mjs';
import { createSSRApp, h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { TabsList, TabsPanel, TabsRoot, TabsTab } from '@vyrnforge/vue/tabs';

test('Vue Tabs server output contains complete tab relationships and state', async () => {
  const app = createSSRApp({
    render: () => h(TabsRoot, { id: 'account-tabs', defaultValue: 'overview' }, () => [
      h(TabsList, { 'aria-label': 'Account sections' }, () => [
        h(TabsTab, { value: 'overview' }, () => 'Overview'),
        h(TabsTab, { value: 'billing', disabled: true }, () => 'Billing'),
        h(TabsTab, { value: 'security' }, () => 'Security'),
      ]),
      h(TabsPanel, { value: 'overview' }, () => 'Overview panel'),
      h(TabsPanel, { value: 'billing' }, () => 'Billing panel'),
      h(TabsPanel, { value: 'security' }, () => 'Security panel'),
    ]),
  });
  const html = await renderToString(app);
  assertInitialTabsSsr(html);
});
