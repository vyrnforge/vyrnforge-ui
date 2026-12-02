import { test } from '@playwright/test';
import { assertMediumInlineInset } from '../../../../../../../_test-support/browser-css/medium-inline-inset-evidence.mjs';

test('public Combobox CSS uses canonical medium control inset and preserves overrides in forced colors', async ({
  page,
}) => {
  await page.goto('/components/combobox/web.html');

  const input = page.getByRole('combobox', { name: 'Framework' });
  await assertMediumInlineInset(page, input);
});
