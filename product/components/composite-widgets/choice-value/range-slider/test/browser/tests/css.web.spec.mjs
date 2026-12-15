import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
import { ranges } from './range-fixture.mjs';

const themes = [
  ['light', 'rgb(23, 94, 149)'],
  ['dark', 'rgb(130, 200, 250)'],
];

test('public RangeSlider CSS resolves canonical root spacing and selected accent in light and dark themes', async ({
  page,
}, testInfo) => {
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
    await start.focus();
    await start.press('Tab');
    const end = ranges(page).end;
    await expect(end).toBeFocused();
    await expect(end).toHaveCSS('outline-style', 'solid');
    await expect(end).toHaveCSS('outline-width', '2px');
    await expect(end).toHaveCSS('outline-offset', '2px');
    await root.screenshot({ path: testInfo.outputPath('range-slider-precision-' + theme + '.png') });
    await expectNoAxeViolations(page);
  }
});
