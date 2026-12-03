import { test } from 'vitest';
import { assertInitialTabsSsr } from '../../../../../product/components/composite-widgets/disclosure-view-switching/tabs/test/ssr/tabs-ssr-contract.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TabsList, TabsPanel, TabsRoot, TabsTab } from '@vyrnforge/react/tabs';

test('React Tabs server output contains complete tab relationships and state', () => {
  const html = renderToStaticMarkup(createElement(
    TabsRoot,
    { id: 'account-tabs', defaultValue: 'overview' },
    createElement(TabsList, { 'aria-label': 'Account sections' },
      createElement(TabsTab, { value: 'overview' }, 'Overview'),
      createElement(TabsTab, { value: 'billing', disabled: true }, 'Billing'),
      createElement(TabsTab, { value: 'security' }, 'Security'),
    ),
    createElement(TabsPanel, { value: 'overview' }, 'Overview panel'),
    createElement(TabsPanel, { value: 'billing' }, 'Billing panel'),
    createElement(TabsPanel, { value: 'security' }, 'Security panel'),
  ));

  assertInitialTabsSsr(html);
});
