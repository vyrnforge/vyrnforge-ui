import { test, expect } from '@playwright/test';

test('preview-card shadow light/dark visual evidence', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });

  for (const viewport of [
    { width: 1280, height: 720, label: 'desktop' },
    { width: 320, height: 480, label: 'narrow-200pct-text' },
  ]) {
    for (const theme of ['light', 'dark']) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto('/components/preview-card/web.html');
      await page.locator('html').evaluate(
        (element, state) => {
          element.dataset.vfTheme = state.theme;
          element.style.fontSize = state.enlarged ? '200%' : '';
        },
        { theme, enlarged: viewport.width === 320 },
      );
      // Native Web preview remains visible in the authored baseline.
      const surface = page.locator('#c');
      await expect(surface).toBeVisible();
      // Static Web owns presentation; the authored page can scroll. Capture the
      // whole card rather than accepting a displayed but offscreen element.
      await surface.scrollIntoViewIfNeeded();
      await expect(surface).toBeInViewport({ ratio: 1 });
      await expect(surface.getByRole('button', { name: 'Save preview' })).toBeInViewport({ ratio: 1 });

      // Simulate ONLY the old fallback shadow, not a separate old-build screenshot.
      await surface.evaluate((element) =>
        element.style.setProperty(
          '--vf-shadow-popover',
          '0 0.5rem 1.5rem color-mix(in srgb, var(--vf-color-text) 18%, transparent)',
        ),
      );
      const legacyName = 'preview-card-previous-shadow-' + theme + '-' + viewport.label;
      const legacyPath = testInfo.outputPath(legacyName + '.png');
      await page.screenshot({ path: legacyPath, fullPage: false, animations: 'disabled' });
      await testInfo.attach(legacyName, { path: legacyPath, contentType: 'image/png' });

      await surface.evaluate((element) => element.style.removeProperty('--vf-shadow-popover'));
      const currentName = 'preview-card-canonical-shadow-' + theme + '-' + viewport.label;
      const currentPath = testInfo.outputPath(currentName + '.png');
      await page.screenshot({ path: currentPath, fullPage: false, animations: 'disabled' });
      await testInfo.attach(currentName, { path: currentPath, contentType: 'image/png' });
      await expect(surface).toHaveCSS('z-index', 'auto');
      await surface.evaluate((element) => element.style.setProperty('--vf-shadow-md', '0 0 0 7px rgb(1 2 3)'));
      await expect(surface).toHaveCSS('box-shadow', 'rgb(1, 2, 3) 0px 0px 0px 7px');
      await surface.evaluate((element) => element.style.setProperty('--vf-shadow-popover', '0 0 0 9px rgb(4 5 6)'));
      await expect(surface).toHaveCSS('box-shadow', 'rgb(4, 5, 6) 0px 0px 0px 9px');
      await page.emulateMedia({ forcedColors: 'active' });
      await expect(surface).toHaveCSS('box-shadow', 'none');
      await page.emulateMedia({ forcedColors: 'none' });
    }
  }
});
