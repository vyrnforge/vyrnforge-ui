import { test, expect } from '@playwright/test';

test('Native Pagination guide exposes authored page ranges without JavaScript', async ({ browser }, testInfo) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });
  try {
    const page = await context.newPage();
    await page.goto('/next/native-web/components/pagination/');
    const nav = page.getByRole('navigation', { name: 'Result pages', exact: true });
    await expect(nav.getByRole('link', { name: 'First', exact: true })).toHaveAttribute('href', '#results-1');
    await expect(nav.getByRole('link', { name: 'Last', exact: true })).toHaveAttribute('href', '#results-10');
    await expect(nav.getByRole('link', { name: 'Page 2', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(nav.locator('[data-vf-pagination-ellipsis]')).toHaveCount(1);
    expect(await nav.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
    await nav.screenshot({ path: testInfo.outputPath('native-pagination-guide-mobile.png'), animations: 'disabled' });
  } finally {
    await context.close();
  }
});

test('React Pagination example windows destinations and restores focus at result boundaries', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto('/next/react/examples/pagination/basic/');
  const nav = page.getByRole('navigation', { name: 'Pagination', exact: true });
  const current = nav.locator('[aria-current="page"]');
  const first = nav.getByRole('link', { name: 'First', exact: true });
  const last = nav.getByRole('link', { name: 'Last', exact: true });
  await expect(current).toHaveAccessibleName('Page 2');
  await expect(nav.locator('[data-vf-pagination-ellipsis]')).toHaveCount(1);
  await expect(last).toHaveAttribute('href', '?page=10');
  await last.focus();
  await page.keyboard.press('Enter');
  await expect(current).toHaveAccessibleName('Page 10');
  await expect(current).toBeFocused();
  await expect(last).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Next', exact: true })).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText('Page 10 of 10');
  await nav.screenshot({ path: testInfo.outputPath('react-pagination-last-desktop.png'), animations: 'disabled' });
  await first.focus();
  await page.keyboard.press('Enter');
  await expect(current).toHaveAccessibleName('Page 1');
  await expect(current).toBeFocused();
  await expect(first).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Previous', exact: true })).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText('Page 1 of 10');
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.style.fontSize = '200%';
    document.documentElement.setAttribute('data-vf-theme', 'dark');
  });
  await page.setViewportSize({ width: 320, height: 800 });
  expect(await nav.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  await expect(current).toBeFocused();
  await nav.screenshot({ path: testInfo.outputPath('react-pagination-first-mobile-rtl.png'), animations: 'disabled' });
  await page.goto('/next/react/examples/pagination/basic/?page=7');
  await expect(current).toHaveAccessibleName('Page 7');
  await expect(page.getByRole('status')).toHaveText('Page 7 of 10');
  await page.goto('/next/react/examples/pagination/basic/?page=99');
  await expect(current).toHaveAccessibleName('Page 2');
});

test('React standalone Pagination can jump from page 1 to 50 of 120 and browse neighboring destinations', async ({ page }) => {
  await page.goto('/next/react/examples/pagination/basic/?total=120&page=1');
  const nav = page.getByRole('navigation', { name: 'Pagination', exact: true });
  await nav.getByRole('button', { name: 'Jump to any page, after current page', exact: true }).click();
  const jump = page.getByRole('spinbutton', { name: 'Go to page' });
  await jump.fill('50');
  await jump.press('Enter');
  await expect(nav.locator('[aria-current="page"]')).toHaveAccessibleName('Page 50');
  await expect(nav.locator('[aria-current="page"]')).toBeFocused();
  await expect(nav.getByRole('link', { name: 'Page 49', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Page 51', exact: true })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Page 50 of 120');
  await nav.getByRole('button', { name: 'Jump to any page, after current page', exact: true }).click();
  await jump.fill('121');
  await page.getByRole('button', { name: 'Go', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Enter a whole page number from 1 to 120.');
  await expect(page.getByRole('status')).toHaveText('Page 50 of 120');
  await expect(jump).toBeFocused();
  await jump.press('Escape');
  await expect(nav.locator('[aria-current="page"]')).toHaveAccessibleName('Page 50');
  await page.goto('/next/react/examples/pagination/basic/?total=1000000&page=500000');
  await expect(nav.locator('[aria-current="page"]')).toHaveAccessibleName('Page 500000');
  expect(await nav.getByRole('link').count()).toBeLessThanOrEqual(12);
});
