import { test } from '@playwright/test';
import { assertMediumInlineInset } from '../../../../../../../_test-support/browser-css/medium-inline-inset-evidence.mjs';

test('public SplitButton CSS uses canonical medium action inset and preserves overrides in forced colors', async ({
  page,
}) => {
  await page.goto('/components/split-button/web.html');

  const root = page.locator('[data-vf-split-button-root]');
  const action = page.locator('#action');
  await assertMediumInlineInset(page, action, root);
});
