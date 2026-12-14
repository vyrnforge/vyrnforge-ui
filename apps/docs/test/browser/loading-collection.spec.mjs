import { test, expect } from '@playwright/test';

test('Loading collection composition distinguishes initial load, retained refresh, failure and cancellation', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const port of ['react', 'native-web']) {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(port === 'react' ? '/next/react/examples/loading/collection/' : '/next/native-web/patterns/loading/');
    const demo = port === 'react' ? page.locator('#root') : page.locator('#vf-loading-collection');
    const status = demo.getByRole('status');
    const results = demo.getByRole('region', { name: 'Project results' });
    const start = demo.getByRole('button', { name: 'Start load' });
    await start.click();
    await expect(status).toHaveText('Loading projects…');
    await expect(results).toHaveAttribute('aria-busy', 'true');
    await expect(results.locator('[data-vf-skeleton]')).toHaveCount(3);
    await expect(results.locator('[data-vf-skeleton]').first()).toBeVisible();
    await expect(results.locator('[data-vf-skeleton]').first()).toHaveCSS('animation-name', 'none');
    await expect(start).toHaveAttribute('aria-busy', 'true');
    await expect(start).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(status).toHaveText('Loading projects…');
    await demo.screenshot({ path: testInfo.outputPath(port + '-collection-loading.png') });
    await demo.getByRole('button', { name: 'Complete request' }).click();
    await expect(status).toHaveText('Projects loaded.');
    await expect(results.getByRole('listitem')).toHaveCount(3);
    const refresh = demo.getByRole('button', { name: 'Refresh projects' });
    await refresh.click();
    await expect(status).toHaveText('Refreshing projects…');
    await expect(results.getByRole('listitem')).toHaveCount(3);
    await expect(results.locator('[data-vf-skeleton]:visible')).toHaveCount(0);
    await expect(demo.locator('[data-vf-loading-indicator]')).toBeVisible();
    await demo.getByRole('button', { name: 'Fail request' }).click();
    await expect(status).toHaveText('Refresh failed. Previous projects retained.');
    await expect(results.getByRole('listitem')).toHaveCount(3);
    await refresh.click();
    await demo.getByRole('button', { name: 'Cancel request' }).click();
    await expect(status).toHaveText('Refresh cancelled. Previous projects retained.');
    await expect(results).toHaveAttribute('aria-busy', 'false');
    await refresh.click();
    await demo.getByRole('button', { name: 'Complete request' }).click();
    await expect(results.getByText('Updated documentation')).toBeVisible();
    await expect(results).toHaveAttribute('aria-busy', 'false');
  }
});
