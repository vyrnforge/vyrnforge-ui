import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
import { ranges } from './range-fixture.mjs';

const themes = [
  ['light', 'rgb(36, 94, 219)'],
  ['dark', 'rgb(141, 180, 255)'],
];

test('public RangeSlider CSS resolves canonical root spacing and selected accent in light and dark themes', async ({
  page,
}) => {
  await page.goto('/components/range-slider/web.html');
  const { root, start } = ranges(page);
  // The fixture owns its page surface; the standalone component CSS does not.
  await page.locator('body').evaluate((element) => {
    element.style.backgroundColor = 'var(--vf-color-surface)';
    element.style.color = 'var(--vf-color-text)';
  });
  for (const [theme, accentColor] of themes) {
    await page.locator('html').evaluate((element, value) => element.setAttribute('data-vf-theme', value), theme);
    await expect(root).toHaveCSS('gap', '8px');
    await expect(start).toHaveCSS('accent-color', accentColor);
    await expectNoAxeViolations(page);
  }
});
