import { test, expect } from '@playwright/test';

test('Native documentation bottom-navigation preview is insulated from prose spacing', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/native-web/components/side-nav/');
  const nav = page.getByRole('navigation', { name: 'Mobile destinations' });
  await expect(nav).toBeVisible();
  await nav.evaluate(node => {
    node.style.setProperty('--vf-navigation-font-size', '1.25rem');
    node.style.setProperty('--vf-navigation-current-font-weight', '800');
    node.style.setProperty('--vf-navigation-icon-size', '1.5rem');
    node.querySelectorAll('[data-vf-side-nav-label]')[1].textContent = 'Project management';
  });
  for (const width of [1440, 480, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const theme of ['light', 'dark']) {
      await page.locator('html').evaluate((root, value) => root.setAttribute('data-vf-theme', value), theme);
      for (const dir of ['ltr', 'rtl']) {
        await page.locator('html').evaluate((root, direction) => { root.dir = direction; }, dir);
        await nav.getByRole('link').evaluateAll(links => links.forEach((link, index) => {
          if (index === 1) link.setAttribute('aria-current', 'page');
          else link.removeAttribute('aria-current');
        }));
        await assertAlignedRows(nav);
      }
    }
  }
  const path = testInfo.outputPath('native-docs-bottom-wrapped.png');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await nav.screenshot({ path, animations: 'disabled' });
  await testInfo.attach('native-docs-bottom-wrapped', { path, contentType: 'image/png' });
});
