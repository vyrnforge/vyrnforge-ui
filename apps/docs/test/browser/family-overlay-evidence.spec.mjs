import { test, expect } from '@playwright/test';

// Capture the production Studio's actual open top-layer surfaces, not its resting measurement frame.
for (const viewport of [
  { name: 'mobile', width: 320, height: 900 },
]) {
  test('Anchored overlay family open Popover at ' + viewport.name, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/next/react/components/popover/');
    await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
    const studio = page.locator('[data-vf-docs-family-studio]');
    await studio.getByRole('button', { name: 'Inspect measurements', exact: true }).click();
    const heading = studio.getByRole('heading', { name: 'Popover measurements', exact: true });
    const expand = studio.getByRole('button', { name: 'Expand canvas', exact: true });
    if (viewport.name === 'mobile') {
      const headingBox = await heading.boundingBox();
      const expandBox = await expand.boundingBox();
      expect(headingBox).not.toBeNull();
      expect(expandBox).not.toBeNull();
      expect(expandBox.y).toBeGreaterThanOrEqual(headingBox.y + headingBox.height);
    }
    const trigger = studio.getByRole('button', { name: 'Open details', exact: true });
    await trigger.click();
    const popover = studio.getByRole('region', { name: / preview$/ }).locator('[data-vf-popover-content]');
    await expect(popover).toBeVisible();
    expect(await popover.evaluate(element => element.matches(':popover-open'))).toBe(true);
    await expect(popover).toHaveCSS('opacity', '1');
    await expect.poll(() => popover.evaluate(element => element.getAnimations({ subtree: true }).filter(animation => animation.playState === 'running' && Number.isFinite(animation.effect?.getComputedTiming().endTime)).length)).toBe(0);
    const box = await popover.boundingBox();
    expect(box).not.toBeNull();
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(box.y).toBeGreaterThanOrEqual(-1);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
    await page.screenshot({ path: testInfo.outputPath('popover-family-open-' + viewport.name + '.png') });
    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
  });
}

// The three capabilities retain different native contracts and share only the
// documentation workspace. Exercise the actual top layer and public callbacks.
for (const id of ['popover', 'tooltip', 'preview-card']) {
  test('Anchored overlay focused workspace: ' + id, async ({ page, request }, testInfo) => {
    test.setTimeout(120_000);
    for (const viewport of [{ width: 1440, height: 1000 }, { width: 375, height: 900 }]) {
      await page.setViewportSize(viewport);
      await page.goto('/next/react/components/' + id + '/');
      const studio = page.locator('[data-vf-docs-family-studio]');
      await expect(studio).toHaveAttribute('data-vf-docs-family-rail', '');
      await expect(studio.locator('[data-vf-docs-capability]')).toHaveCount(3);
      await expect(studio.locator('[data-vf-docs-capability="component:' + id + '"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(studio.locator('[data-vf-docs-preview-header]')).toHaveCount(1);
      await expect(studio.getByRole('radiogroup', { name: 'Quick preview width' })).toHaveCount(1);
      await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/' + id);
      if (viewport.width < 400) {
        await studio.getByRole('radiogroup', { name: 'Quick preview appearance' }).getByRole('radio', { name: 'Dark preview', exact: true }).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
        await studio.getByRole('radiogroup', { name: 'Quick preview direction' }).getByRole('radio', { name: 'RTL', exact: true }).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      }
      // Pointer hover over the direction control can leave its own help tooltip open.
      // Use a neutral pointer location before testing keyboard dismissal of the specimen.
      await page.mouse.move(0, 0);
      const preview = studio.getByRole('region', { name: / preview$/ });
      await preview.focus();
      await expect(page.locator('[popover]:popover-open')).toHaveCount(0);
      const trigger = id === 'popover' ? preview.getByRole('button', { name: 'Open details', exact: true }) :
        id === 'tooltip' ? preview.getByRole('button', { name: 'About this setting', exact: true }) :
        preview.getByRole('link', { name: 'Profile', exact: true });
      await trigger.scrollIntoViewIfNeeded();
      if (id === 'popover') await trigger.click(); else await trigger.focus();
      const surface = preview.locator('[data-vf-' + id + '-content]');
      await expect(surface).toBeVisible();
      await expect.poll(() => surface.evaluate(node => node.matches(':popover-open'))).toBe(true);
      await expect.poll(() => surface.evaluate(node => {
        const r = node.getBoundingClientRect();
        return r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1;
      })).toBe(true);
      if (id === 'tooltip') await expect(surface).toHaveAttribute('role', 'tooltip');
      await expect(page.locator('[popover]:popover-open')).toHaveCount(1);
      if (viewport.width < 400) {
        const canvas = studio.locator('.vf-docs-measurement-canvas');
        await expect.poll(() => canvas.evaluate(node => {
          const color = getComputedStyle(node).backgroundColor;
          const probe = document.createElement('canvas').getContext('2d');
          probe.fillStyle = color; probe.fillRect(0, 0, 1, 1);
          const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
          return Math.max(r, g, b);
        })).toBeLessThan(100);
      }
      await page.screenshot({ path: testInfo.outputPath(id + '-open-' + viewport.width + '.png') });
      await page.keyboard.press('Escape');
      await expect(surface).toBeHidden();
      await studio.getByRole('tab', { name: 'Events', exact: true }).click();
      const events = studio.getByRole('table', { name: 'Preview events' });
      await expect(events).toContainText('"open":true');
      await expect(events).toContainText('"open":false');
      await expect(events).not.toContainText('Preview value changed');
      await studio.getByRole('tab', { name: 'API', exact: true }).click();
      await studio.getByText('Runnable examples', { exact: true }).click();
      const example = studio.getByRole('list', { name: 'Runnable examples' }).getByRole('link').first();
      await expect(example).toBeVisible();
      expect((await request.get(new URL(await example.getAttribute('href'), page.url()).pathname)).ok()).toBe(true);
      await studio.getByRole('tab', { name: 'Playground', exact: true }).click();
      await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      await page.screenshot({ path: testInfo.outputPath(id + '-workspace-' + viewport.width + '.png') });
    }
  });
}
