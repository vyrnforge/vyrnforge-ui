import { test, expect } from '@playwright/test';

test('neutral typography operates independently from all component styles', async ({ page }) => {
  await page.goto('/components/typography/web.html');
  const neutral = page.locator('#neutral');
  await expect(neutral).toHaveCSS('font-size', '14px');
  await expect(neutral).toHaveCSS('font-weight', '600');
  await expect(neutral).toHaveCSS('color', 'rgb(30, 60, 90)');
  await expect(neutral).toHaveCSS('margin-block-start', '14px');
  await expect(page.locator('#scoped')).toHaveCSS('font-size', '20px');
  await expect(page.locator('#scoped')).toHaveJSProperty('tagName', 'BUTTON');
  await expect(page.locator('#prose')).toHaveCSS('font-size', '30px');
  await expect(page.locator('#legacy')).toHaveCSS('font-size', '14px');
});
