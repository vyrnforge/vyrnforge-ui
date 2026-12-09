import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';

test('Web search field clears with authored naming and restores focus', async ({ page }) => {
  test.skip(port !== 'web', 'Runtime clear semantics are covered in the guarded activation scenario.');
  await page.goto(`/components/search-field/${port}.html`);
  await expect(page.locator('#clear')).toHaveAccessibleName('Clear query');
  await page.locator('#clear').click();
  await expect(page.locator('#search')).toHaveValue('');
  await expect(page.locator('#search')).toBeFocused();

  await expectNoAxeViolations(page);
});

test('clear preserves read-only and disabled inputs and respects canceled activation', async ({ page }) => {
  test.skip(port === 'web', 'The native Web fixture is authored application behavior, not a runtime port.');
  await page.goto(`/components/search-field/${port}.html`);
  const input = page.locator('#search');
  const clear = page.locator('#clear');
  await expect(clear).toHaveAccessibleName('Clear query');
  await expect(input).toHaveValue('forge');

  await input.evaluate((element) => {
    element.readOnly = true;
  });
  await clear.click();
  await expect(input).toHaveValue('forge');

  await input.evaluate((element) => {
    element.readOnly = false;
    element.disabled = true;
  });
  await clear.click();
  await expect(input).toHaveValue('forge');

  await input.evaluate((element) => {
    element.disabled = false;
  });
  await page.evaluate(() => {
    document.addEventListener('click', (event) => event.preventDefault(), { capture: true, once: true });
  });
  await clear.click();
  await expect(input).toHaveValue('forge');

  await clear.click();
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  await expectNoAxeViolations(page);
});

test('public SearchField styles avoid duplicate native and authored clear controls', async ({ page }, testInfo) => {
  test.skip(port !== 'react', 'Representative public SearchField CSS is bundled in the React fixture.');
  await page.goto('/components/search-field/react.html');
  const input = page.locator('#search');
  const clear = page.locator('#clear');
  await expect(input).toHaveAttribute('type', 'search');
  await expect(clear).toHaveCount(1);
  await expect(clear).toHaveAccessibleName('Clear query');

  const response = await page.request.get('/components/search-field/react.css');
  expect(response.ok()).toBe(true);
  const css = await response.text();
  expect(css).toMatch(
    /:where\(\[data-vf-search-field-root\]:has\(\[data-vf-search-field-clear\]\)\)\s+\[data-vf-search-field-input\]::-webkit-search-cancel-button\s*\{\s*display:\s*none\s*;?\s*\}/,
  );

  await input.fill('canonical');
  await page.screenshot({ path: testInfo.outputPath('search-field-single-clear.png'), fullPage: false });
  await clear.click();
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
});

test('public SearchField CSS resolves the canonical control radius in light and dark themes', async ({ page }) => {
  test.skip(port !== 'react', 'Representative public CSS resolution evidence uses the React public entrypoint.');
  await page.goto('/components/search-field/react.html');

  const input = page.locator('#search');
  const clear = page.locator('#clear');
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((element, value) => element.setAttribute('data-vf-theme', value), theme);
    await expect(clear).toHaveCSS('border-top-right-radius', '6px');
    await expect(clear).toHaveCSS('border-bottom-right-radius', '6px');
  }
  await page.locator('html').evaluate((node) => {
    node.dir = 'rtl';
    node.style.setProperty('--vf-control-radius', '11px');
  });
  await expect(input).toHaveCSS('border-top-left-radius', '0px');
  await expect(input).toHaveCSS('border-bottom-left-radius', '0px');
  await expect(clear).toHaveCSS('border-top-left-radius', '11px');
  await expect(clear).toHaveCSS('border-bottom-left-radius', '11px');
  await expect(clear).toHaveCSS('border-inline-start-width', '0px');
});

test('STD-08 list explorer preserves committed criteria, history, IME, stale-response, and zero-result recovery', async ({
  page,
}) => {
  test.skip(port !== 'react', 'Representative STD-08 application integration is intentionally React-only.');

  await page.clock.install();
  await page.goto('/components/search-field/data-explorer-react.html?q=forge&active=1&sort=updated');
  const query = page.getByLabel('Search projects');
  const active = page.getByLabel('Active only');
  const mine = page.getByLabel('Owned by me');
  const sort = page.getByLabel('Sort by');

  await expect(query).toHaveValue('forge');
  await expect(active).toBeChecked();
  await expect(mine).not.toBeChecked();
  await expect(sort).toHaveValue('updated');
  await expect(page.getByRole('list', { name: 'Project results' })).toContainText('Forge beta');
  await expect(page.getByRole('status')).toHaveText('1 project');

  await query.fill('Atlas');
  await expect(page).toHaveURL(/q=forge/);
  await expect(page.getByRole('list', { name: 'Project results' })).toContainText('Forge beta');

  await query.dispatchEvent('compositionstart');
  await query.press('Enter');
  await expect(page).toHaveURL(/q=forge/);
  await query.dispatchEvent('compositionend');
  await query.fill('Delta');
  await query.press('Enter');
  await expect(page).toHaveURL(/q=Delta/);
  await expect(page.getByRole('list', { name: 'Project results' })).toContainText('Delta research');

  await query.fill('atlas');
  await query.press('Enter');
  await query.fill('forge');
  await query.press('Enter');
  await expect(page).toHaveURL(/q=forge/);
  await expect(page.getByRole('status')).toHaveText('1 project');
  await expect(page.getByRole('list', { name: 'Project results' })).toContainText('Forge beta');
  // The older Atlas result is scheduled for 90 ms; advance past it.
  await page.clock.fastForward(120);
  await page.clock.fastForward(20);
  await expect(page.getByRole('list', { name: 'Project results' })).toContainText('Forge beta');
  await expect(page.getByRole('list', { name: 'Project results' })).not.toContainText('Atlas migration');

  await active.uncheck();
  await expect(page).toHaveURL(/q=forge/);
  await expect(page).not.toHaveURL(/active=1/);
  await expect(active).toBeFocused();
  await expect(page.getByRole('status')).toHaveText('1 project');

  await mine.check();
  await expect(page).toHaveURL(/mine=1/);
  await expect(page.getByRole('status')).toHaveText('0 projects');
  await expect(page.getByRole('heading', { name: 'No matching projects' })).toBeVisible();

  await page.goBack();
  await expect(mine).not.toBeChecked();
  await expect(page).not.toHaveURL(/mine=1/);
  await expect(page.getByRole('list', { name: 'Project results' })).toContainText('Forge beta');

  await query.fill('temporary draft');
  await page.getByRole('button', { name: 'Clear project search' }).click();
  await expect(query).toHaveValue('');
  await expect(query).toBeFocused();
  await expect(page).toHaveURL(/q=forge/);

  await query.fill('zzzz');
  await query.press('Enter');
  await expect(page).toHaveURL(/q=zzzz/);
  await expect(page.getByRole('heading', { name: 'No matching projects' })).toBeVisible();
  await expect(query).toHaveValue('zzzz');

  await page.getByRole('button', { name: 'Reset search and filters' }).first().click();
  await expect(query).toHaveValue('');
  await expect(active).not.toBeChecked();
  await expect(mine).not.toBeChecked();
  await expect(sort).toHaveValue('name');
  await expect(page).not.toHaveURL(/[?&](q|active|mine|sort)=/);
  await expect(page.getByRole('status')).toHaveText('6 projects');

  await expectNoAxeViolations(page);
});

test('native form reset restores the initial search query without emitting a query intent', async ({ page }) => {
  await page.goto(`/components/search-field/${port}.html`);
  const input = page.locator('#search');
  const form = page.locator('#search-form');
  await input.fill('changed');
  await expect(input).toHaveValue('changed');
  await form.evaluate(async (element) => {
    element.addEventListener('reset', (event) => event.preventDefault(), { once: true });
    element.reset();
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  });
  await expect(input).toHaveValue('changed');
  await page.getByRole('button', { name: 'Reset search' }).click();
  await expect(input).toHaveValue('forge');
  expect(await form.evaluate((element) => new FormData(element).get('query'))).toBe('forge');
  if (['react', 'vue', 'angular'].includes(port)) {
    await expect(page.locator('body')).toHaveAttribute('data-requested', 'changed');
  }
  await page.locator('#clear').click();
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  await input.fill('changed');
  if (['react', 'vue', 'angular'].includes(port)) {
    await expect(page.locator('body')).toHaveAttribute('data-requested', 'changed');
  }
});

test('controlled query rejection and reset preserve the consumer value', async ({ page }) => {
  test.skip(!['react', 'vue', 'angular'].includes(port), 'Managed query contract.');
  await page.goto(`/components/search-field/${port}.html`);
  const input = page.locator('#controlled');
  await expect(input).toHaveValue('committed');
  await input.fill('rejected');
  await expect(page.locator('body')).toHaveAttribute('data-requested', 'rejected');
  await expect(input).toHaveValue('committed');
  await page.locator('#update-controlled').click();
  await expect(input).toHaveValue('latest');
  await page.getByRole('button', { name: 'Reset controlled' }).click();
  await expect(input).toHaveValue('latest');
  expect(await page.locator('#controlled-form').evaluate((element) => new FormData(element).get('query'))).toBe(
    'latest',
  );
  await expect(page.locator('body')).toHaveAttribute('data-requested', 'rejected');
  await page.locator('#controlled-clear').click();
  await expect(page.locator('body')).toHaveAttribute('data-requested', '');
  await expect(input).toHaveValue('latest');
  await expect(input).toBeFocused();
});

test('canonical SearchField clear states work without documentation CSS', async ({ page }) => {
  test.skip(port !== 'react', 'Public React fixture verifies the canonical Web CSS contract.');
  await page.goto('/components/search-field/react.html');

  const clear = page.locator('#clear');
  await expect(clear).toHaveCSS('cursor', 'pointer');
  await clear.focus();
  await expect(clear).toHaveCSS('outline-style', 'solid');
  await clear.evaluate((element) => element.setAttribute('disabled', ''));
  await expect(clear).toHaveCSS('cursor', 'not-allowed');
  await expect(page.locator('link[href*="docs.css"]')).toHaveCount(0);
});

test('search uses semantic boundaries and focus', async ({ page }, testInfo) => {
  test.skip(!['web', 'react'].includes(port), 'Native and React public styles are loaded in these fixtures.');
  await page.goto(`/components/search-field/${port}.html`);
  const input = page.locator('#search');
  const clear = page.locator('#clear');
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((node, value) => node.setAttribute('data-vf-theme', value), theme);
    const expected = theme === 'light' ? 'rgb(113, 113, 122)' : 'rgb(161, 161, 170)';
    await expect(input).toHaveCSS('border-top-color', expected);
    await expect(clear).toHaveCSS('border-top-color', expected);
    const family = await input.evaluate((node) => getComputedStyle(node).fontFamily);
    await expect(clear).toHaveCSS('font-family', family);
    await expect(clear).toHaveCSS('font-size', '15px');
    await page.keyboard.press('Tab');
    await input.focus();
    await expect(input).toHaveCSS('outline-width', '2px');
    await expect(input).toHaveCSS('outline-style', 'solid');
    const height = await input.evaluate((node) => node.getBoundingClientRect().height);
    const clearHeight = await clear.evaluate((node) => node.getBoundingClientRect().height);
    expect(Math.abs(height - clearHeight)).toBeLessThanOrEqual(1);
    if (testInfo.project.name === 'chromium') {
      await page.locator('#search-form').screenshot({
        path: testInfo.outputPath(`search-boundary-${port}-${theme}.png`),
        animations: 'disabled',
      });
    }
  }
  const html = page.locator('html');
  await html.evaluate((node) => node.style.setProperty('--vf-editor-border-color', 'rgb(30, 100, 200)'));
  await expect(input).toHaveCSS('border-top-color', 'rgb(30, 100, 200)');
  await expect(clear).toHaveCSS('border-top-color', 'rgb(30, 100, 200)');
});

test('SearchField follows the shared inherited editor rhythm in light, dark and RTL', async ({ page }, testInfo) => {
  test.skip(!['web', 'react'].includes(port), 'Direct Web CSS and representative React public-entrypoint evidence.');
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto(`/components/search-field/${port}.html`);
  const root = page.locator('#search-form [data-vf-search-field-root]');
  const input = root.getByRole('searchbox', { name: 'Search' });
  const clear = root.getByRole('button', { name: 'Clear query' });
  await expect(input).toHaveValue('forge');
  for (const [density, height, inset] of [
    ['comfortable', 40, 12],
    ['compact', 32, 8],
  ]) {
    for (const theme of ['light', 'dark']) {
      await page.locator('html').evaluate(
        (node, value) => {
          node.dataset.vfDensity = value.density;
          node.dataset.vfTheme = value.theme;
          node.dir = value.theme === 'dark' ? 'rtl' : 'ltr';
        },
        { density, theme },
      );
      await expect(input).toHaveCSS('padding-inline-start', inset + 'px');
      await expect(input).toHaveCSS('padding-inline-end', inset + 'px');
      expect((await input.boundingBox()).height).toBeCloseTo(height, 0);
      expect((await clear.boundingBox()).height).toBeCloseTo(height, 0);
      expect((await clear.boundingBox()).width).toBeGreaterThanOrEqual(24);
      await root.screenshot({
        path: testInfo.outputPath(`search-density-${density}-${theme}.png`),
        animations: 'disabled',
      });
    }
  }
  // An inner comfortable scope overrides inherited compact geometry without changing state.
  await root.evaluate((node) => (node.dataset.vfDensity = 'comfortable'));
  await expect(input).toHaveCSS('padding-inline-start', '12px');
  expect((await input.boundingBox()).height).toBeCloseTo(40, 0);
  await expect(input).toHaveValue('forge');

  await page.setViewportSize({ width: 320, height: 800 });
  await page.locator('html').evaluate((node) => (node.style.fontSize = '200%'));
  // Exercise the authored responsive composition and measure usable text space.
  await expect(clear.locator('[data-clear-label]')).toBeHidden();
  await expect(clear.locator('[data-clear-icon]')).toBeVisible();
  await expect(clear).toHaveAccessibleName('Clear query');
  const readable = await input.evaluate((node) => {
    const style = getComputedStyle(node);
    const context = node.ownerDocument.createElement('canvas').getContext('2d');
    context.font = style.font;
    const inset = parseFloat(style.paddingInlineStart) + parseFloat(style.paddingInlineEnd);
    return { available: node.clientWidth - inset, query: context.measureText(node.value).width };
  });
  expect(readable.available).toBeGreaterThanOrEqual(readable.query);
  await expect(input).toHaveValue('forge');
  await expect(input).toHaveCSS('padding-inline-start', '24px');
  expect((await input.boundingBox()).height).toBeGreaterThanOrEqual(80);
  expect((await clear.boundingBox()).height).toBeGreaterThanOrEqual(24);
  for (const control of [input, clear]) {
    const bounds = await control.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
    expect(bounds.width).toBeGreaterThanOrEqual(24);
  }
  // The separate controlled example must not overflow the document and corrupt the element capture.
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await clear.focus();
  await expect(clear).toBeFocused();
  await expect(clear).toHaveCSS('outline-style', 'solid');
  await root.screenshot({
    path: testInfo.outputPath('search-density-320-large-text-forced-colors.png'),
    animations: 'disabled',
  });
  await clear.click();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');
});
