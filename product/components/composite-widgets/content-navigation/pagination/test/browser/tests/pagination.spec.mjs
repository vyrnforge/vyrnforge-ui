import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';

const port = process.env.VF_COMPONENT_PORT || 'react';

test('public Pagination exposes a named landmark and authored current page before activation', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(`/components/pagination/${port}.html`);
    const pagination = page.getByRole('navigation', { name: 'Pagination', exact: true });
    await expect(pagination.getByRole('link', { name: '2', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(pagination.getByRole('link', { name: 'Next', exact: true })).toHaveAttribute('href', '#page3');
  } finally {
    await context.close();
  }
});

test('native link activation preserves application-owned current page and unavailable boundary semantics', async ({
  page,
}) => {
  await page.goto(`/components/pagination/${port}.html`);
  if (port === 'elements') await page.waitForFunction(() => Boolean(customElements.get('vf-pagination')));
  const pagination = page.getByRole('navigation', { name: 'Pagination', exact: true });
  const current = pagination.getByRole('link', { name: '2', exact: true });
  const next = pagination.getByRole('link', { name: 'Next', exact: true });
  await current.focus();
  await current.press('Tab');
  await expect(next).toBeFocused();
  await next.press('Enter');
  await expect(page).toHaveURL(/#page3$/);
  await expect(current).toHaveAttribute('aria-current', 'page');

  const boundary = page.getByRole('navigation', { name: 'First page navigation' });
  await expect(boundary.getByRole('link', { name: 'No previous page' })).toHaveCount(0);
  await expect(boundary.getByText('No previous page')).not.toHaveAttribute('href');
  await next.focus();
  await next.press('Tab');
  await expect(boundary.getByRole('link', { name: '1', exact: true })).toBeFocused();
  await expectNoAxeViolations(page);
});

test('public Pagination styles retain focus, current state and reflow in a narrow container', async ({ page }) => {
  await page.goto(`/components/pagination/${port}.html`);
  const pagination = page.getByRole('navigation', { name: 'Pagination', exact: true });
  const current = pagination.getByRole('link', { name: '2', exact: true });
  const previous = pagination.getByRole('link', { name: 'Previous', exact: true });
  const next = pagination.getByRole('link', { name: 'Next', exact: true });
  const background = await current.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(background).not.toBe('rgba(0, 0, 0, 0)');
  await expect(next).not.toHaveCSS('background-color', background);
  await previous.focus();
  await page.keyboard.press('Tab');
  await expect(current).toBeFocused();
  await expect(current).toHaveCSS('outline-style', 'solid');
  await expect(current).toHaveCSS('outline-width', '2px');
  await expect(current).toHaveCSS('outline-offset', '1px');
  await pagination.evaluate((element) => (element.style.inlineSize = '120px'));
  await expect(pagination).toHaveCSS('flex-wrap', 'wrap');
  expect(await pagination.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  await page.emulateMedia({ forcedColors: 'active' });
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  await expect(current).toBeFocused();
  await expect(current).toHaveCSS('outline-style', 'solid');
  await expect(current).toHaveCSS('outline-width', '2px');
  const forcedBackground = await current.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(forcedBackground).not.toBe('rgba(0, 0, 0, 0)');
  await expect(next).not.toHaveCSS('background-color', forcedBackground);
  await expect(current).toHaveCSS('outline-color', forcedBackground);
  await expectNoAxeViolations(page);
});

test('Pagination respects authored current tokens and shared theme overrides', async ({ page }, testInfo) => {
  await page.goto(`/components/pagination/${port}.html`);
  if (port === 'angular') await expect(page.locator('html')).toHaveAttribute('data-vf-angular-hydrated', 'true');
  const location = page.getByRole('navigation', { name: 'Authored current' }).getByRole('link', { name: 'Location' });
  await expect(location).toHaveAttribute('aria-current', 'location');
  await expect(location).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const pagination = page.getByRole('navigation', { name: 'Pagination', exact: true });
  await pagination.evaluate((node) => {
    node.style.setProperty('--vf-navigation-item-height', '52px');
    node.style.setProperty('--vf-navigation-item-radius', '12px');
    node.style.setProperty('--vf-navigation-current-background', 'rgb(23, 63, 143)');
    node.style.setProperty('--vf-navigation-current-foreground', 'white');
  });
  const current = pagination.getByRole('link', { name: '2', exact: true });
  await expect(current).toHaveCSS('min-height', '52px');
  await expect(current).toHaveCSS('border-radius', '12px');
  await expect(current).toHaveCSS('background-color', 'rgb(23, 63, 143)');
  if (port === 'web') {
    for (const mode of ['light', 'dark']) {
      await page.evaluate((theme) => document.documentElement.setAttribute('data-vf-theme', theme), mode);
      const path = testInfo.outputPath('pagination-' + mode + '.png');
      await pagination.screenshot({ path, animations: 'disabled' });
      await testInfo.attach('pagination-' + mode, { path, contentType: 'image/png' });
    }
  }
});
