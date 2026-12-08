import { test, expect } from '@playwright/test';

async function paintedPixels(page, points) {
  const png = await page.screenshot({ animations: 'disabled', scale: 'css' });
  return page.evaluate(
    async ({ png, points }) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + png;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      return points.map(({ x, y }) => Array.from(context.getImageData(x, y, 1, 1).data));
    },
    { png: png.toString('base64'), points },
  );
}

async function shadowPixel(page, surface) {
  const rect = await surface.boundingBox();
  if (!rect) throw new Error('Expected visible Popover bounds');
  const x = Math.floor(rect.x) - 3;
  const y = Math.floor(rect.y + rect.height / 2);
  expect(x).toBeGreaterThanOrEqual(0);
  expect(y).toBeGreaterThanOrEqual(0);
  return (await paintedPixels(page, [{ x, y }]))[0];
}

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
      const surface = page.locator('#c');
      // Verify the CSS contract before native positioning chooses a fallback.
      // Firefox 157 can report stale CSSOM values for an active fallback even when
      // the browser paints the current style (#1816). Do not skip any engine.
      const canonicalShadow = await surface.evaluate((element) => {
        const probe = document.createElement('span');
        probe.style.boxShadow = 'var(--vf-shadow-md)';
        element.parentElement.append(probe);
        const shadow = getComputedStyle(probe).boxShadow;
        probe.remove();
        return shadow;
      });
      await expect(surface).toHaveCSS('box-shadow', canonicalShadow);
      await surface.evaluate((element) => element.style.setProperty('--vf-shadow-md', '0 0 0 7px rgb(1 2 3)'));
      await expect(surface).toHaveCSS('box-shadow', 'rgb(1, 2, 3) 0px 0px 0px 7px');
      await surface.evaluate((element) => element.style.setProperty('--vf-shadow-popover', '0 0 0 9px rgb(4 5 6)'));
      await expect(surface).toHaveCSS('box-shadow', 'rgb(4, 5, 6) 0px 0px 0px 9px');
      await surface.evaluate((element) => {
        element.style.removeProperty('--vf-shadow-md');
        element.style.removeProperty('--vf-shadow-popover');
      });
      await page.locator('#t').click();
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
      // Measure the actual opaque spread-shadow pixels while the popup remains open.
      // The same assertion catches missing token bindings in all three browser engines.
      await surface.evaluate((element) => element.style.setProperty('--vf-shadow-md', '0 0 0 7px rgb(1 2 3)'));
      await expect.poll(() => shadowPixel(page, surface)).toEqual([1, 2, 3, 255]);
      await surface.evaluate((element) => element.style.setProperty('--vf-shadow-popover', '0 0 0 9px rgb(4 5 6)'));
      await expect.poll(() => shadowPixel(page, surface)).toEqual([4, 5, 6, 255]);
      await page.emulateMedia({ forcedColors: 'active' });
      // Compare with a known no-shadow render under the same media preference.
      await surface.evaluate((element) => {
        element.style.boxShadow = 'none';
      });
      const noShadow = await shadowPixel(page, surface);
      expect(noShadow).not.toEqual([4, 5, 6, 255]);
      await surface.evaluate((element) => element.style.removeProperty('box-shadow'));
      await expect.poll(() => shadowPixel(page, surface)).toEqual(noShadow);
      await expect(surface).toBeInViewport({ ratio: 1 });
      await page.emulateMedia({ forcedColors: 'none' });
    }
  }
});

test('fallback-positioned Popover paints current theme foreground and surface while open', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/components/popover/web.html');
  await page.locator('html').evaluate((root) => {
    root.dataset.vfTheme = 'light';
    root.style.fontSize = '200%';
  });
  await page.locator('#t').click();
  const surface = page.locator('#c');
  await expect(surface).toBeVisible();
  await expect(surface).toBeInViewport({ ratio: 1 });
  const placement = await page.evaluate(() => {
    const content = document.querySelector('#c').getBoundingClientRect();
    const trigger = document.querySelector('#t').getBoundingClientRect();
    return content.bottom <= trigger.top + 1;
  });
  expect(placement).toBe(true);

  // A small, layout-neutral currentColor witness samples the actual inherited foreground.
  const witness = await surface.evaluate((node) => {
    const sample = document.createElement('span');
    sample.setAttribute('aria-hidden', 'true');
    Object.assign(sample.style, {
      position: 'absolute',
      top: '10px',
      left: '24px',
      width: '8px',
      height: '8px',
      background: 'currentColor',
      pointerEvents: 'none',
    });
    node.append(sample);
    const rect = sample.getBoundingClientRect();
    const panel = node.getBoundingClientRect();
    return [
      { x: Math.floor(rect.x + 4), y: Math.floor(rect.y + 4) },
      { x: Math.floor(panel.x + 40), y: Math.floor(panel.y + 14) },
    ];
  });
  for (const theme of ['light', 'dark', 'light']) {
    const expected = await page.locator('html').evaluate((root, theme) => {
      root.dataset.vfTheme = theme;
      const style = getComputedStyle(root);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const context = canvas.getContext('2d');
      return ['--vf-color-text', '--vf-color-surface-elevated'].map((token) => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = style.getPropertyValue(token).trim() || style.getPropertyValue('--vf-color-surface').trim();
        context.fillRect(0, 0, 1, 1);
        return Array.from(context.getImageData(0, 0, 1, 1).data);
      });
    }, theme);
    await expect.poll(() => paintedPixels(page, witness)).toEqual(expected);
    await expect(surface).toBeVisible();
    await expect(surface).toBeInViewport({ ratio: 1 });
  }
});
