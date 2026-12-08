import { test, expect } from '@playwright/test';

test('Native guide executes the measured overflow composition in the documentation preview', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto('/next/native-web/components/side-nav/');
  const nav = page.getByRole('navigation', { name: 'Adaptive website destinations' });
  await expect(nav).toHaveAttribute('data-overflow-ready', '');
  await page.setViewportSize({ width: 320, height: 800 });
  const more = nav.getByRole('button', { name: 'More' });
  await expect(more).toBeVisible();
  await more.click();
  await expect(nav.getByRole('link', { name: 'Account', exact: true })).toBeVisible();
  await expect(nav.getByRole('link')).toHaveCount(6);
  expect(await nav.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  const path = testInfo.outputPath('native-docs-measured-overflow.png');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await nav.screenshot({ path, animations: 'disabled' });
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await testInfo.attach('native-docs-measured-overflow', { path, contentType: 'image/png' });
});
