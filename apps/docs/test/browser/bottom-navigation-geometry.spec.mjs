import { test, expect } from '@playwright/test';

async function assertAlignedRows(nav) {
  const boxes = await nav.getByRole('link').evaluateAll(links => links.map(link => {
    const item = link.parentElement.getBoundingClientRect();
    const rect = link.getBoundingClientRect();
    const icon = link.querySelector('[data-vf-side-nav-leading]').getBoundingClientRect();
    const label = link.querySelector('[data-vf-side-nav-label]').getBoundingClientRect();
    return { row: item.y, y: rect.y, width: rect.width, height: rect.height, iconY: icon.y, iconWidth: icon.width, iconHeight: icon.height, labelHeight: label.height, margin: getComputedStyle(link.parentElement).marginBlockStart };
  }));
  expect(boxes.length).toBeGreaterThanOrEqual(3);
  for (const box of boxes) {
    expect(box.margin).toBe('0px');
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.iconWidth).toBeCloseTo(24, 0);
    expect(box.iconHeight).toBeCloseTo(24, 0);
    for (const other of boxes.filter(other => Math.abs(other.row - box.row) < 1)) {
      for (const key of ['y', 'width', 'height', 'iconY']) expect(Math.abs(box[key] - other[key])).toBeLessThanOrEqual(1);
    }
  }
  expect(await nav.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  return boxes;
}

test('Native documentation bottom-navigation preview is insulated from prose spacing', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/native-web/components/side-nav/');
  const nav = page.getByRole('navigation', { name: 'Mobile destinations' });
  await expect(nav).toBeVisible();
  await nav.evaluate(node => {
    node.style.setProperty('--vf-navigation-font-size', '1.25rem');
    node.style.setProperty('--vf-navigation-current-font-weight', '800');
    node.style.setProperty('--vf-navigation-icon-size', '1.5rem');
    node.querySelectorAll('[data-vf-side-nav-label]')[1].textContent = 'Project management';
  });
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const theme of [width === 1440 ? 'light' : 'dark']) {
      await page.locator('html').evaluate((root, value) => root.setAttribute('data-vf-theme', value), theme);
      for (const dir of [width === 1440 ? 'ltr' : 'rtl']) {
        await page.locator('html').evaluate((root, direction) => { root.dir = direction; }, dir);
        await nav.getByRole('link').evaluateAll(links => links.forEach((link, index) => {
          if (index === 1) link.setAttribute('aria-current', 'page');
          else link.removeAttribute('aria-current');
        }));
        await assertAlignedRows(nav);
      }
    }
  }
  const path = testInfo.outputPath('native-docs-bottom-wrapped.png');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await nav.screenshot({ path, animations: 'disabled' });
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await testInfo.attach('native-docs-bottom-wrapped', { path, contentType: 'image/png' });
});
