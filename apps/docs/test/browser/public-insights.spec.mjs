import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../tooling/testing/accessibility.mjs';

test('public Insights is reachable from both documentation surfaces and supports filtering and mobile reading', async ({ page }) => {
  await page.goto('/next/native-web/');
  await page.getByRole('link', { name: 'Insights', exact: true }).click();
  await expect(page).toHaveURL(/\/next\/insights\/$/);
  await expect(page.getByRole('heading', { name: 'VyrnForge Insights', level: 1 })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Framework coverage table' })).toBeVisible();
  await page.getByLabel('Filter components').fill('unlikely-missing-component-1234');
  await expect(page.getByRole('status')).toHaveText(/0 of \d+ components/);
  await page.getByLabel('Filter components').clear();
  await expect(page.getByRole('status')).not.toHaveText(/^0 of/);
  await page.getByLabel('Theme', { exact: true }).selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-vf-theme','dark');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await expectNoAxeViolations(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/next/react/');
  await page.getByRole('link', { name: 'Insights', exact: true }).click();
  await expect(page).toHaveURL(/\/next\/insights\/$/);
});
