import { test, expect } from '@playwright/test';

test('public Listbox CSS resolves canonical compact spacing, radius, and focus ring', async ({ page }) => {
  await page.goto('/components/listbox/web.html');
  const listbox = page.locator('#web-list');
  const option = page.locator('#web-one');
  const focusRingByTheme = {
    light: 'rgb(20, 35, 55)',
    dark: 'rgb(237, 243, 252)',
  };

  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((element, value) => element.setAttribute('data-vf-theme', value), theme);
    await expect(listbox).toHaveCSS('gap', '4px');
    await expect(listbox).toHaveCSS('padding-top', '4px');
    await expect(listbox).toHaveCSS('padding-left', '4px');
    await expect(listbox).toHaveCSS('border-radius', '8px');
    await expect(option).toHaveCSS('padding-top', '8px');
    await expect(option).toHaveCSS('padding-bottom', '8px');
    await expect(option).toHaveCSS('border-radius', '8px');
    await expect(option).toHaveCSS('box-shadow', /inset/);

    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(option).toBeFocused();
    await expect(option).toHaveCSS('outline-width', '2px');
    await expect(option).toHaveCSS('outline-color', focusRingByTheme[theme]);
  }
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(option).toHaveCSS('box-shadow', 'none');
  await expect(option).toHaveAttribute('aria-selected', 'true');
});
