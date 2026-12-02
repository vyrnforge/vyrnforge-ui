import { test } from '@playwright/test';
import { assertMediumInlineInset } from '../../../../../../../_test-support/browser-css/medium-inline-inset-evidence.mjs';

test('public Select CSS uses canonical medium trigger inset and preserves overrides in forced colors', async ({
  page,
}) => {
  await page.goto('/components/select/web.html');

  const trigger = page.locator('#trigger');
  await assertMediumInlineInset(page, trigger);
});
