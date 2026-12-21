import { test, expect } from '@playwright/test';

const expectedThemeColors = {
  light: {
    background: 'rgb(23, 94, 149)',
    foreground: 'rgb(255, 255, 255)',
    border: 'rgb(196, 208, 223)',
  },
  dark: {
    background: 'rgb(130, 200, 250)',
    foreground: 'rgb(16, 43, 66)',
    border: 'rgb(52, 69, 91)',
  },
};

test('public SplitButton CSS resolves canonical accent, border, control radius and logical joined corners', async ({
  page,
}) => {
  await page.goto('/components/split-button/web.html');
  const action = page.locator('#action');
  const trigger = page.locator('#trigger');

  for (const [theme, expected] of Object.entries(expectedThemeColors)) {
    await page.locator('html').evaluate((element, value) => element.setAttribute('data-vf-theme', value), theme);
    for (const control of [action, trigger]) {
      await expect(control).toHaveCSS('background-color', expected.background);
      await expect(control).toHaveCSS('color', expected.foreground);
      await expect(control).toHaveCSS('border-top-color', expected.border);
    }
    await expect(action).toHaveCSS('border-top-left-radius', '8px');
    await expect(action).toHaveCSS('border-top-right-radius', '0px');
    await expect(trigger).toHaveCSS('border-top-left-radius', '0px');
    await expect(trigger).toHaveCSS('border-top-right-radius', '8px');
  }

  // Preserve the independent light-theme RTL corner check without reloading
  // the same authored controls after the light/dark matrix.
  await page.locator('html').evaluate((element) => {
    element.setAttribute('data-vf-theme', 'light');
    element.setAttribute('dir', 'rtl');
  });
  await expect(action).toHaveCSS('border-top-left-radius', '0px');
  await expect(action).toHaveCSS('border-top-right-radius', '8px');
  await expect(trigger).toHaveCSS('border-top-left-radius', '8px');
  await expect(trigger).toHaveCSS('border-top-right-radius', '0px');
  await trigger.focus();
  await expect(trigger).toHaveCSS('outline-width', '2px');
  await expect(trigger).toHaveCSS('outline-style', 'solid');
  await action.evaluate((element) => element.setAttribute('disabled', ''));
  await expect(action).toHaveCSS('cursor', 'not-allowed');
  await expect(trigger).toBeEnabled();
});
