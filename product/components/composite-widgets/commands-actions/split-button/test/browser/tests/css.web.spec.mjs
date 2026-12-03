import { test, expect } from '@playwright/test';

const expectedThemeColors = {
  light: {
    background: 'rgb(36, 94, 219)',
    foreground: 'rgb(255, 255, 255)',
    border: 'rgb(212, 212, 216)',
  },
  dark: {
    background: 'rgb(141, 180, 255)',
    foreground: 'rgb(11, 31, 77)',
    border: 'rgb(63, 63, 70)',
  },
};

test('public SplitButton CSS resolves canonical accent, border, and control radius in light and dark themes', async ({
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
    await expect(action).toHaveCSS('border-top-left-radius', '6px');
    await expect(action).toHaveCSS('border-top-right-radius', '0px');
    await expect(trigger).toHaveCSS('border-top-left-radius', '0px');
    await expect(trigger).toHaveCSS('border-top-right-radius', '6px');
  }
});

test('SplitButton joined corners follow the document direction', async ({ page }) => {
  await page.goto('/components/split-button/web.html');
  await page.locator('html').evaluate((element) => element.setAttribute('dir', 'rtl'));
  const action = page.locator('#action');
  const trigger = page.locator('#trigger');
  await expect(action).toHaveCSS('border-top-left-radius', '0px');
  await expect(action).toHaveCSS('border-top-right-radius', '6px');
  await expect(trigger).toHaveCSS('border-top-left-radius', '6px');
  await expect(trigger).toHaveCSS('border-top-right-radius', '0px');
});
