import { test, expect } from '@playwright/test';

test('popover shadow comparison provides actual-size light/dark evidence for review', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });

  for (const viewport of [
    { width: 1280, height: 720, label: 'desktop' },
    { width: 320, height: 480, label: 'narrow-200pct-text' },
  ]) {
    for (const theme of ['light', 'dark']) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto('/components/popover/web.html');
      await page.locator('html').evaluate(
        (element, state) => {
          element.dataset.vfTheme = state.theme;
          element.style.fontSize = state.enlarged ? '200%' : '';
        },
        { theme, enlarged: viewport.width === 320 },
      );
      await page.locator('#t').click();
      const surface = page.locator('#c');
      await expect(surface).toBeVisible();
      // A native popup must actually fit in the captured viewport.
      await expect(surface).toBeInViewport({ ratio: 1 });
      await expect(surface.getByRole('button', { name: 'Inside action' })).toBeInViewport({ ratio: 1 });

      // Simulate ONLY the old fallback shadow, not a separate old-build screenshot.
      await surface.evaluate((element) =>
        element.style.setProperty(
          '--vf-shadow-popover',
          '0 0.5rem 1.5rem color-mix(in srgb, var(--vf-color-text) 18%, transparent)',
        ),
      );
      const legacyName = 'popover-previous-shadow-' + theme + '-' + viewport.label;
      const legacyPath = testInfo.outputPath(legacyName + '.png');
      await page.screenshot({ path: legacyPath, fullPage: false, animations: 'disabled' });
      await testInfo.attach(legacyName, { path: legacyPath, contentType: 'image/png' });

      await surface.evaluate((element) => element.style.removeProperty('--vf-shadow-popover'));
      const currentName = 'popover-canonical-shadow-' + theme + '-' + viewport.label;
      const currentPath = testInfo.outputPath(currentName + '.png');
      await page.screenshot({ path: currentPath, fullPage: false, animations: 'disabled' });
      await testInfo.attach(currentName, { path: currentPath, contentType: 'image/png' });
      await expect(surface).toHaveCSS('z-index', 'auto');
      await surface.evaluate((element) => element.style.setProperty('--vf-shadow-md', '0 0 0 7px rgb(1 2 3)'));
      try {
        await expect(surface).toHaveCSS('box-shadow', 'rgb(1, 2, 3) 0px 0px 0px 7px');
      } catch (error) {
        // QA-only diagnostic. Preserve the original assertion and failure.
        const diagnosis = await surface.evaluate((element) => {
          const read = () => {
            const style = getComputedStyle(element);
            const rect = element.getBoundingClientRect();
            return {
              inline: element.getAttribute('style'),
              medium: style.getPropertyValue('--vf-shadow-md'),
              override: style.getPropertyValue('--vf-shadow-popover'),
              shadow: style.boxShadow,
              positionArea: style.getPropertyValue('position-area'),
              fallbacks: style.getPropertyValue('position-try-fallbacks'),
              forcedColors: matchMedia('(forced-colors: active)').matches,
              rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
            };
          };
          const original = element.getAttribute('style');
          const initial = read();
          element.style.setProperty('--vf-shadow-popover', '0 0 0 9px rgb(4 5 6)');
          const explicitComponent = read();
          element.style.removeProperty('--vf-shadow-popover');
          element.style.setProperty('position-try-fallbacks', 'none');
          const withoutFallback = read();
          element.style.setProperty('position-try-fallbacks', 'none');
          element.style.setProperty('--vf-shadow-md', '0 0 0 8px rgb(7 8 9)');
          const changedWithoutFallback = read();
          if (original === null) element.removeAttribute('style');
          else element.setAttribute('style', original);
          return { initial, explicitComponent, withoutFallback, changedWithoutFallback };
        });
        console.log('Popover shadow diagnosis', theme, viewport.label, JSON.stringify(diagnosis));
        await testInfo.attach('popover-shadow-diagnosis', {
          body: JSON.stringify({ theme, viewport, diagnosis }, null, 2),
          contentType: 'application/json',
        });
        throw error;
      }
      await surface.evaluate((element) => element.style.setProperty('--vf-shadow-popover', '0 0 0 9px rgb(4 5 6)'));
      await expect(surface).toHaveCSS('box-shadow', 'rgb(4, 5, 6) 0px 0px 0px 9px');
      await page.emulateMedia({ forcedColors: 'active' });
      await expect(surface).toHaveCSS('box-shadow', 'none');
      await page.emulateMedia({ forcedColors: 'none' });
    }
  }
});
