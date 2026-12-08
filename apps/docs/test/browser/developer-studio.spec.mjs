import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../tooling/testing/accessibility.mjs';

/* Explicit review routes: no catalog-wide change to ordinary component guides. */
for (const route of ['button', 'text', 'combobox', 'dialog', 'slider', 'app-shell']) {
  test('Developer Studio review: ' + route, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/next/react/components/' + route + '/?studio=developer');
    const studio = page.locator('[data-vf-docs-developer-studio]');
    await expect(studio).toHaveCount(1);
    await expect(studio.getByRole('button', { name: 'Copy code' })).toBeEnabled();
    const source = studio.getByRole('region', { name: 'Generated React usage' });
    const initial = await source.innerText();
    await expect(source).toContainText('@vyrnforge/react');
    // Capture the actual specimen, not the SSR or lazy-recipe placeholder.
    const specimen = studio.locator('[data-vf-docs-specimen-content]');
    const target = {
      button: '[data-vf-button]',
      text: '[data-vf-text]',
      combobox: 'input[role="combobox"]',
      dialog: '[data-vf-button]',
      slider: 'input[type="range"]',
      'app-shell': '[data-adaptive-shell]',
    }[route];
    await expect(specimen.locator(target).first()).toBeVisible();
    const settings = studio.locator('.vf-docs-review-environment');
    await expect(settings).not.toHaveAttribute('open', '');
    await studio.screenshot({ path: testInfo.outputPath(route + '-studio-desktop-light.png') });
    await settings.locator('summary').click();
    await studio.getByRole('combobox', { name: 'Preview appearance' }).selectOption('dark');
    await studio.getByRole('combobox', { name: 'Preview direction' }).selectOption('rtl');
    await studio.getByRole('combobox', { name: 'Preview density' }).selectOption('compact');
    const viewport = studio.locator('.vf-docs-studio-viewport');
    await expect(viewport).toHaveAttribute('data-vf-theme', 'dark');
    await expect(viewport).toHaveAttribute('data-vf-density', 'compact');
    await expect(viewport).toHaveCSS('direction', 'rtl');
    await expect(source).toHaveText(initial);
    await settings.locator('summary').click();
    await expect(settings).not.toHaveAttribute('open', '');
    await expectNoAxeViolations(page, {
      include: '[data-vf-docs-developer-studio]',
      tags: ['wcag2a', 'wcag2aa', 'wcag21aa'],
    });
    await studio.screenshot({ path: testInfo.outputPath(route + '-studio-desktop-dark-rtl.png') });
    await page.setViewportSize({ width: 768, height: 1024 });
    await studio.screenshot({ path: testInfo.outputPath(route + '-studio-tablet.png') });
    await page.setViewportSize({ width: 375, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(studio.getByRole('combobox', { name: 'Property group' })).toBeVisible();
    expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await studio.screenshot({ path: testInfo.outputPath(route + '-studio-mobile.png') });
  });
}

// Each review consumer proves a different real component capability. These
// cases deliberately exercise the opt-in workspace, not the ordinary guides.
async function openDeveloperStudio(page, route) {
  await page.goto('/next/react/components/' + route + '/?studio=developer');
  const studio = page.locator('[data-vf-docs-developer-studio]');
  await expect(studio.getByRole('button', { name: 'Copy code' })).toBeEnabled();
  return studio;
}

test('Developer Studio review: Text keeps semantic element and visual role independent', async ({ page }) => {
  const studio = await openDeveloperStudio(page, 'text');
  const preview = studio.getByRole('region', { name: 'Text preview' });
  await studio.getByRole('combobox', { name: 'Scenario' }).selectOption('Heading');
  const heading = preview.getByRole('heading', { name: 'Readable content', level: 2 });
  await expect(heading).toHaveAttribute('data-vf-text-variant', 'heading-lg');
  await studio.getByRole('combobox', { name: 'Visual role' }).selectOption('body-sm');
  await expect(heading).toHaveAttribute('data-vf-text-variant', 'body-sm');
  const source = studio.getByRole('region', { name: 'Generated React usage' });
  await expect(source).toContainText('as="h2"');
  await expect(source).toContainText('variant="body-sm"');
});

test('Developer Studio review: Autocomplete advanced list and managed creation', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const studio = await openDeveloperStudio(page, 'combobox');
  const scenario = studio.getByRole('combobox', { name: 'Scenario' });
  await scenario.selectOption('Advanced list');
  const preview = studio.getByRole('region', { name: /preview/i });
  const input = preview.getByRole('combobox', { name: 'Country', exact: true });
  await input.click();
  const listbox = page.getByRole('listbox', { name: 'Country', exact: true });
  await expect(listbox.getByRole('option')).toHaveCount(2);
  await page.screenshot({ path: testInfo.outputPath('developer-studio-autocomplete-open.png') });
  await input.press('Escape');
  await expect(listbox).toBeHidden();
  await scenario.selectOption('Managed creation');
  await input.fill('Nova');
  await page.getByRole('option', { name: 'Create "Nova"' }).click();
  const dialog = page.getByRole('dialog', { name: 'Create country' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Approve and create' }).click();
  await expect(dialog).toBeHidden();
  await expect(input).toHaveValue('Nova');
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('onCreateRequest');
});

test('Developer Studio review: native Dialog open, Escape and focus restoration', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const studio = await openDeveloperStudio(page, 'dialog');
  const trigger = studio.getByRole('button', { name: 'Open dialog' });
  await trigger.focus();
  await trigger.press('Enter');
  const dialog = studio.getByRole('dialog', { name: 'Details' });
  await expect(dialog).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('developer-studio-dialog-open.png') });
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('Developer Studio review: Slider keyboard value and generated usage', async ({ page }) => {
  const studio = await openDeveloperStudio(page, 'slider');
  await studio.getByRole('combobox', { name: 'Scenario' }).selectOption('Stepped with labels');
  const slider = studio.getByRole('region', { name: 'Slider preview' }).getByRole('slider', { name: 'Volume' });
  await expect(slider).toHaveJSProperty('value', '50');
  await slider.focus();
  await slider.press('ArrowRight');
  await expect(slider).toHaveJSProperty('value', '75');
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('defaultValue={75}');
});

test('Developer Studio review: AppShell real layout and drawer scenario', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const studio = await openDeveloperStudio(page, 'app-shell');
  await studio.getByRole('combobox', { name: 'Scenario' }).selectOption('Drawer navigation');
  const shell = studio.locator('[data-adaptive-shell]');
  await expect(shell).toHaveAttribute('data-adaptive-mode', 'drawer');
  const trigger = shell.getByRole('button', { name: 'All destinations' });
  await trigger.click();
  const drawer = page.getByRole('dialog', { name: 'All workspace destinations' });
  await expect(drawer).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('developer-studio-app-shell-drawer.png') });
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('"navigation": "drawer"');
});

test('Developer Studio review: enlarged text, forced colors and RTL preserve controls', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  const studio = await openDeveloperStudio(page, 'button');
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
    document.documentElement.dir = 'rtl';
  });
  await studio.getByRole('combobox', { name: 'Property group' }).selectOption('all');
  await expect(studio.getByRole('button', { name: 'Reset playground' })).toBeVisible();
  await expect(studio.getByRole('button', { name: 'Copy code' })).toBeVisible();
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await studio.screenshot({ path: testInfo.outputPath('developer-studio-button-enlarged-rtl-forced-colors.png') });
});


test('Developer Studio review: canvas and generated source share a workspace beside properties', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const studio = await openDeveloperStudio(page, 'button');
  const workspace = studio.locator('.vf-docs-preview-workspace');
  const preview = workspace.locator(':scope > .vf-docs-measurement');
  const source = workspace.locator(':scope > .vf-docs-playground-source');
  const properties = workspace.locator(':scope > .vf-docs-playground-workbench');
  const p = await preview.boundingBox(), s = await source.boundingBox(), c = await properties.boundingBox();
  expect(p && s && c).toBeTruthy();
  expect(Math.abs(p.x - s.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(p.width - s.width)).toBeLessThanOrEqual(1);
  expect(c.x).toBeGreaterThanOrEqual(p.x + p.width - 1);
  expect(s.y).toBeGreaterThanOrEqual(p.y + p.height - 1);
  await studio.getByRole('button', { name: 'Inspect measurements' }).click();
  await expect(preview).toHaveAttribute('data-vf-docs-measurement-inspecting', '');
  const inspected = await preview.boundingBox();
  expect(inspected.width).toBeGreaterThan(p.width);
  await studio.getByRole('button', { name: 'Inspect measurements' }).click();
  await page.setViewportSize({ width: 375, height: 900 });
  const mobilePreview = await preview.boundingBox(), mobileProperties = await properties.boundingBox(), mobileSource = await source.boundingBox();
  expect(mobileProperties.y).toBeGreaterThanOrEqual(mobilePreview.y + mobilePreview.height - 1);
  expect(mobileSource.y).toBeGreaterThanOrEqual(mobileProperties.y + mobileProperties.height - 1);
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});


test('Developer Studio standalone routes share the guide recipes and preserve navigation', async ({ page }) => {
  for (const id of ['button', 'text', 'combobox', 'dialog', 'slider', 'app-shell']) {
    await page.goto('/next/react/studio/' + id + '/');
    await expect(page.getByRole('heading', { name: 'Developer Studio', exact: true })).toBeVisible();
    const studio = page.locator('[data-vf-docs-developer-studio]');
    await expect(studio.getByRole('button', { name: 'Copy code' })).toBeEnabled();
    await expect(page.getByRole('navigation', { name: 'Studio components' }).getByRole('link')).toHaveCount(6);
    await expect(page.getByRole('navigation', { name: 'Studio components' }).locator('[aria-current="page"]')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Component guide', exact: true })).toHaveAttribute('href', new RegExp('components/' + id + '/$'));
    const source = await studio.getByRole('region', { name: 'Generated React usage' }).innerText();
    await page.goto('/next/react/components/' + id + '/?studio=developer');
    await expect(page.locator('[data-vf-docs-developer-studio]').getByRole('region', { name: 'Generated React usage' })).toHaveText(source);
  }
});


test('Developer Studio visual refinement: selection, source and page themes', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/studio/button/');
  const studio = page.locator('[data-vf-docs-developer-studio]');
  await expect(studio.getByRole('button', { name: 'Copy code' })).toBeEnabled();
  const standard = studio.getByRole('button', { name: 'Standard Button', exact: true });
  const withIcon = studio.getByRole('button', { name: 'With icon', exact: true });
  await expect(standard).toHaveAttribute('aria-pressed', 'true');
  const source = studio.getByRole('region', { name: 'Generated React usage' });
  const initial = await source.innerText();
  await withIcon.click();
  await expect(withIcon).toHaveAttribute('aria-pressed', 'true');
  await expect(standard).toHaveAttribute('aria-pressed', 'false');
  await studio.getByRole('combobox', { name: 'Scenario' }).selectOption('');
  await expect(standard).toHaveAttribute('aria-pressed', 'true');
  await expect(source).toHaveText(initial);
  await expect(source.locator('[data-vf-docs-code-token="keyword"]').first()).toBeVisible();
  await expect(studio.locator('.vf-docs-studio-editor')).toHaveAttribute('data-vf-theme', 'dark');
  await expectNoAxeViolations(page, { include: '[data-vf-docs-developer-studio]', tags: ['wcag2a', 'wcag2aa', 'wcag21aa'] });
  await page.screenshot({ path: testInfo.outputPath('studio-refined-standalone-light.png'), fullPage: true });
  await page.locator('#vf-react-theme').selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-vf-theme', 'dark');
  await expectNoAxeViolations(page, { include: '[data-vf-docs-developer-studio]', tags: ['wcag2a', 'wcag2aa', 'wcag21aa'] });
  await page.screenshot({ path: testInfo.outputPath('studio-refined-standalone-dark.png'), fullPage: true });
  await page.setViewportSize({ width: 375, height: 900 });
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await studio.screenshot({ path: testInfo.outputPath('studio-refined-standalone-mobile.png') });
});
