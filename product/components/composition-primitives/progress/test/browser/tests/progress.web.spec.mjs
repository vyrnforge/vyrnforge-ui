import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';

test('Progress independent Web presentation and accessibility', async ({ page }) => {
  await page.goto('/components/progress/web.html');
  await expect(page.getByRole('progressbar', { name: 'Upload' })).toHaveJSProperty('value', 48);
  await expect(page.getByRole('progressbar', { name: 'Preparing' })).not.toHaveAttribute('value');
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(page.getByRole('progressbar', { name: 'Upload' })).toBeVisible();
  await expectNoAxeViolations(page);
});
