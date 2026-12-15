import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../tooling/testing/accessibility.mjs';

// Native documentation is an HTML-first consumer, not a second Web conformance suite.
test('Native documentation renders its public shell and follows real guide and API links', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/next/native-web/');
  await expect(page.getByRole('heading', { level: 1, name: 'VyrnForge Native Web' })).toBeVisible();
  await expect(page.locator('[data-vf-app-shell]')).toHaveCount(1);
  await expect(page.locator('[data-vf-side-nav]')).toHaveCount(1);
  await page.getByRole('link', { name: 'Browse components', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Components' })).toBeVisible();
  await page.locator('.vf-docs-card-list a').filter({ hasText: 'Button' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Button' })).toBeVisible();
  await expect(page.locator('#vf-docs-navigation a[aria-current="page"]')).toHaveText('Button');
  const styles = await page.locator('link[rel="stylesheet"]').evaluateAll(links => links.map(link => link.getAttribute('href')));
  expect(styles.length).toBeGreaterThan(0);
  for (const href of styles) {
    expect(href).toBeTruthy();
    expect(href.startsWith('/')).toBe(false);
    expect((await page.request.get(new URL(href, page.url()).href)).ok(), href).toBe(true);
  }
  await page.goto('/next/native-web/api/components/button/');
  await expect(page.getByRole('heading', { level: 1, name: 'Button API' })).toBeVisible();
  await expect(page.getByText('@vyrnforge/web/styles/button.css', { exact: true })).toBeVisible();
  await expectNoAxeViolations(page);
  expect(errors).toEqual([]);
});

test('Native search displays results, clears and restores focus, and handles no matches', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/next/native-web/components/button/');
  await page.evaluate(() => { document.documentElement.style.fontSize = '400%'; });
  const search = page.getByRole('search', { name: 'Documentation search' });
  const input = search.getByRole('searchbox', { name: 'Search documentation' });
  const clear = search.getByRole('button', { name: 'Clear search' });
  const panel = search.locator('[data-vf-docs-search-results]');
  await input.fill('input');
  await expect(panel.getByRole('link', { name: /Input/ }).first()).toBeVisible();
  await expect(search.getByRole('status')).toContainText(/documentation results?\./);
  await clear.press('Enter');
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  await expect(panel).toBeHidden();
  await input.fill('unlikely-no-matching-documents-1234');
  await expect(panel).toContainText('No matching documentation.');
  await input.press('Escape');
  await expect(panel).toBeHidden();
  await expect(input).toBeFocused();
  const overflow=await page.locator('html').evaluate(el=>({delta:el.scrollWidth-el.clientWidth,outer:[...el.querySelectorAll('[data-vf-docs-component-insights], .vf-docs-insight-section, .vf-docs-insight-bar, .vf-docs-reference-table-scroll')].filter(item=>item.getBoundingClientRect().right>el.clientWidth+1).map(item=>item.className)}));
  expect(overflow.delta,JSON.stringify(overflow)).toBeLessThanOrEqual(1);
});

test('Native responsive shell preserves reachable navigation and focus at enlarged text', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/next/native-web/components/button/');
  const current = page.locator('#vf-docs-navigation a[aria-current="page"]');
  const menu = page.getByRole('button', { name: 'Menu' });
  await current.focus();
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(menu).toBeFocused();
  await menu.press('Enter');
  await expect(current).toBeVisible();
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await expect(page.getByRole('heading', { level: 1, name: 'Button' })).toBeVisible();
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await expectNoAxeViolations(page);
  await current.focus();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(current).toBeFocused();
});

test('Native Web docs theme preference remains application-owned and supports system mode', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/next/native-web/');

  const theme = page.getByRole('combobox', { name: 'Theme' });
  await expect(theme).toHaveValue('light');
  await theme.selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-vf-theme', 'dark');
  expect(await page.evaluate(() => localStorage.getItem('vf-docs-theme'))).toBe('dark');

  await theme.selectOption('system');
  expect(await page.evaluate(() => localStorage.getItem('vf-docs-theme'))).toBe('system');

  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Theme' })).toHaveValue('system');
  await expectNoAxeViolations(page, { tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] });
  expect(errors, errors.join('\n')).toEqual([]);
});

test.describe('C1 without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 480, height: 800 } });
  test('native rail stays available without a dead Menu', async ({ page }) => {
    await page.goto('/next/native-web/components/button/');
    await expect(page.locator('[data-vf-docs-nav-toggle]')).toBeHidden();
    const nav = page.locator('#vf-docs-navigation');
    await expect(nav).toBeVisible();
    await expect(nav.locator('a[aria-current="page"]')).toHaveText('Button');
    await page.locator('article[data-vf-docs-component="button"] header [data-vf-docs-standards-disclosure] > summary').click();
    const standards = page.locator('article[data-vf-docs-component="button"] .vf-docs-standards');
    const criteria = standards.getByRole('list', { name: 'WCAG requirements' });
    const disclosure = standards.locator('details');
    await expect(disclosure).not.toHaveAttribute('open', '');
    await disclosure.locator('summary').click();
    await expect(disclosure).toHaveAttribute('open', '');
    expect(await criteria.getByRole('link').count()).toBeGreaterThan(0);
    await nav.getByRole('link', { name: 'Input', exact: true }).click();
    await expect(page).toHaveURL(/components\/input\//);
  });
});

test('C1 failed script load leaves native navigation usable', async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 800 });
  await page.route('**/assets/docs.js', route => route.abort());
  await page.goto('/next/native-web/components/button/');
  await expect(page.locator('[data-vf-docs-nav-toggle]')).toBeHidden();
  await expect(page.locator('#vf-docs-navigation')).toBeVisible();
});


test('Native example copy projects the same busy Button hooks without duplicate writes', async ({page}) => {
  await page.addInitScript(() => {
    window.__copyCount = 0;
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>{
      window.__copyCount++;
      return new Promise(resolve=>{window.__finishCopy=resolve;});
    }}});
  });
  await page.goto('/next/native-web/components/button/');
  const example=page.locator('[data-vf-docs-example]').filter({has:page.locator('[data-vf-docs-copy]')}).first();
  const copy=example.locator('[data-vf-docs-copy]');
  await copy.click();
  await expect(copy).toHaveAttribute('aria-busy','true');
  await expect(copy).toHaveAttribute('data-vf-loading','');
  await expect(example.locator('[data-vf-docs-copy-status]')).toHaveText('Copying…');
  await page.keyboard.press('Enter');
  expect(await page.evaluate(()=>window.__copyCount)).toBe(1);
  await page.evaluate(()=>window.__finishCopy());
  await expect(example.locator('[data-vf-docs-copy-status]')).toHaveText('HTML copied to clipboard.');
  await expect(copy).not.toHaveAttribute('aria-busy','true');
});

// Product-owned AppShell and SideNav suites prove the adaptive navigation
// contracts. Here prove only the published Native guide initializes the
// corresponding example scripts and renders the authored destinations.
test('Native documentation initializes published navigation examples', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/next/native-web/components/app-shell/');
  const shell = page.locator('[data-adaptive-shell]');
  await expect(shell).toHaveAttribute('data-adaptive-mode', 'mobile');
  await expect(shell.getByRole('button', { name: 'All destinations' })).toBeVisible();
  await page.goto('/next/native-web/components/side-nav/');
  const nav = page.getByRole('navigation', { name: 'Adaptive website destinations' });
  await expect(nav).toHaveAttribute('data-overflow-ready', '');
  await expect(nav.getByRole('button', { name: 'More' })).toBeVisible();
});
