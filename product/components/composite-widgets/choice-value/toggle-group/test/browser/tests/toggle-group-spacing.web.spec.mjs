import { test } from '@playwright/test';
import { assertMediumInlineInset } from '../../../../../../../_test-support/browser-css/medium-inline-inset-evidence.mjs';

test('public ToggleGroup CSS uses canonical medium item inset and preserves overrides in forced colors', async ({
  page,
}) => {
  await page.goto('/components/toggle-group/web.html');

  const group = page.locator('#group');
  const item = page.locator('#bold');
  await assertMediumInlineInset(page, item, group);
});
