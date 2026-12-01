import { test, expect } from '@playwright/test';
const port = process.env.VF_COMPONENT_PORT || 'react';

test('Native adaptive workspace preserves destinations, draft, focus and reflow', async ({ page }, testInfo) => {
  test.skip(port !== 'web', 'Native Web application composition');
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/components/app-shell/adaptive-workspace-native.html');
  const shell = page.locator('[data-adaptive-shell]');
  const nav = shell.getByRole('navigation', { name: 'Workspace destinations', exact: true });
  const draft = shell.getByRole('textbox', { name: 'Draft note' });
  const more = shell.getByRole('button', { name: 'All destinations', exact: true });
  await expect(shell).toHaveAttribute('data-adaptive-mode', 'expanded');
  await expect(nav.getByRole('link')).toHaveCount(5);
  await draft.fill('Keep this draft');
  await draft.focus();
  await page.setViewportSize({ width: 760, height: 800 });
  await expect(shell).toHaveAttribute('data-adaptive-mode', 'compact');
  await expect(draft).toBeFocused();
  await expect(draft).toHaveValue('Keep this draft');
  await expect(nav).toHaveAttribute('data-vf-collapsed', 'true');
  const report = nav.getByRole('link', { name: 'Reports', exact: true });
  await report.focus();
  await expect(shell.locator('[data-adaptive-focus-label]')).toHaveText('Navigation: Reports');
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(shell).toHaveAttribute('data-adaptive-mode', 'mobile');
  await expect(more).toBeFocused();
  await expect(nav.getByRole('link')).toHaveCount(3);
  await expect(nav).toHaveAttribute('data-vf-layout', 'bottom');
  await more.click();
  const dialog = shell.getByRole('dialog', { name: 'All workspace destinations' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
  await more.click();
  await dialog.getByRole('link', { name: 'Reports' }).click();
  await expect(dialog).toBeHidden();
  await expect(shell.getByRole('heading', { name: 'Reports' })).toBeFocused();
  await expect(shell.locator('[data-adaptive-caption]')).toHaveText('Current: Reports');
  await more.click();
  await dialog.getByRole('link', { name: 'Reports' }).focus();
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(dialog).toBeHidden();
  await expect(report).toBeFocused();
  await expect(report).toHaveAttribute('aria-current', 'page');
  await nav.getByRole('link', { name: 'Overview' }).click();
  await expect(draft).toHaveValue('Keep this draft');
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; document.documentElement.style.fontSize = '200%'; });
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(shell).toHaveAttribute('data-adaptive-mode', 'mobile');
  expect(await shell.evaluate(node => node.scrollWidth <= node.clientWidth + 2)).toBe(true);
  const path = testInfo.outputPath('native-adaptive-workspace-rtl.png');
  await shell.screenshot({ path, animations: 'disabled' });
  await testInfo.attach('native-adaptive-workspace-rtl', { path, contentType: 'image/png' });
});

test('Native adaptive workspace retains all authored links without JavaScript', async ({ browser }) => {
  test.skip(port !== 'web', 'Native Web progressive enhancement');
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });
  try {
    const page = await context.newPage();
    await page.goto('/components/app-shell/adaptive-workspace-native.html');
    const shell = page.locator('[data-adaptive-shell]');
    await expect(shell.getByRole('navigation', { name: 'Workspace destinations' }).getByRole('link')).toHaveCount(5);
    await expect(shell.getByRole('heading', { name: 'Reports' })).toBeVisible();
    await expect(shell.getByRole('button', { name: 'All destinations' })).toBeHidden();
  } finally {
    await context.close();
  }
});
