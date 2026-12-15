import { test, expect } from '@playwright/test';

test('Switch fixed Size selection and generated usage retain explicit medium', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/switch/');
  const studio = page.locator('[data-vf-docs-family-studio]').first();
  const size = studio.getByRole('radiogroup', { name: 'Size', exact: true });
  const specimen = studio.locator('[data-vf-docs-specimen-content] [data-vf-switch-presentation]');
  const source = studio.getByRole('region', { name: 'Generated React usage' });
  await expect(size).toHaveCount(1);
  await expect(size.getByRole('radio', { name: 'Medium (md)', exact: true })).toBeChecked();
  await expect(specimen).toHaveAttribute('data-vf-size', 'md');
  await expect(source).toContainText('size="md"');
  await size.getByRole('radio', { name: 'Large (lg)', exact: true }).click();
  await expect(specimen).toHaveAttribute('data-vf-size', 'lg');
  await expect(source).toContainText('size="lg"');
  await studio.getByRole('button', { name: 'Reset playground' }).click();
  await expect(specimen).toHaveAttribute('data-vf-size', 'md');
  await expect(source).toContainText('size="md"');
});
