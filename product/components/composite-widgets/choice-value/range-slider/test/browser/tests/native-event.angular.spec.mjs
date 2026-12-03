import { test, expect } from '@playwright/test';
import { ranges } from './range-fixture.mjs';

test('Angular synchronizes the pair bounds in the native input event turn', async ({ page }) => {
  await page.goto('/components/range-slider/angular.html');
  const { root, start, end } = ranges(page);
  await start.press('ArrowRight');
  await expect(root).toHaveAttribute('data-requested', '[25,80]');
  expect(
    await end.evaluate((element) => {
      element.value = '100';
      element.dispatchEvent(new Event('input', { bubbles: true }));
      const start = element.closest('[data-vf-range-slider-root]').querySelector('[data-vf-range-slider-start]');
      return { maximum: start.max, upper: element.value };
    }),
  ).toEqual({ maximum: '100', upper: '100' });
  await start.press('End');
  await expect(root).toHaveAttribute('data-requested', '[100,100]');
});
