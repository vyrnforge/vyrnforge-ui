import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';

const port = process.env.VF_COMPONENT_PORT || 'web';

test('Code preserves native markup, presentation and adapted readability', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto(`/components/code/${port}.html`);
  const inline = page.locator('#inline');
  const block = page.locator('#block');
  await expect(inline).toHaveJSProperty('tagName', 'CODE');
  await expect(inline).toHaveAttribute('data-vf-code', '');
  await expect(block).toHaveJSProperty('tagName', 'PRE');
  await expect(block).toHaveAttribute('data-vf-code-block', '');
  await expect(block.locator('code')).toHaveCount(1);
  await expect(inline).toHaveCSS('font-family', /mono/i);
  await expect(inline).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(block).toHaveCSS('overflow-x', 'auto');
  if (port === 'react') {
    await expect(page.locator('#inline')).toHaveAttribute('title', 'Run tests');
    await expect(block).toHaveAttribute('aria-label', 'Run Vitest');
  }
  await expectNoAxeViolations(page);
  if (port === 'web' && testInfo.project.name === 'chromium') await page.screenshot({
    path: testInfo.outputPath(`code-${port}-light.png`), fullPage: false,
  });

  await page.setViewportSize({ width: 320, height: 760 });
  await page.locator('html').evaluate(el => { el.dir = 'rtl'; el.dataset.vfTheme = 'dark'; el.style.fontSize = '200%'; });
  await expect(page.locator('#inline')).toContainText('pnpm test');
  await expect(page.locator('#block code')).toContainText('pnpm exec vitest run');
  await inline.evaluate(node => { node.textContent = 'veryLongIdentifier'.repeat(10); });
  await block.locator('code').evaluate(node => { node.textContent = 'example()'.repeat(50); });
  expect(await block.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true);
  const bounds = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.clientWidth);
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(page.locator('#block')).toHaveCSS('border-top-style', 'solid');
  expect(errors).toEqual([]);
});
