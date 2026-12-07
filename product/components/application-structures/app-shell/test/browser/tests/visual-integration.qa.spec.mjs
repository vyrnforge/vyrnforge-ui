import { test, expect } from '@playwright/test';

const port = process.env.VF_COMPONENT_PORT || 'react';

for (const theme of ['light', 'dark']) {
  test('Integrated workspace presentation in ' + theme, async ({ page }, testInfo) => {
    test.skip(!['web', 'react'].includes(port), 'Native Web and React workspace compositions');
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme });
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto('/components/app-shell/adaptive-workspace-' + (port === 'web' ? 'native' : 'react') + '.html');
    await page.locator('html').evaluate((node, value) => { node.dataset.vfTheme = value; }, theme);
    const shell = page.locator('[data-adaptive-shell]');
    const draft = shell.getByRole('textbox', { name: 'Draft note' });
    await draft.fill('Review project priorities');
    for (const [width, mode] of [[1200, 'expanded'], [760, 'compact'], [390, 'mobile']]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(shell).toHaveAttribute('data-adaptive-mode', mode);
      await expect(draft).toHaveValue('Review project priorities');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2)).toBe(true);
      await page.locator('body').evaluate(node => node.ownerDocument.activeElement?.blur());
      await page.screenshot({ path: testInfo.outputPath('workspace-' + port + '-' + theme + '-' + mode + '.png'), animations: 'disabled' });
    }
    const more = shell.getByRole('button', { name: 'All destinations', exact: true });
    await more.click();
    const dialog = shell.getByRole('dialog', { name: 'All workspace destinations' });
    await expect(dialog).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('workspace-' + port + '-' + theme + '-drawer.png'), animations: 'disabled' });
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(more).toBeFocused();
  });
}
