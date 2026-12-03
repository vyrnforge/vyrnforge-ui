import { test, expect } from '@playwright/test';

test('Angular Escape returns focus before the next keyboard event', async ({ page }) => {
  await page.goto('/components/multi-select/angular.html');
  await page.waitForFunction(() => document.body.dataset.multiReady === 'true');
  await page.locator('[data-vf-multi-select-trigger]').first().press('ArrowDown');
  await expect(page.locator('#angular-one')).toBeFocused();
  const focused = await page.locator('#angular-one').evaluate((node) => {
    node.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    return document.activeElement?.id;
  });
  expect(focused).toBe(await page.locator('[data-vf-multi-select-trigger]').first().getAttribute('id'));
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#angular-one')).toBeFocused();
});
