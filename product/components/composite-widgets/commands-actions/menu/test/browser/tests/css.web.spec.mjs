import { test, expect } from '@playwright/test';
import { registerAnchorPlacementEvidence } from '../../../../../../../_test-support/browser-css/anchor-placement-evidence.mjs';

registerAnchorPlacementEvidence({
  owner: 'menu',
  attribute: 'data-vf-menu-content',
  defaultLtr: 'bottom span-right',
  defaultRtl: 'bottom span-right',
});

test('public Menu CSS preserves surface, token rhythm, elevation and forced-colors boundaries', async ({ page }) => {
  await page.goto('/components/menu/web.html');
  await page.locator('#web-trigger').press('Enter');
  const menu = page.locator('#web-menu');
  const item = page.locator('#web-edit');
  await menu.evaluate((element) => {
    const separator = document.createElement('div');
    separator.id = 'web-separator';
    separator.setAttribute('role', 'separator');
    separator.setAttribute('data-vf-menu-separator', '');
    element.append(separator);
  });
  const separator = page.locator('#web-separator');
  const colorsByTheme = {
    light: { surface: 'rgb(255, 255, 255)', border: 'rgb(212, 212, 216)' },
    dark: { surface: 'rgb(24, 24, 27)', border: 'rgb(63, 63, 70)' },
  };

  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((element, value) => element.setAttribute('data-vf-theme', value), theme);
    await expect(menu).toHaveCSS('background-color', colorsByTheme[theme].surface);
    await expect(menu).toHaveCSS('border-top-color', colorsByTheme[theme].border);
    await expect(separator).toHaveCSS('background-color', colorsByTheme[theme].border);
    await expect(menu).toHaveCSS('border-radius', '8px');
    await expect(item).toHaveCSS('border-radius', '6px');
  }

  await expect(menu).toHaveCSS('padding-top', '8px');
  await expect(menu).toHaveCSS('padding-left', '8px');
  await expect(item).toHaveCSS('gap', '8px');
  expect((await item.boundingBox()).height).toBeGreaterThanOrEqual(40);
  await expect(item).toHaveCSS('font-size', '15px');
  await expect(item).toHaveCSS('padding-top', '8px');
  await expect(item).toHaveCSS('padding-left', '16px');
  await expect(menu).not.toHaveCSS('box-shadow', 'none');
  await expect(menu).toHaveCSS('z-index', 'auto');

  await menu.evaluate((element) => {
    element.style.setProperty('--vf-space-sm', '10px');
    element.style.setProperty('--vf-space-md', '20px');
    element.style.setProperty('--vf-shadow-md', '0 0 0 7px rgb(1 2 3)');
  });
  await expect(menu).toHaveCSS('padding-left', '10px');
  await expect(item).toHaveCSS('gap', '10px');
  await expect(item).toHaveCSS('padding-left', '20px');
  await expect(menu).toHaveCSS('box-shadow', 'rgb(1, 2, 3) 0px 0px 0px 7px');

  await page.emulateMedia({ forcedColors: 'active' });
  await expect(item).toHaveCSS('padding-left', '20px');
  await expect(menu).toHaveCSS('box-shadow', 'none');
  await expect(menu).toHaveCSS('border-top-width', '1px');
  await expect(separator).toHaveCSS('height', '1px');
  await item.focus();
  await expect(item).toBeFocused();
  await expect(item).toHaveCSS('outline-style', 'solid');
  await expect(item).toHaveCSS('outline-width', '2px');
});


test('Menu preserves its default fallback and direction-aware submenu placement', async ({ page }) => {
  await page.goto('/components/menu/web.html');
  const actual = await page.evaluate(() => {
    const surface = document.createElement('div');
    surface.setAttribute('data-vf-menu-content', '');
    surface.setAttribute('popover', 'manual');
    document.body.append(surface);
    const read = () => getComputedStyle(surface).getPropertyValue('position-area').trim().split(/\s+/).sort().join(' ');
    surface.setAttribute('data-vf-placement', 'unrecognized');
    const fallback = read();
    surface.setAttribute('data-vf-placement', 'bottom-start');
    surface.setAttribute('data-vf-menu-submenu', '');
    surface.dir = 'ltr';
    const submenuLtr = read();
    surface.dir = 'rtl';
    const submenuRtl = read();
    surface.removeAttribute('data-vf-menu-submenu');
    const normalRtl = read();
    surface.remove();
    return { fallback, submenuLtr, submenuRtl, normalRtl };
  });
  expect(actual).toEqual({
    fallback: 'bottom span-right',
    submenuLtr: 'right span-bottom',
    submenuRtl: 'left span-bottom',
    normalRtl: 'bottom span-left',
  });
});
