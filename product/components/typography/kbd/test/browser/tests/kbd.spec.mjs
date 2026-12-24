import { test, expect } from '@playwright/test';
import { expectHiddenAndRestored, expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';

const port = process.env.VF_COMPONENT_PORT || 'web';

test('Kbd preserves native semantics, presentation and adapted readability', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto(`/components/kbd/${port}.html`);
  const kbd = page.locator('#kbd');
  await expect(kbd).toHaveJSProperty('tagName', 'KBD');
  await expect(kbd).toHaveAttribute('data-vf-kbd', '');
  await expectHiddenAndRestored(kbd);
  await expect(kbd).toHaveCSS('display', 'inline-block');
  await expect(kbd).toHaveCSS('font-family', /mono/i);
  await expect(kbd).toHaveCSS('border-bottom-width', '2px');
  if (port === 'react') await expect(kbd).toHaveAttribute('title', 'Enter key');
  await expectNoAxeViolations(page);
  if (port === 'web' && testInfo.project.name === 'chromium') await page.screenshot({
    path: testInfo.outputPath(`kbd-${port}-light.png`), fullPage: false,
  });

  await page.setViewportSize({ width: 320, height: 720 });
  await page.locator('html').evaluate(el => { el.dir = 'rtl'; el.style.fontSize = '200%'; el.dataset.vfTheme = 'dark'; });
  await expect(page.locator('#kbd')).toHaveText('Enter');
  await kbd.evaluate(node => { node.textContent = 'KeyboardShortcut'.repeat(8); });
  const sizes = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(sizes.scrollWidth).toBeLessThanOrEqual(sizes.clientWidth);
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(page.locator('#kbd')).toHaveCSS('border-top-style', 'solid');
  expect(errors).toEqual([]);
});
