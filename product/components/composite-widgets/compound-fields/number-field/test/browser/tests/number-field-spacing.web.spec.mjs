import { test } from '@playwright/test';
import { assertMediumInlineInset } from '../../../../../../../_test-support/browser-css/medium-inline-inset-evidence.mjs';

test('public NumberField CSS uses canonical medium control inset and preserves overrides in forced colors', async ({
  page,
}) => {
  await page.goto('/components/number-field/web.html');

  const input = page.locator('#input');
  await assertMediumInlineInset(page, input);
});
