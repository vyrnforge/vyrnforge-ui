import { test, expect } from '@playwright/test';

test('SegmentedControl scopes item sizing while preserving native radios', async ({ page }, testInfo) => {
  await page.goto('/components/segmented-control/web.html');
  const group = page.getByRole('radiogroup', { name: 'View', exact: true });
  const other = page.getByRole('radiogroup', { name: 'Other view', exact: true });
  const label = group.locator('[data-vf-segmented-control-item]').first();
  const otherLabel = other.locator('[data-vf-segmented-control-item]').first();
  const radio = group.getByRole('radio', { name: 'List', exact: true });
  await expect(label).toHaveCSS('min-height', '40px');
  await page.locator('html').evaluate((el) => el.setAttribute('data-vf-density', 'compact'));
  await expect(label).toHaveCSS('min-height', '32px');
  await page.locator('html').evaluate((el) => el.setAttribute('data-vf-control-size', 'lg'));
  await expect(label).toHaveCSS('min-height', '48px');
  await group.evaluate((el) => el.setAttribute('data-vf-control-size', 'sm'));
  await expect(label).toHaveCSS('min-height', '32px');
  await expect(otherLabel).toHaveCSS('min-height', '48px');
  await label.evaluate((el) => el.setAttribute('data-vf-size', 'md'));
  await expect(label).toHaveCSS('min-height', '40px');
  await expect(radio).toBeChecked();
  await expect(radio).toHaveCSS('width', '1px');
  await expect(radio).toHaveCSS('height', '1px');
  await group.screenshot({ path: testInfo.outputPath('segmented-control-scoped-size.png') });
  await group.getByRole('radio', { name: 'Grid', exact: true }).press('Space');
  await expect(group.getByRole('radio', { name: 'Grid', exact: true })).toBeChecked();
});
