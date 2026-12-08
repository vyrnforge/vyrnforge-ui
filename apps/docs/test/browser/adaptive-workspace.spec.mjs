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
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await shell.screenshot({ path, animations: 'disabled' });
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await testInfo.attach('native-docs-adaptive-shell', { path, contentType: 'image/png' });
});
