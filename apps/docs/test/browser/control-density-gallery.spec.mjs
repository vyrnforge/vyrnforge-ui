import { test, expect } from '@playwright/test';

test('public mixed-control density gallery preserves independent environment axes and usable compositions', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/next/react/examples/button/density/');
  const gallery = page.getByRole('region', { name: 'Control rhythm' });
  await expect(gallery.getByRole('heading', { name: 'Control rhythm' })).toBeVisible();
  // This is composition evidence for the public example, not a second per-port
  // component contract matrix. Measure the actual controls in the same row.
  const assertSizeRows = async (inheritedHeight) => {
    for (const [size, height] of [['auto', inheritedHeight], ['sm', 32], ['md', 40], ['lg', 48]]) {
      const row = gallery.locator(`[data-density-size="${size}"]`);
      const controls = [
        row.getByRole('button', { name: 'Apply' }),
        row.getByRole('button', { name: 'Pin' }),
        row.getByRole('textbox', { name: `Search ${size}` }),
        row.getByRole('combobox', { name: `Status ${size}` }),
      ];
      for (const control of controls) {
        await expect(control).toHaveCSS('min-height', `${height}px`);
        expect((await control.boundingBox()).height).toBeGreaterThanOrEqual(height - 1);
      }
      // Measure the switch's interactive target, not its intentionally smaller track.
      const switchTarget = row.locator('input[data-vf-switch]');
      await expect(switchTarget).toBeVisible();
      expect((await switchTarget.boundingBox()).height).toBeGreaterThanOrEqual(height - 1);
      const bounds = await Promise.all(controls.map((control) => control.boundingBox()));
      for (const box of bounds.slice(1)) {
        // A wrapped control occupies a different grid row; compare aligned peers only.
        if (Math.abs(box.y - bounds[0].y) < height / 2) {
          expect(box.y + box.height / 2).toBeCloseTo(bounds[0].y + bounds[0].height / 2, 0);
        }
      }
    }
  };
  await assertSizeRows(40);
  const query = gallery.getByRole('searchbox', { name: 'Search projects' });
  const clear = gallery.getByRole('button', { name: 'Clear project search' });
  const assertQueryFits = async () => {
    expect(await query.evaluate((input) => {
      const style = getComputedStyle(input);
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = style.font;
      const available = input.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd);
      return available >= ctx.measureText(input.value).width;
    })).toBe(true);
  };
  await assertQueryFits();
  const queryBounds = await query.boundingBox();
  const clearBounds = await clear.boundingBox();
  const searchBounds = await gallery.getByRole('button', { name: 'Search', exact: true }).boundingBox();
  expect(queryBounds.height).toBeCloseTo(40, 0);
  expect(clearBounds.height).toBeCloseTo(40, 0);
  expect(searchBounds.y + searchBounds.height / 2).toBeCloseTo(queryBounds.y + queryBounds.height / 2, 0);
  await gallery.screenshot({ path: testInfo.outputPath('mixed-controls-comfortable-light.png'), animations: 'disabled' });

  await gallery.getByRole('combobox', { name: 'Density', exact: true }).selectOption('compact');
  await assertSizeRows(32);
  await gallery.getByRole('combobox', { name: 'Appearance', exact: true }).selectOption('dark');
  await gallery.getByRole('combobox', { name: 'Direction', exact: true }).selectOption('rtl');
  await expect(gallery).toHaveAttribute('data-vf-theme', 'dark');
  await expect(gallery).toHaveAttribute('dir', 'rtl');
  await assertSizeRows(32);
  await expect(gallery.locator('.vf-density-gallery__nested').getByRole('button')).toHaveCSS('min-height', '40px');
  await gallery.screenshot({ path: testInfo.outputPath('mixed-controls-compact-dark-rtl.png'), animations: 'disabled' });

  await query.fill('atlas');
  await gallery.getByRole('button', { name: 'Clear project search' }).click();
  await expect(query).toHaveValue('');
  await expect(query).toBeFocused();
  await gallery.getByRole('button', { name: 'Refresh' }).click();
  await expect(gallery.locator('[data-gallery-notice]')).toHaveText('Refresh command activated.');

  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.locator('html').evaluate((node) => { node.style.fontSize = '200%'; });
  await query.fill('forge');
  await query.focus();
  await expect(query).toBeFocused();
  await expect.poll(() => gallery.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  await assertQueryFits();
  const commands = gallery.getByRole('region', { name: '02 / Search and commands' });
  await commands.screenshot({ path: testInfo.outputPath('mixed-controls-narrow-forced-colors.png'), animations: 'disabled' });
  await page.keyboard.press('Tab');
  await expect(gallery.getByRole('button', { name: 'Clear project search' })).toBeFocused();
  expect(errors).toEqual([]);
});
