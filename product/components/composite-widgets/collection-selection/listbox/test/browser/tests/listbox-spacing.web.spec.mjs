import { test } from '@playwright/test';
import { assertMediumInlineInset } from '../../../../../../../_test-support/browser-css/medium-inline-inset-evidence.mjs';

test('public Listbox CSS uses canonical medium option inset and preserves overrides in forced colors', async ({
  page,
}) => {
  await page.goto('/components/listbox/web.html');

  const listbox = page.locator('#web-list');
  const option = page.locator('#web-one');
  await assertMediumInlineInset(page, option, listbox);
});
