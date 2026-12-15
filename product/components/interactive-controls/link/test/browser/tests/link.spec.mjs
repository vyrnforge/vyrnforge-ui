import { defineNativeControlBrowserTests } from '../../../../../../_test-support/native-controls/native-control-browser-tests.mjs';
await defineNativeControlBrowserTests('link');

import { test, expect } from '@playwright/test';

test('Link retains underline and focus when long text wraps', async ({ page }, testInfo) => {
  test.skip((process.env.VF_COMPONENT_PORT || 'web') !== 'web', 'Shared CSS presentation witness');
  await page.goto('/components/link/web.html');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    const section = document.createElement('section');
    section.style.inlineSize = '160px';
    section.innerHTML = '<a href="#precision-link" data-vf-link id="precision-link">InternationalizationDocumentation</a>';
    document.body.append(section);
    document.documentElement.style.fontSize = '200%';
    document.documentElement.dir = 'rtl';
  });
  const link = page.locator('#precision-link');
  await expect(link).toHaveCSS('text-decoration-line', 'underline');
  expect(await link.evaluate((element) => {
    const bounds = element.parentElement.getBoundingClientRect();
    return Array.from(element.getClientRects()).every((rect) => rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1);
  })).toBe(true);
  const thickness = await link.evaluate((element) => getComputedStyle(element).textDecorationThickness);
  await page.keyboard.press('Tab');
  await link.focus();
  await expect(link).toBeFocused();
  await expect(link).not.toHaveCSS('text-decoration-thickness', thickness);
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(link).toHaveCSS('outline-style', 'solid');
  await expect(link).toHaveCSS('text-decoration-line', 'underline');
  await link.locator('..').screenshot({ path: testInfo.outputPath('precision-link-narrow-rtl.png') });
});
