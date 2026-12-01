import { test, expect } from '@playwright/test';

test('Native AppShell guide runs the adaptive workspace and exposes every destination', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/next/native-web/components/app-shell/');
  const shell = page.locator('[data-adaptive-shell]');
  await expect(shell).toHaveAttribute('data-adaptive-mode', 'mobile');
  await expect(shell.getByRole('navigation', { name: 'Workspace destinations', exact: true }).getByRole('link')).toHaveCount(3);
  await shell.getByRole('button', { name: 'All destinations' }).click();
  const dialog = shell.getByRole('dialog', { name: 'All workspace destinations' });
  await expect(dialog.getByRole('link')).toHaveCount(5);
  await dialog.getByRole('link', { name: 'Reports' }).click();
  await expect(shell.getByRole('heading', { name: 'Reports' })).toBeFocused();
  const path = testInfo.outputPath('native-docs-adaptive-shell.png');
  await shell.screenshot({ path, animations: 'disabled' });
  await testInfo.attach('native-docs-adaptive-shell', { path, contentType: 'image/png' });
});

test('React adaptive workspace example transitions between rail and bottom navigation', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 800 });
  const response = await page.goto('/next/react/components/app-shell/');
  expect(response?.ok()).toBe(true);
  const launch = page.getByRole('link', { name: 'Open full adaptive workspace', exact: true });
  await expect(launch).toBeVisible();
  await expect(launch).toHaveAttribute('href', /examples\/app-shell\/adaptive-workspace\/$/);
  const preview = page.frameLocator('iframe[title="React Adaptive workspace App-shell example"]');
  const previewShell = preview.locator('[data-adaptive-shell]');
  await expect(previewShell).toBeVisible();
  // Navigate the actual embedded guide too; not just a standalone fixture.
  const previewNav = previewShell.getByRole('navigation', { name: 'Workspace destinations', exact: true });
  await previewNav.getByRole('link', { name: 'Projects', exact: true }).click();
  await expect(previewShell.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
  await launch.click();
  await expect(page).toHaveURL(/\/examples\/app-shell\/adaptive-workspace\/$/);
  const shell = page.locator('[data-adaptive-shell]');
  await expect(shell).toHaveAttribute('data-adaptive-mode', 'expanded');
  expect(errors).toEqual([]);
  const path = testInfo.outputPath('react-adaptive-shell-expanded.png');
  await shell.screenshot({ path, animations: 'disabled' });
  await testInfo.attach('react-adaptive-shell-expanded', { path, contentType: 'image/png' });
  await page.setViewportSize({ width: 760, height: 800 });
  await expect(shell).toHaveAttribute('data-adaptive-mode', 'compact');
  const compact = testInfo.outputPath('react-adaptive-shell-compact.png');
  await shell.screenshot({ path: compact, animations: 'disabled' });
  await testInfo.attach('react-adaptive-shell-compact', { path: compact, contentType: 'image/png' });
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(shell).toHaveAttribute('data-adaptive-mode', 'mobile');
  await expect(shell.getByRole('navigation', { name: 'Workspace destinations', exact: true }).getByRole('link')).toHaveCount(3);
  await shell.getByRole('button', { name: 'All destinations' }).click();
  await shell.getByRole('dialog', { name: 'All workspace destinations' }).getByRole('link', { name: 'Settings' }).click();
  await expect(shell.getByRole('heading', { name: 'Settings' })).toBeFocused();
  const mobile = testInfo.outputPath('react-adaptive-shell-mobile.png');
  await shell.screenshot({ path: mobile, animations: 'disabled' });
  await testInfo.attach('react-adaptive-shell-mobile', { path: mobile, contentType: 'image/png' });
  expect(errors).toEqual([]);
});
