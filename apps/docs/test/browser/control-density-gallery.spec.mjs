import { test, expect } from '@playwright/test';

test('public mixed-control density gallery preserves independent environment axes and usable compositions', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/next/react/examples/button/density/');
  const gallery = page.getByRole('region', { name: 'Control rhythm' });
  await expect(gallery.getByRole('heading', { name: 'Control rhythm' })).toBeVisible();
  const auto = gallery.locator('[data-density-size="auto"]');
  const medium = gallery.locator('[data-density-size="md"]');
  await expect(auto.getByRole('button', { name: 'Apply' })).toHaveCSS('min-height', '40px');
  await gallery.screenshot({ path: testInfo.outputPath('mixed-controls-comfortable-light.png'), animations: 'disabled' });

  await gallery.getByLabel('Density', { exact: true }).selectOption('compact');
  await gallery.getByLabel('Appearance', { exact: true }).selectOption('dark');
  await gallery.getByLabel('Direction', { exact: true }).selectOption('rtl');
  await expect(gallery).toHaveAttribute('data-vf-theme', 'dark');
  await expect(gallery).toHaveAttribute('dir', 'rtl');
  await expect(auto.getByRole('button', { name: 'Apply' })).toHaveCSS('min-height', '32px');
  await expect(medium.getByRole('button', { name: 'Apply' })).toHaveCSS('min-height', '40px');
  await expect(gallery.locator('.vf-density-gallery__nested').getByRole('button')).toHaveCSS('min-height', '40px');
  await gallery.screenshot({ path: testInfo.outputPath('mixed-controls-compact-dark-rtl.png'), animations: 'disabled' });

  const query = gallery.getByRole('searchbox', { name: 'Search projects' });
  await query.fill('atlas');
  await gallery.getByRole('button', { name: 'Clear project search' }).click();
  await expect(query).toHaveValue('');
  await expect(query).toBeFocused();
  await gallery.getByRole('button', { name: 'Refresh' }).click();
  await expect(gallery.getByRole('status')).toHaveText('Refresh command activated.');

  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.locator('html').evaluate((node) => { node.style.fontSize = '200%'; });
  await query.fill('forge');
  await query.focus();
  await expect(query).toBeFocused();
  await expect.poll(() => gallery.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  const commands = gallery.getByRole('region', { name: '02 / Search and commands' });
  await commands.screenshot({ path: testInfo.outputPath('mixed-controls-narrow-forced-colors.png'), animations: 'disabled' });
  await page.keyboard.press('Tab');
  await expect(gallery.getByRole('button', { name: 'Clear project search' })).toBeFocused();
  expect(errors).toEqual([]);
});
