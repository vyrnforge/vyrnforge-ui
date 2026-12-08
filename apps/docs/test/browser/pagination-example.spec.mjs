import { test, expect } from '@playwright/test';

test('React standalone Pagination can jump from page 1 to 50 of 120 and browse neighboring destinations', async ({ page }) => {
  await page.goto('/next/react/examples/pagination/basic/?total=120&page=1');
  const nav = page.getByRole('navigation', { name: 'Pagination', exact: true });
  await nav.getByRole('button', { name: 'Jump to any page, after current page', exact: true }).click();
  const jump = page.getByRole('textbox', { name: 'Go to page' });
  await jump.fill('50');
  await jump.press('Enter');
  await expect(nav.locator('[aria-current="page"]')).toHaveAccessibleName('Page 50');
  await expect(nav.locator('[aria-current="page"]')).toBeFocused();
  await expect(nav.getByRole('link', { name: 'Page 49', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Page 51', exact: true })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Page 50 of 120');
  await nav.getByRole('button', { name: 'Jump to any page, after current page', exact: true }).click();
  await jump.fill('121');
  await expect(jump).toHaveValue('50');
  await jump.press('Enter');
  await expect(page.getByRole('alert')).toHaveText('Enter a whole page number from 1 to 120.');
  await expect(page.getByRole('status')).toHaveText('Page 50 of 120');
  await expect(jump).toBeFocused();
  await jump.press('Escape');
  await expect(nav.locator('[aria-current="page"]')).toHaveAccessibleName('Page 50');
  await page.goto('/next/react/examples/pagination/basic/?total=1000000&page=500000');
  await expect(nav.locator('[aria-current="page"]')).toHaveAccessibleName('Page 500000');
  expect(await nav.getByRole('link').count()).toBeLessThanOrEqual(12);
});
