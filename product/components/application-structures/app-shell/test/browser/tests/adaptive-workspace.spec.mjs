import { test, expect } from '@playwright/test';
const port = process.env.VF_COMPONENT_PORT || 'react';

test('Adaptive workspace preserves destinations, draft, focus and reflow', async ({ page }, testInfo) => {
  test.skip(!['web', 'react'].includes(port), 'Native Web and React application compositions');
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  // Constrain the body independently of the standalone workspace's full-height presentation.
  // Stay above the short-viewport reflow threshold so bounded scrolling is the contract under test.
  await page.setViewportSize({ width: 1200, height: 500 });
  await page.goto('/components/app-shell/adaptive-workspace-' + (port === 'web' ? 'native' : 'react') + '.html');
  await expect.poll(() => errors).toEqual([]);
  const shell = page.locator('[data-adaptive-shell]');
  const nav = shell.getByRole('navigation', { name: 'Workspace destinations', exact: true });
  const draft = shell.getByRole('textbox', { name: 'Draft note' });
  const more = shell.getByRole('button', { name: 'All destinations', exact: true });
  await expect(shell).toHaveAttribute('data-adaptive-mode', 'expanded');
  expect(errors).toEqual([]);
  await expect(nav.getByRole('link')).toHaveCount(5);
  const body = shell.locator('[data-adaptive-body]');
  const header = shell.locator('[data-adaptive-header]');
  const footer = shell.locator('[data-adaptive-footer]');
  const headerTop = (await header.boundingBox()).y;
  const footerTop = (await footer.boundingBox()).y;
  await expect.poll(() => body.evaluate(node => node.scrollHeight > node.clientHeight)).toBe(true);
  await body.evaluate(node => { node.scrollTop = node.scrollHeight; });
  await expect.poll(() => body.evaluate(node => node.scrollTop)).toBeGreaterThan(0);
  expect((await header.boundingBox()).y).toBeCloseTo(headerTop, 0);
  expect((await footer.boundingBox()).y).toBeCloseTo(footerTop, 0);
  await body.evaluate(node => { node.scrollTop = 0; });
  await expect.poll(() => body.evaluate(node => node.scrollTop)).toBe(0);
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
  await draft.focus();
  await page.setViewportSize({ width: 1200, height: 320 });
  await expect(shell).toHaveAttribute('data-adaptive-reflow', 'short');
  await expect(body).toHaveCSS('overflow-y', 'visible');
  await expect(draft).toBeFocused();
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(shell).not.toHaveAttribute('data-adaptive-reflow', /.+/);
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; document.documentElement.style.fontSize = '200%'; });
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(shell).toHaveAttribute('data-adaptive-mode', 'mobile');
  await expect(shell).toHaveAttribute('data-adaptive-reflow', 'narrow');
  await expect(body).toHaveCSS('overflow-y', 'visible');
  await expect(draft).toHaveValue('Keep this draft');
  await draft.scrollIntoViewIfNeeded();
  await expect(draft).toBeInViewport();
  await expect(nav.getByRole('link')).toHaveCount(3);
  await expect(nav.getByRole('link', { name: 'Overview', exact: true })).toHaveCSS('flex-direction', 'row');
  expect(await shell.evaluate(node => node.scrollWidth <= node.clientWidth + 2)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2)).toBe(true);
  expect(errors).toEqual([]);
  const path = testInfo.outputPath(port + '-adaptive-workspace-rtl.png');
  await shell.screenshot({ path, animations: 'disabled' });
  await testInfo.attach(port + '-adaptive-workspace-rtl', { path, contentType: 'image/png' });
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

for (const theme of ['light', 'dark']) {
  test('Adaptive workspace uses shared typography, spacing and close action in ' + theme, async ({ page }, testInfo) => {
    test.skip(!['web', 'react'].includes(port), 'Native Web and React application compositions');
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme });
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto('/components/app-shell/adaptive-workspace-' + (port === 'web' ? 'native' : 'react') + '.html');
    await page.locator('html').evaluate((node, value) => {
      node.dataset.vfTheme = value;
    }, theme);
    const shell = page.locator('[data-adaptive-shell]');
    const heading = shell.getByRole('heading', { name: 'Overview', exact: true });
    const activity = shell.getByRole('heading', { name: 'Workspace activity' });
    const panel = shell.locator('[data-adaptive-panel="home"]');
    const draft = shell.getByRole('textbox', { name: 'Draft note' });
    await draft.fill('Review project priorities');
    await expect(heading).toHaveAttribute('data-vf-text-variant', 'heading-sm');
    await expect(activity).toHaveAttribute('data-vf-text-variant', 'title-md');
    const headingSize = await heading.evaluate(node => Number.parseFloat(getComputedStyle(node).fontSize));
    const activitySize = await activity.evaluate(node => Number.parseFloat(getComputedStyle(node).fontSize));
    expect(headingSize).toBeGreaterThan(activitySize);
    await expect(panel).toHaveCSS('display', 'grid');
    await expect(panel).toHaveCSS('row-gap', '16px');
    await expect(heading).toHaveCSS('margin-block-end', '0px');
    await expect(activity).toHaveCSS('margin-block-start', '0px');
    for (const [width, mode] of [[1200, 'expanded'], [760, 'compact'], [390, 'mobile']]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(shell).toHaveAttribute('data-adaptive-mode', mode);
      await expect(draft).toHaveValue('Review project priorities');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2)).toBe(true);
      await page.locator('body').evaluate(node => node.ownerDocument.activeElement?.blur());
      await page.screenshot({ path: testInfo.outputPath('workspace-' + port + '-' + theme + '-' + mode + '.png'), animations: 'disabled' });
    }
    const more = shell.getByRole('button', { name: 'All destinations', exact: true });
    const paint = await more.evaluate(node => {
      const style = getComputedStyle(node);
      return { font: style.fontFamily, height: style.minHeight, border: style.borderTopWidth, radius: style.borderTopLeftRadius };
    });
    await more.click();
    const dialog = shell.getByRole('dialog', { name: 'All workspace destinations' });
    const close = dialog.getByRole('button', { name: 'Close navigation' });
    await expect(dialog).toBeVisible();
    await expect(close).toHaveAttribute('data-vf-button', '');
    await expect(close).toHaveAttribute('data-vf-variant', 'secondary');
    await expect(close).toHaveCSS('font-family', paint.font);
    await expect(close).toHaveCSS('min-height', paint.height);
    await expect(close).toHaveCSS('border-top-width', paint.border);
    await expect(close).toHaveCSS('border-top-left-radius', paint.radius);
    await page.screenshot({ path: testInfo.outputPath('workspace-' + port + '-' + theme + '-drawer.png'), animations: 'disabled' });
    await close.click();
    await expect(dialog).toBeHidden();
    await expect(more).toBeFocused();
  });
}
