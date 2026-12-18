import { test, expect } from '@playwright/test';

test('documentation entrypoints and representative component routes render', async ({ page }) => {
  for (const route of ['/next/native-web/', '/next/react/', '/next/native-web/components/button/', '/next/react/components/button/']) {
    const response = await page.goto(route);
    expect(response.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
  }
});
