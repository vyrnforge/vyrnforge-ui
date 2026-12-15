import { test, expect } from '@playwright/test';

test('Rating maximum and score share normalized inspector and source bounds', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/rating/');
  const studio = page.locator('[data-vf-docs-family-studio]').first();
  const properties = studio.getByRole('region', { name: 'Properties', exact: true });
  const preview = studio.getByRole('region', { name: / preview$/ });
  const source = studio.getByRole('region', { name: 'Generated React usage' });
  const maximum = properties.getByRole('spinbutton', { name: 'Maximum', exact: true });
  const score = properties.getByRole('spinbutton', { name: 'Value', exact: true });
  await maximum.fill('2');
  await expect(score).toHaveValue('2');
  await expect(score).toHaveAttribute('max', '2');
  await expect(preview.getByRole('radio')).toHaveCount(2);
  await expect(preview.getByRole('radio').nth(1)).toBeChecked();
  await expect(source).toContainText('defaultValue={2}');
  await expect(source).toContainText('max={2}');
  await score.fill('0');
  await expect(score).toHaveValue('0');
  await expect(preview.getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(source).toContainText('defaultValue={0}');
  await studio.screenshot({ path: testInfo.outputPath('rating-score-bounds.png'), animations: 'disabled' });
  await studio.getByRole('button', { name: 'Reset playground' }).click();
  await expect(maximum).toHaveValue('5');
  await expect(score).toHaveValue('3');
});
