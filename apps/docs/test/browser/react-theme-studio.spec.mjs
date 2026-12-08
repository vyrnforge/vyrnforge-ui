import { test, expect } from '@playwright/test';

test('Foundations is a separate discoverable catalog for tokens, themes and CSS', async ({ page }) => {
  await page.goto('/next/react/foundations/tokens/');
  const nav = page.getByRole('navigation', { name: 'Documentation' });
  await expect(nav.getByText('Foundations', { exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Design tokens' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Theming' })).toBeVisible();
  await expect(nav.getByText('Customization', { exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Theme Studio', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Dark mode' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Right-to-left' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Styling & CSS' })).toBeVisible();
  const tokens = page.locator('[data-vf-docs-react-tokens]');
  await expect(tokens.getByRole('heading', { name: 'Design tokens' })).toBeVisible();
  await expect(tokens).toContainText('Token categories');
  await nav.getByRole('link', { name: 'Styling & CSS' }).click();
  const styling = page.locator('[data-vf-docs-react-styling]');
  await expect(styling.getByRole('heading', { name: 'Styling & CSS' })).toBeVisible();
  await expect(styling).toContainText('CSS delivery');
  await expect(styling).toContainText('@vyrnforge/web/styles.css');
  await nav.getByRole('link', { name: 'Theming' }).click();
  await expect(page.locator('[data-vf-docs-react-themes]')).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('stylesheet');
  await expect(page.locator('[data-vf-docs-react-results]')).toContainText('Styling & CSS');
});

test('React theme guide uses semantic roles across built-in and custom nested theme scopes', async ({ page }) => {
  await page.goto('/next/react/foundations/themes/');
  const guide = page.locator('[data-vf-docs-react-themes]');
  await expect(guide.getByRole('heading', { name: 'Theming' })).toBeVisible();
  await expect(guide).toContainText('Custom themes for both appearances');
  const previews = guide.locator('[data-vf-docs-react-theme-previews]');
  await expect(previews).toHaveAttribute('data-vf-auto-grid', '');
  const light = previews.locator('[data-vf-theme="light"]');
  const dark = previews.locator('[data-vf-theme="dark"]').first();
  const custom = previews.locator('[data-vf-theme="dark"]').last();
  const value = async (scope) => scope.getByText('Primary accent', { exact: true }).evaluate(
    (el) => getComputedStyle(el).color);
  const lightPrimary = await value(light);
  const darkPrimary = await value(dark);
  const customPrimary = await value(custom);
  expect(lightPrimary).not.toBe(darkPrimary);
  expect(customPrimary).not.toBe(darkPrimary);
  const buttonBackground = async (scope) => scope.getByRole('button', { name: 'Primary action' })
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  const lightButton = await buttonBackground(light);
  const darkButton = await buttonBackground(dark);
  const customButton = await buttonBackground(custom);
  expect(lightButton).not.toBe(darkButton);
  expect(customButton).not.toBe(darkButton);
  await expect(light).toContainText('Secondary text');
  await expect(dark).toContainText('Danger text');
  const semantics = await custom.locator('h3[data-vf-text]').evaluate(
    (el) => ({ tag: el.tagName, bg: getComputedStyle(el.parentElement.parentElement).backgroundColor }));
  expect(semantics.tag).toBe('H3');
  expect(semantics.bg).not.toBe('rgba(0, 0, 0, 0)');
  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('semantic color');
  await expect(page.locator('[data-vf-docs-react-results]')).toContainText('Theme Studio');
});

test('legacy color page links to the unified Theme Studio and old drafts still import', async ({ page }) => {
  await page.goto('/next/react/foundations/color/');
  await page.getByRole('link', { name: 'Open Theme Studio' }).click();
  await expect(page.locator('[data-vf-docs-theme-builder]').getByRole('heading', { name: 'Theme Studio', exact: true })).toBeVisible();
  const draft = encodeURIComponent(JSON.stringify({ palette: 'teal', appearance: 'dark', shade: '700', radius: 8, custom: { '700': '#123456' } }));
  await page.goto('/next/react/foundations/theme-builder/?draft=' + draft);
  const builder = page.locator('[data-vf-docs-theme-builder]');
  await expect(builder.locator('[data-vf-docs-builder-palette]')).toHaveValue('teal');
  await builder.getByRole('radiogroup', { name: 'Builder editing appearance' }).getByRole('radio', { name: 'Dark' }).check();
  await expect(builder.locator('#vf-builder-shade')).toHaveValue('700');
});
 
test('Theme Builder edits independent light/dark tokens, filters roles and exports two themes', async ({ page }) => {
  await page.goto('/next/react/foundations/theme-builder/');
  const builder = page.locator('[data-vf-docs-theme-builder]');
  await expect(builder.getByRole('navigation', { name: 'Theme Studio sections' })
    .getByRole('link')).toHaveCount(4);
  await builder.getByRole('radiogroup', { name: 'Customization mode' }).getByRole('radio', { name: 'Advanced' }).check();
  const roles = builder.locator('[data-vf-docs-builder-roles]');
  await expect(roles.getByRole('button')).toHaveCount(32);
  await expect(roles.locator('button[data-vf-toggle-button]')).toHaveCount(32);
  await builder.locator('#vf-builder-group').selectOption('Feedback');
  await expect(roles.getByRole('button')).toHaveCount(9);
  await expect(roles.getByRole('button', { name: /success foreground/ })).toBeVisible();
  await expect(roles.getByRole('button', { name: /warning border/ })).toBeVisible();
  await expect(roles.getByRole('button', { name: /info background/ })).toBeVisible();
  await builder.locator('#vf-builder-group').selectOption('Disabled');
  await expect(roles.getByRole('button')).toHaveCount(3);
  await builder.locator('#vf-builder-group').selectOption('All');
  const light = builder.locator('[data-vf-docs-theme-preview="light"]');
  const dark = builder.locator('[data-vf-docs-theme-preview="dark"]');
  await expect(light).toHaveCSS('color-scheme', 'light');
  await expect(dark).toHaveCSS('color-scheme', 'dark');
  await roles.getByRole('button', { name: /surface #ffffff/ }).click();
  const roleInput = builder.locator('[data-vf-docs-studio-picker="builder-role"]')
    .getByRole('textbox', { name: 'Builder role hex', exact: true });
  await roleInput.fill('#efefef');
  await expect.poll(async () => light.evaluate((el) => getComputedStyle(el).backgroundColor))
    .toBe('rgb(239, 239, 239)');
  await expect.poll(async () => dark.evaluate((el) => getComputedStyle(el).backgroundColor))
    .toBe('rgb(24, 24, 27)');
  await builder.locator('[data-vf-docs-builder-changed-only]').check();
  await expect(roles.getByRole('button')).toHaveCount(1);
  await builder.getByRole('radiogroup', { name: 'Builder editing appearance' })
    .getByRole('radio', { name: 'Dark' }).check();
  await expect(roles.getByRole('button')).toHaveCount(0);
  await builder.locator('[data-vf-docs-builder-changed-only]').uncheck();
  await roleInput.fill('#222222');
  await expect.poll(async () => dark.evaluate((el) => getComputedStyle(el).backgroundColor))
    .toBe('rgb(34, 34, 34)');
  await builder.locator('[data-vf-docs-builder-restore-role]').click();
  await expect.poll(async () => dark.evaluate((el) => getComputedStyle(el).backgroundColor))
    .toBe('rgb(24, 24, 27)');
  await builder.locator('[data-vf-docs-builder-name]').fill('acme');
  await builder.getByRole('radiogroup', { name: 'Builder export format' })
    .getByRole('radio', { name: 'CSS' }).check();
  const css = builder.locator('[data-vf-docs-builder-code="css"] code');
  await expect(css).toContainText('[data-vf-theme="acme-light"]');
  await expect(css).toContainText('[data-vf-theme="acme-dark"]');
  await expect(css).toContainText('--vf-color-surface: #efefef;');
  await builder.locator('[data-vf-docs-builder-copy]').click();
  await expect(builder.locator('[data-vf-docs-builder-export-status]'))
    .toContainText(/copied|unavailable/i);
  await builder.locator('[data-vf-docs-builder-name]').fill('Wrong Name!');
  await expect(builder.locator('[data-vf-docs-builder-copy]')).toBeDisabled();
  await expect(builder.getByRole('alert')).toContainText('lowercase slug');
  await builder.locator('[data-vf-docs-builder-reset]').click();
  await expect(builder.locator('[data-vf-docs-builder-name]')).toHaveValue('my-brand');
  await expect(builder.locator('[data-vf-docs-builder-code="function"]'))
    .toContainText('createTheme');
  await expect(builder.locator('[data-vf-docs-builder-code="function"]')).toContainText("from '@vyrnforge/react'");
  await expect(builder.locator('[data-vf-docs-builder-code="function"]')).not.toContainText('--vf-');
});

test('Theme Builder remains navigable at 320px without page overflow', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/next/react/foundations/theme-builder/');
  const builder = page.locator('[data-vf-docs-theme-builder]');
  await builder.getByRole('radiogroup', { name: 'Customization mode' }).getByRole('radio', { name: 'Advanced' }).check();
  await builder.locator('[data-vf-docs-builder-filter]').fill('accent');
  await expect(builder.locator('[data-vf-docs-builder-roles]').getByRole('button')).toHaveCount(6);
  await builder.getByRole('radiogroup', { name: 'Builder editing appearance' })
    .getByRole('radio', { name: 'Dark' }).focus();
  await builder.getByRole('radiogroup', { name: 'Builder editing appearance' })
    .getByRole('radio', { name: 'Dark' }).press('Space');
  await expect(builder.locator('[data-vf-docs-builder-contrast="dark"]')).toBeVisible();
  const widths = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  expect(widths.content).toBeLessThanOrEqual(widths.viewport + 1);
  await page.screenshot({ path: testInfo.outputPath('theme-builder-320.png'), fullPage: false });
});

test('Theme Studio preserves independent shades, history and portable draft state', async ({ page }) => {
  await page.goto('/next/react/foundations/theme-builder/');
  const studio = page.locator('[data-vf-docs-theme-builder]');
  await studio.locator('#vf-builder-shade').selectOption('700');
  await studio.getByRole('radiogroup', { name: 'Builder editing appearance' }).getByRole('radio', { name: 'Dark' }).check();
  await studio.locator('#vf-builder-shade').selectOption('200');
  await studio.getByRole('radiogroup', { name: 'Builder editing appearance' }).getByRole('radio', { name: 'Light' }).check();
  await expect(studio.locator('#vf-builder-shade')).toHaveValue('700');
  await studio.getByRole('button', { name: 'Undo', exact: true }).click();
  await studio.getByRole('radiogroup', { name: 'Builder editing appearance' }).getByRole('radio', { name: 'Dark' }).check();
  await expect(studio.locator('#vf-builder-shade')).toHaveValue('300');
  await studio.getByRole('button', { name: 'Redo', exact: true }).click();
  await expect(studio.locator('#vf-builder-shade')).toHaveValue('200');
  await studio.getByRole('radiogroup', { name: 'Preview direction' }).getByRole('radio', { name: 'RTL' }).check();
  await expect(studio.locator('[data-vf-docs-theme-preview="dark"]')).toHaveAttribute('dir', 'rtl');
  await studio.getByRole('radiogroup', { name: 'Builder export format' }).getByRole('radio', { name: 'JSON', exact: true }).check();
  const json = await studio.locator('[data-vf-docs-builder-code="json"] code').textContent();
  expect(JSON.parse(json).shades).toEqual({ light: '700', dark: '200' });
  expect(JSON.parse(json)).not.toHaveProperty('direction');
  await studio.getByRole('button', { name: 'Reset theme' }).click();
  await studio.getByRole('textbox', { name: 'Theme JSON' }).fill(json);
  await studio.getByRole('button', { name: 'Import JSON' }).click();
  await studio.getByRole('radiogroup', { name: 'Builder editing appearance' }).getByRole('radio', { name: 'Dark' }).check();
  await expect(studio.locator('#vf-builder-shade')).toHaveValue('200');
  await studio.getByRole('textbox', { name: 'Theme JSON' }).fill('{"schemaVersion":99}');
  await studio.getByRole('button', { name: 'Import JSON' }).click();
  await expect(studio.getByRole('alert')).toContainText('unsupported versions');
  await expect(studio.locator('#vf-builder-shade')).toHaveValue('200');
});

test('Dark-mode page previews light, dark and system from CSS under SSR and browser preferences', async ({ page, browser }) => {
  await page.goto('/next/react/foundations/dark-mode/');
  const guide = page.locator('[data-vf-docs-react-dark-mode]');
  const controls = guide.locator('[data-vf-docs-dark-controls]');
  const selected = guide.locator('[data-vf-docs-dark-selected]');
  const preview = selected.locator('[data-vf-theme]');
  await expect(preview).toHaveAttribute('data-vf-theme', 'light');
  const light = await preview.evaluate((node) => getComputedStyle(node).backgroundColor);
  await controls.getByRole('button', { name: 'Dark', exact: true }).click();
  await expect(preview).toHaveAttribute('data-vf-theme', 'dark');
  expect(await preview.evaluate((node) => getComputedStyle(node).backgroundColor)).not.toBe(light);
  await page.emulateMedia({ colorScheme: 'dark' });
  await controls.getByRole('button', { name: 'System' }).click();
  await expect(preview).toHaveAttribute('data-vf-theme', 'system');
  await expect.poll(async () => preview.evaluate((node) => getComputedStyle(node).colorScheme)).toBe('dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect.poll(async () => preview.evaluate((node) => getComputedStyle(node).colorScheme)).toBe('light');
  const noJsContext = await browser.newContext({ javaScriptEnabled: false });
  try {
    const noJs = await noJsContext.newPage();
    await noJs.goto('/next/react/foundations/dark-mode/');
    await expect(noJs.locator('[data-vf-docs-react-dark-mode]')).toBeVisible();
    await expect(noJs.locator('[data-vf-docs-dark-selected]')).toHaveAttribute('data-vf-docs-dark-selected', 'light');
  } finally { await noJsContext.close(); }
});

test('RTL page preserves native direction and mixed-direction identifiers while switching', async ({ page }) => {
  await page.goto('/next/react/foundations/right-to-left/');
  const guide = page.locator('[data-vf-docs-react-rtl]');
  const preview = guide.locator('[data-vf-docs-rtl-preview]');
  await expect(preview).toHaveAttribute('dir', 'rtl');
  await expect(preview).toHaveAttribute('lang', 'ar');
  await expect(preview.locator('bdi')).toHaveAttribute('dir', 'ltr');
  await expect(preview.locator('bdi')).toHaveText('VF-2048');
  await preview.getByRole('button', { name: 'حفظ' }).click();
  await expect(guide.locator('[data-vf-docs-rtl-feedback]')).toHaveText('تم الحفظ');
  await guide.locator('[data-vf-docs-rtl-controls]').getByRole('button', { name: 'Left-to-right' }).click();
  await expect(preview).toHaveAttribute('dir', 'ltr');
  await expect(preview).toHaveAttribute('lang', 'en');
  await expect(preview.locator('bdi')).toHaveText('VF-2048');
  await expect(guide.locator('[data-vf-docs-rtl-feedback]')).toBeEmpty();
});

test('Nested system themes remap canonical colors in both OS appearances', async ({ page }) => {
  await page.goto('/next/react/foundations/themes/');
  await page.emulateMedia({ colorScheme: 'light' });
  const read = () => page.evaluate(() => {
    let outer = document.querySelector('[data-vf-test-system-parent]');
    if (!outer) {
      outer = document.createElement('section');
      outer.setAttribute('data-vf-test-system-parent', '');
      outer.dataset.vfTheme = 'dark';
      const inner = document.createElement('section');
      inner.dataset.vfTheme = 'system';
      outer.append(inner);
      document.body.append(outer);
    }
    const inner = outer.firstElementChild;
    const view = (element) => ({
      accent: getComputedStyle(element).getPropertyValue('--vf-color-accent-background').trim(),
      text: getComputedStyle(element).getPropertyValue('--vf-color-text').trim(),
      scheme: getComputedStyle(element).colorScheme,
    });
    return { parent: view(outer), system: view(inner) };
  });
  const light = await read();
  expect(light.system.accent).not.toBe(light.parent.accent);
  expect(light.system.text).not.toBe(light.parent.text);
  expect(light.system.scheme).toBe('light');
  await page.emulateMedia({ colorScheme: 'dark' });
  const dark = await read();
  expect(dark.system.accent).toBe(dark.parent.accent);
  expect(dark.system.text).toBe(dark.parent.text);
  expect(dark.system.scheme).toBe('dark');
});

test('Studio typed overrides, reduced motion and draft reuse', async ({ page }, testInfo) => {
  await page.goto('/next/react/foundations/theme-builder/');
  const studio = page.locator('[data-vf-docs-theme-builder]');
  await studio.getByRole('navigation', { name: 'Customize theme' }).getByRole('button', { name: 'Typography', exact: true }).click();
  await studio.getByLabel('Interface font').selectOption('Georgia, serif');
  await studio.getByRole('navigation', { name: 'Customize theme' }).getByRole('button', { name: 'Motion', exact: true }).click();
  await studio.getByLabel('Control transitions').selectOption('240ms');
  await studio.getByRole('radiogroup', { name: 'Customization mode' }).getByRole('radio', { name: 'Advanced' }).check();
  await studio.getByLabel('Search foundation and component tokens').fill('space-md');
  await studio.getByLabel('Token', { exact: true }).selectOption('space-md');
  await studio.getByLabel('New token value').fill('invalid');
  await expect(studio.getByRole('button', { name: 'Apply token' })).toBeDisabled();
  await studio.getByLabel('New token value').fill('2rem');
  await studio.getByRole('button', { name: 'Apply token' }).click();
  const preview = studio.locator('[data-vf-docs-theme-preview="light"]');
  await expect.poll(() => preview.evaluate(node => getComputedStyle(node).getPropertyValue('--vf-space-md').trim())).toBe('2rem');
  await expect.poll(() => preview.evaluate(node => getComputedStyle(node).getPropertyValue('--vf-control-motion-duration').trim())).toBe('240ms');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => preview.evaluate(node => getComputedStyle(node).getPropertyValue('--vf-control-motion-duration').trim())).toBe('0ms');
  await studio.getByRole('button', { name: 'Save local draft' }).click();
  await studio.getByRole('button', { name: 'Duplicate', exact: true }).click();
  await expect(studio.locator('[data-vf-docs-builder-name]')).toHaveValue('my-brand-copy');
  await studio.getByLabel('Saved themes').selectOption('my-brand');
  await studio.getByRole('button', { name: 'Load local draft' }).click();
  await expect(studio.locator('[data-vf-docs-builder-name]')).toHaveValue('my-brand');
  await studio.getByRole('radiogroup', { name: 'Builder preview scene' }).getByRole('radio', { name: 'Form', exact: true }).check();
  await expect(preview.getByRole('spinbutton', { name: 'Quantity' })).toBeVisible();
  await studio.getByRole('radiogroup', { name: 'Builder preview scene' }).getByRole('radio', { name: 'Feedback' }).check();
  await expect(preview.getByText('Changes saved', { exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('theme-studio-desktop.png'), fullPage: true });
});

test('Studio contextual categories show inherited values, relevant specimens and component overrides', async ({ page }, testInfo) => {
  await page.goto('/next/react/foundations/theme-builder/');
  const studio = page.locator('[data-vf-docs-theme-builder]');
  const nav = studio.getByRole('navigation', { name: 'Customize theme' });
  const preview = studio.locator('[data-vf-docs-theme-preview="light"]');
  // Capture the actual inherited baseline before this test deliberately selects Georgia.
  await nav.getByRole('button', { name: 'Sizing & density', exact: true }).click();
  for (const mode of ['light', 'dark']) {
    const scene = studio.locator('[data-vf-docs-theme-preview="' + mode + '"] [data-vf-docs-context-preview="sizing"]');
    await expect(scene).toBeVisible();
    await expect(scene.getByRole('button', { name: 'Apply', exact: true }).first()).toHaveCSS('font-family', /system-ui/);
    const path = testInfo.outputPath('theme-studio-default-' + mode + '.png');
    await scene.screenshot({ path, animations: 'disabled' });
    await testInfo.attach('theme-studio-default-' + mode, { path, contentType: 'image/png' });
  }
  await nav.getByRole('button', { name: 'Typography', exact: true }).click();
  await expect(preview.locator('[data-vf-docs-context-preview="typography"]')).toBeVisible();
  await expect(studio.getByLabel('Base text size').locator('option[value=""]')).toContainText('Inherited');
  await studio.getByLabel('Base text size').selectOption('1.125rem');
  await expect.poll(() => preview.evaluate(node => getComputedStyle(node).getPropertyValue('--vf-font-size-md').trim())).toBe('1.125rem');
  await expect(preview.getByText('The quick brown fox jumps over the lazy dog.')).toHaveCSS('font-size','18px');
  await studio.getByLabel('Interface font').selectOption('Georgia, serif');
  await expect(preview.getByText('The quick brown fox jumps over the lazy dog.')).toHaveCSS('font-family', /Georgia/);
  await expect(preview.getByRole('button', { name: 'primary', exact: true })).toHaveCSS('font-family', /Georgia/);
  await nav.getByRole('button', { name: 'Sizing & density', exact: true }).click();
  await expect(preview.locator('[data-vf-docs-context-preview="sizing"]')).toBeVisible();
  const sizing = preview.locator('[data-vf-docs-context-preview="sizing"]');
  const density = studio.getByRole('radiogroup', { name: 'Preview density' });
  for (const [profile, automatic] of [['Comfortable', 40], ['Compact', 32]]) {
    await density.getByRole('radio', { name: profile, exact: true }).check();
    for (const [size, expected] of [['auto', automatic], ['sm', 32], ['md', 40], ['lg', 48]]) {
      const row = sizing.locator('[data-vf-docs-control-size="' + size + '"]');
      for (const selector of ['[data-vf-text-field-control]', '[data-vf-select-control]', '[data-vf-native-select]', '[data-vf-button]']) {
        const controls = row.locator(selector);
        await expect(controls.first()).toBeVisible();
        for (const control of await controls.all()) {
          await expect.poll(async () => Math.round((await control.boundingBox()).height)).toBe(expected);
        }
      }
    }
  }
  await sizing.screenshot({ path: testInfo.outputPath('theme-studio-custom-georgia-compact.png'), animations: 'disabled' });
  await density.getByRole('radio', { name: 'Comfortable', exact: true }).check();
  await studio.getByLabel('Medium control height').selectOption('3rem');
  await expect.poll(() => preview.evaluate(node => getComputedStyle(node).getPropertyValue('--vf-control-height-md').trim())).toBe('3rem');
  await nav.getByRole('button', { name: 'Components', exact: true }).click();
  await studio.getByLabel('Component', { exact: true }).selectOption('FAB');
  await expect(preview.getByRole('heading', { name: 'FAB showcase' })).toBeVisible();
  const mediumFab = preview.getByRole('button', { name: 'md bookmark', exact: true });
  await expect(mediumFab).toHaveCSS('height', '56px');
  await studio.getByLabel('Component theme property').selectOption('fab-height-md');
  await studio.getByLabel('Component property value').fill('4.5rem');
  await studio.getByRole('button', { name: 'Apply property' }).click();
  await expect(mediumFab).toHaveCSS('height', '72px');
  await preview.screenshot({ path: testInfo.outputPath('fab-theme-studio.png') });
  await studio.getByRole('button', { name: 'Restore property' }).click();
  await expect(mediumFab).toHaveCSS('height', '56px');
  await studio.getByLabel('Component', { exact: true }).selectOption('Switch');
  await expect(preview.getByRole('heading', { name: 'Switch showcase' })).toBeVisible();
  const mediumSwitch = preview.getByRole('switch', { name: 'md switch', exact: true });
  const switchTrack = mediumSwitch.locator('xpath=following-sibling::*[@data-vf-switch-track]');
  await expect(switchTrack).toHaveCSS('width', '44px');
  await studio.getByLabel('Component theme property').selectOption('switch-track-width');
  await studio.getByLabel('Component property value').fill('64px');
  await studio.getByRole('button', { name: 'Apply property' }).click();
  await expect(switchTrack).toHaveCSS('width', '64px');
  await preview.screenshot({ path: testInfo.outputPath('switch-theme-studio.png') });
  await studio.getByRole('button', { name: 'Restore property' }).click();
  await expect(switchTrack).toHaveCSS('width', '44px');
  await studio.getByLabel('Component', { exact: true }).selectOption('Slider');
  await expect(preview.getByRole('heading', { name: 'Slider showcase' })).toBeVisible();
  await studio.getByLabel('Component theme property').selectOption('slider-track-size');
  await studio.getByLabel('Component property value').fill('12px');
  await studio.getByRole('button', { name: 'Apply property' }).click();
  await expect.poll(() => preview.evaluate(node => getComputedStyle(node).getPropertyValue('--vf-slider-track-size').trim())).toBe('12px');
  await studio.getByRole('button', { name: 'Restore property' }).click();
  await expect.poll(() => preview.evaluate(node => getComputedStyle(node).getPropertyValue('--vf-slider-track-size').trim())).not.toBe('12px');
  await studio.getByRole('radiogroup', { name: 'Builder preview scene' }).getByRole('radio', { name: 'Dashboard' }).check();
  await expect(preview.getByRole('heading', { name: 'Design with confidence' })).toBeVisible();
  await nav.getByRole('button', { name: 'Typography', exact: true }).click();
  await expect(studio.getByLabel('Base text size')).toHaveValue('1.125rem');
  await page.screenshot({ path: testInfo.outputPath('theme-studio-contextual-desktop.png'), fullPage: false });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await studio.getByRole('radiogroup', { name: 'Preview direction' }).getByRole('radio', { name: 'RTL' }).check();
  await expect(preview).toHaveAttribute('dir', 'rtl');
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: testInfo.outputPath('theme-studio-contextual-mobile.png'), fullPage: false });
});
