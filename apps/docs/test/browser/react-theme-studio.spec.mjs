import { test, expect } from '@playwright/test';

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
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('theme-builder-320.png'), fullPage: false });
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
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('theme-studio-desktop.png'), fullPage: true });
});


test('Theme Studio scoped size uses real component recipes without overriding explicit size', async ({ page }, testInfo) => {
  await page.goto('/next/react/foundations/theme-builder/');
  const studio = page.locator('[data-vf-docs-theme-builder]');
  await studio.getByRole('navigation', { name: 'Customize theme' }).getByRole('button', { name: 'Sizing & density', exact: true }).click();
  const preview = studio.locator('[data-vf-docs-theme-preview="light"]');
  const scope = preview.getByRole('region', { name: 'Scoped sizing example' });
  const specimen = scope.locator('[data-vf-docs-scoped-size-specimen]');
  const inherited = specimen.getByRole('button', { name: 'Inherited action' });
  const explicit = specimen.getByRole('button', { name: 'Explicit medium' });
  const readIndicator = () => specimen.getByRole('checkbox').evaluate(el => parseFloat(getComputedStyle(el, '::before').width));
  for (const [size, height, indicator] of [['sm', 32, 20], ['md', 40, 24], ['lg', 48, 28]]) {
    await scope.getByLabel('Scope size').selectOption(size);
    await expect(specimen).toHaveAttribute('data-vf-control-size', size);
    await expect(inherited).toHaveCSS('min-height', height + 'px');
    await expect(explicit).toHaveCSS('min-height', '40px');
    await expect(specimen.locator('input[data-vf-input]:not([data-vf-text-field-value])')).toHaveCSS('min-height', height + 'px');
    await expect(specimen.locator('select[data-vf-native-select]')).toHaveCSS('min-height', height + 'px');
    await expect(specimen.locator('[data-vf-select-trigger]')).toHaveCSS('min-height', (height - 2) + 'px');
    for (const field of await specimen.locator('[data-vf-text-field]').all()) {
      await expect(field.locator('[data-vf-text-field-value]')).toHaveCSS('min-height', (height - 2) + 'px');
    }
    await expect.poll(readIndicator).toBe(indicator);
    await expect(specimen.locator('[data-vf-switch-presentation]')).toHaveCSS('min-height', height + 'px');
  }
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await scope.screenshot({ path: testInfo.outputPath('theme-studio-scoped-size.png') });
  await scope.getByLabel('Scope size').selectOption('inherit');
  await expect(specimen).not.toHaveAttribute('data-vf-control-size');
  await expect(inherited).toHaveCSS('min-height', '40px');
});


test('Theme Studio generates applicable styling controls from owner contracts', async ({ page }, testInfo) => {
  await page.goto('/next/react/foundations/theme-builder/');
  const studio = page.locator('[data-vf-docs-theme-builder]');
  await studio.getByRole('navigation', { name: 'Customize theme' }).getByRole('button', { name: 'Components', exact: true }).click();
  const component = studio.getByLabel('Component', { exact: true });
  const property = studio.getByLabel('Component theme property', { exact: true });
  const value = studio.getByLabel('Component property value', { exact: true });
  const light = studio.locator('[data-vf-docs-theme-preview="light"]');
  const dark = studio.locator('[data-vf-docs-theme-preview="dark"]');
  const source = studio.locator('[data-vf-docs-theme-property-source]');
  await component.selectOption('Button');
  await expect(source).toHaveAttribute('data-vf-docs-theme-property-source','catalog');
  await expect(property.locator('option[value="control-radius"]')).toHaveCount(1);
  await property.selectOption('control-radius');
  await value.fill('14px');
  await studio.getByRole('button', {name:'Apply property',exact:true}).click();
  await expect(light.getByRole('button',{name:'sm',exact:true})).toHaveCSS('border-top-left-radius','14px');
  await expect(dark.getByRole('button',{name:'sm',exact:true})).not.toHaveCSS('border-top-left-radius','14px');
  await property.selectOption('control-font-weight');
  await value.fill('700');
  await studio.getByRole('button', {name:'Apply property',exact:true}).click();
  await expect(light.getByRole('button',{name:'md',exact:true})).toHaveCSS('font-weight','700');
  await property.selectOption('color-accent-background');
  await value.fill('#123456');
  await studio.getByRole('button', {name:'Apply property',exact:true}).click();
  await expect(light.getByRole('button',{name:'md',exact:true})).toHaveCSS('background-color','rgb(18, 52, 86)');
  await component.selectOption('Input');
  await expect(property.locator('option[value="text-field-radius"]')).toHaveCount(0);
  await property.selectOption('editor-radius');
  await value.fill('18px');
  await studio.getByRole('button', {name:'Apply property',exact:true}).click();
  await expect(light.getByRole('textbox',{name:'outlined Input',exact:true})).toHaveCSS('border-top-left-radius','18px');
  await component.selectOption('Checkbox');
  await expect(property.locator('option[value="control-height-md"]')).toHaveCount(0);
  await expect(property.locator('option[value="control-radius"]')).toHaveCount(0);
  await property.selectOption('space-lg');
  await value.fill('28px');
  await studio.getByRole('button', {name:'Apply property',exact:true}).click();
  const checked = light.getByRole('checkbox',{name:'Selected',exact:true});
  await expect.poll(()=>checked.evaluate(el=>getComputedStyle(el,'::before').width)).toBe('28px');
  await expect(checked).toHaveCSS('min-height','28px');
  await studio.getByRole('button', {name:'Restore property',exact:true}).click();
  await expect.poll(()=>checked.evaluate(el=>getComputedStyle(el,'::before').width)).toBe('24px');
  await component.selectOption('Tooltip');
  await expect(source).toHaveAttribute('data-vf-docs-theme-property-source','catalog');
  await component.selectOption('Button');
  await page.screenshot({ path: testInfo.outputPath('catalog-theme-properties.png'), fullPage:true });
});

test('Theme Studio projects specialized Switch and editor roles without conflating native attributes', async ({ page }, testInfo) => {
  await page.goto('/next/react/foundations/theme-builder/');
  const studio = page.locator('[data-vf-docs-theme-builder]');
  await studio.getByRole('navigation', { name: 'Customize theme' }).getByRole('button', { name: 'Components', exact: true }).click();
  const component = studio.getByLabel('Component', { exact: true });
  const property = studio.getByLabel('Component theme property', { exact: true });
  const value = studio.getByLabel('Component property value', { exact: true });
  const light = studio.locator('[data-vf-docs-theme-preview="light"]');
  const dark = studio.locator('[data-vf-docs-theme-preview="dark"]');
  const source = studio.locator('[data-vf-docs-theme-property-source]');
  async function apply(id, next) {
    await property.selectOption(id);
    await value.fill(next);
    await studio.getByRole('button', { name: 'Apply property', exact: true }).click();
  }
  await component.selectOption('Switch');
  await expect(source).toHaveAttribute('data-vf-docs-theme-property-source', 'catalog');
  await expect(property.locator('option[value="editor-radius"]')).toHaveCount(0);
  await apply('switch-track-width', '64px');
  const medium = preview => preview.locator('[data-vf-switch-presentation]').filter({ has: page.getByRole('switch', { name: 'md switch', exact: true }) }).locator('[data-vf-switch-track]');
  await expect(medium(light)).toHaveCSS('width', '64px');
  await expect(medium(dark)).not.toHaveCSS('width', '64px');
  await page.screenshot({ path: testInfo.outputPath('catalog-switch-properties.png'), fullPage: true });
  await component.selectOption('Textarea');
  await expect(source).toHaveAttribute('data-vf-docs-theme-property-source', 'catalog');
  await expect(property.locator('option[value="input-value-font"]')).toHaveCount(0);
  await expect(property.locator('option[value="textarea-value-font"]')).toHaveCount(1);
  await apply('editor-radius', '18px');
  await expect(light.getByRole('textbox', { name: 'outlined Textarea', exact: true })).toHaveCSS('border-top-left-radius', '18px');
  await component.selectOption('NativeSelect');
  await expect(source).toHaveAttribute('data-vf-docs-theme-property-source', 'catalog');
  await expect(property.locator('option[value="editor-placeholder-font"]')).toHaveCount(0);
  await expect(light.getByRole('combobox', { name: 'outlined native selection', exact: true })).toHaveCSS('border-top-left-radius', '18px');
  await expect(dark.getByRole('combobox', { name: 'outlined native selection', exact: true })).not.toHaveCSS('border-top-left-radius', '18px');
  await page.screenshot({ path: testInfo.outputPath('catalog-native-editor-properties.png'), fullPage: true });
});


test('Theme Studio separates collection popup and editor roles from native select', async ({ page }, testInfo) => {
  await page.goto('/next/react/foundations/theme-builder/');
  const studio = page.locator('[data-vf-docs-theme-builder]');
  await studio.getByRole('navigation', { name: 'Customize theme' }).getByRole('button', { name: 'Components', exact: true }).click();
  const component = studio.getByLabel('Component', { exact: true });
  const property = studio.getByLabel('Component theme property', { exact: true });
  const value = studio.getByLabel('Component property value', { exact: true });
  const light = studio.locator('[data-vf-docs-theme-preview="light"]');
  const dark = studio.locator('[data-vf-docs-theme-preview="dark"]');
  const source = studio.locator('[data-vf-docs-theme-property-source]');
  async function apply(id, next) {
    await property.selectOption(id);
    await value.fill(next);
    await studio.getByRole('button', { name: 'Apply property', exact: true }).click();
  }
  await component.selectOption('Select');
  await expect(source).toHaveAttribute('data-vf-docs-theme-property-source', 'catalog');
  await expect(property.locator('option[value="text-field-radius"]')).toHaveCount(0);
  await expect(property.locator('option[value="shadow-popover"]')).toHaveCount(1);
  await apply('editor-radius', '18px');
  const control = preview => preview.locator('[data-vf-select-control][data-vf-editor-variant="outlined"]');
  await expect(control(light)).toHaveCSS('border-top-left-radius', '18px');
  await expect(control(dark)).not.toHaveCSS('border-top-left-radius', '18px');
  await apply('color-accent-subtle', '#ddeeff');
  await control(light).locator('[data-vf-select-trigger]').click();
  const popup = light.locator('[data-vf-select-content]:popover-open');
  await expect(popup).toBeVisible();
  await expect(popup.locator('[data-vf-select-option][aria-selected="true"]')).toHaveCSS('background-color', 'rgb(221, 238, 255)');
  await page.screenshot({ path: testInfo.outputPath('catalog-select-popup-properties.png'), fullPage: true });
  await page.keyboard.press('Escape');
  await component.selectOption('Autocomplete');
  await expect(source).toHaveAttribute('data-vf-docs-theme-property-source', 'catalog');
  await expect(property.locator('option[value="input-value-font"]')).toHaveCount(1);
  await expect(property.locator('option[value="shadow-popover"]')).toHaveCount(1);
  await apply('text-field-radius', '22px');
  const editor = preview => preview.locator('[data-vf-combobox-field]').filter({ has: page.getByRole('combobox', { name: 'outlined autocomplete', exact: true }) }).locator('[data-vf-text-field-control]');
  await expect(editor(light)).toHaveCSS('border-top-left-radius', '22px');
  await expect(editor(dark)).not.toHaveCSS('border-top-left-radius', '22px');
  await page.screenshot({ path: testInfo.outputPath('catalog-autocomplete-properties.png'), fullPage: true });
  await component.selectOption('NativeSelect');
  await expect(source).toHaveAttribute('data-vf-docs-theme-property-source', 'catalog');
  await expect(property.locator('option[value="shadow-popover"]')).toHaveCount(0);
});


test('Theme Studio keeps numeric editor, range and rating geometry separate', async ({ page }, testInfo) => {
  await page.goto('/next/react/foundations/theme-builder/');
  const studio = page.locator('[data-vf-docs-theme-builder]');
  await studio.getByRole('navigation', { name: 'Customize theme' }).getByRole('button', { name: 'Components', exact: true }).click();
  const component = studio.getByLabel('Component', { exact: true });
  const property = studio.getByLabel('Component theme property', { exact: true });
  const value = studio.getByLabel('Component property value', { exact: true });
  const light = studio.locator('[data-vf-docs-theme-preview="light"]');
  const dark = studio.locator('[data-vf-docs-theme-preview="dark"]');
  const source = studio.locator('[data-vf-docs-theme-property-source]');
  async function apply(id, next) {
    await property.selectOption(id);
    await value.fill(next);
    await studio.getByRole('button', { name: 'Apply property', exact: true }).click();
  }
  await component.selectOption('NumberField');
  await expect(source).toHaveAttribute('data-vf-docs-theme-property-source', 'catalog');
  await apply('text-field-radius', '22px');
  const frame = preview => preview.locator('[data-vf-number-field-layout="horizontal"] [data-vf-text-field-control]');
  await expect(frame(light)).toHaveCSS('border-top-left-radius', '22px');
  await expect(frame(dark)).not.toHaveCSS('border-top-left-radius', '22px');
  await light.getByRole('button', { name: 'Increase outlined field', exact: true }).click();
  await expect(light.getByRole('spinbutton', { name: 'outlined field', exact: true })).toHaveValue('3');
  await page.screenshot({ path: testInfo.outputPath('catalog-number-field-properties.png'), fullPage: true });
  await component.selectOption('Slider');
  await expect(source).toHaveAttribute('data-vf-docs-theme-property-source', 'catalog');
  await expect(property.locator('option[value="rating-gap"]')).toHaveCount(0);
  await apply('slider-thumb-size', '24px');
  const medium = preview => preview.locator('input[data-vf-slider][data-vf-size="md"]');
  await expect(medium(light)).toHaveAttribute('data-vf-slider-enhanced', '');
  await expect.poll(() => medium(light).evaluate(el => getComputedStyle(el).getPropertyValue('--_vf-slider-thumb').trim())).toBe('24px');
  await expect.poll(() => medium(dark).evaluate(el => getComputedStyle(el).getPropertyValue('--_vf-slider-thumb').trim())).not.toBe('24px');
  await expect(medium(light)).toHaveCSS('height', '40px');
  await page.screenshot({ path: testInfo.outputPath('catalog-slider-properties.png'), fullPage: true });
  await component.selectOption('Rating');
  await expect(source).toHaveAttribute('data-vf-docs-theme-property-source', 'catalog');
  await expect(property.locator('option[value="control-height-md"]')).toHaveCount(0);
  await expect(property.locator('option[value="slider-thumb-size"]')).toHaveCount(0);
  await apply('rating-gap', '8px');
  const stars = preview => preview.locator('[data-vf-rating-root][data-vf-rating-enhanced][data-vf-size="md"]').filter({ has: page.getByRole('radio', { name: '3', exact: true }) }).first();
  await expect(stars(light)).toHaveCSS('gap', '8px');
  await expect(stars(dark)).not.toHaveCSS('gap', '8px');
  await expect(stars(light).locator('[data-vf-rating-star]').first()).toHaveCSS('width', '32px');
  await page.screenshot({ path: testInfo.outputPath('catalog-rating-properties.png'), fullPage: true });
});


test('Theme Studio separates overlay, progress, placeholder and loading indicator roles', async ({ page }, testInfo) => {
  await page.goto('/next/react/foundations/theme-builder/');
  const studio = page.locator('[data-vf-docs-theme-builder]');
  await studio.getByRole('navigation', { name: 'Customize theme' }).getByRole('button', { name: 'Components', exact: true }).click();
  const component = studio.getByLabel('Component', { exact: true });
  const property = studio.getByLabel('Component theme property', { exact: true });
  const value = studio.getByLabel('Component property value', { exact: true });
  const light = studio.locator('[data-vf-docs-theme-preview="light"]');
  const dark = studio.locator('[data-vf-docs-theme-preview="dark"]');
  const source = studio.locator('[data-vf-docs-theme-property-source]');
  async function choose(name, id, next) {
    await component.selectOption(name);
    await expect(source).toHaveAttribute('data-vf-docs-theme-property-source', 'catalog');
    await property.selectOption(id);
    await value.fill(next);
    await studio.getByRole('button', { name: 'Apply property', exact: true }).click();
  }
  await choose('Tooltip', 'tooltip-background', '#123456');
  await expect(property.locator('option[value="control-height-md"]')).toHaveCount(0);
  await light.getByRole('button', { name: 'Focus or hover for help', exact: true }).hover();
  const tooltip = light.locator('[data-vf-tooltip-content]:popover-open');
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toHaveCSS('background-color', 'rgb(18, 52, 86)');
  await page.screenshot({ path: testInfo.outputPath('catalog-tooltip-properties.png'), fullPage: true });
  await page.keyboard.press('Escape');
  await choose('Progress', 'progress-size', '20px');
  await expect(property.locator('option[value="loading-indicator-size"]')).toHaveCount(0);
  await expect(light.getByRole('progressbar', { name: 'Progress 25%', exact: true })).toHaveCSS('height', '20px');
  await expect(dark.getByRole('progressbar', { name: 'Progress 25%', exact: true })).not.toHaveCSS('height', '20px');
  await page.screenshot({ path: testInfo.outputPath('catalog-progress-properties.png'), fullPage: true });
  await component.selectOption('Skeleton');
  const block = preview => preview.locator('[data-vf-skeleton-shape="block"]');
  const darkRadius = await block(dark).evaluate(el => getComputedStyle(el).borderTopLeftRadius);
  const radius = darkRadius === '21px' ? '23px' : '21px';
  await choose('Skeleton', 'skeleton-radius', radius);
  await expect(block(light)).toHaveCSS('border-top-left-radius', radius);
  await expect(block(dark)).toHaveCSS('border-top-left-radius', darkRadius);
  await expect(light.locator('[data-vf-skeleton-shape="circle"]')).toHaveCSS('border-top-left-radius', '50%');
  await page.screenshot({ path: testInfo.outputPath('catalog-skeleton-properties.png'), fullPage: true });
  await choose('Loading', 'loading-indicator-size', '32px');
  const spinner = preview => preview.locator('[data-vf-loading-indicator][data-vf-loading-variant="spinner"]');
  await expect(spinner(light)).toHaveCSS('width', '32px');
  await expect(spinner(dark)).not.toHaveCSS('width', '32px');
  await expect(property.locator('option[value="skeleton-radius"]')).toHaveCount(0);
  await expect(property.locator('option[value="progress-size"]')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('catalog-loading-properties.png'), fullPage: true });
});


test('Theme Studio distinguishes FAB presentation from Button and navigation destination geometry', async ({ page }, testInfo) => {
  await page.goto('/next/react/foundations/theme-builder/');
  const studio = page.locator('[data-vf-docs-theme-builder]');
  await studio.getByRole('navigation', { name: 'Customize theme' }).getByRole('button', { name: 'Components', exact: true }).click();
  const component = studio.getByLabel('Component', { exact: true });
  const property = studio.getByLabel('Component theme property', { exact: true });
  const value = studio.getByLabel('Component property value', { exact: true });
  const light = studio.locator('[data-vf-docs-theme-preview="light"]');
  const dark = studio.locator('[data-vf-docs-theme-preview="dark"]');
  const source = studio.locator('[data-vf-docs-theme-property-source]');
  async function apply(id, next) {
    await property.selectOption(id);
    await value.fill(next);
    await studio.getByRole('button', { name: 'Apply property', exact: true }).click();
  }
  await component.selectOption('FAB');
  await expect(source).toHaveAttribute('data-vf-docs-theme-property-source', 'catalog');
  await expect(property.locator('option[value="control-height-md"]')).toHaveCount(0);
  const fab = preview => preview.getByRole('button', { name: 'md bookmark', exact: true });
  const darkHeight = await fab(dark).evaluate(el => getComputedStyle(el).minHeight);
  const height = darkHeight === '72px' ? '76px' : '72px';
  await apply('fab-height-md', height);
  await expect(fab(light)).toHaveCSS('min-height', height);
  await expect(fab(dark)).toHaveCSS('min-height', darkHeight);
  await page.screenshot({ path: testInfo.outputPath('catalog-fab-properties.png'), fullPage: true });
  await component.selectOption('Button');
  await expect(property.locator('option[value="fab-height-md"]')).toHaveCount(0);
  await component.selectOption('SideNav');
  await expect(source).toHaveAttribute('data-vf-docs-theme-property-source', 'catalog');
  await expect(property.locator('option[value="fab-height-md"]')).toHaveCount(0);
  const destination = preview => preview.getByRole('link', { name: 'Overview', exact: true });
  const darkNavHeight = await destination(dark).evaluate(el => getComputedStyle(el).minHeight);
  const navHeight = darkNavHeight === '60px' ? '64px' : '60px';
  await apply('navigation-item-height', navHeight);
  await expect(destination(light)).toHaveCSS('min-height', navHeight);
  await expect(destination(dark)).toHaveCSS('min-height', darkNavHeight);
  await expect(destination(light)).toHaveAttribute('aria-current', 'page');
  await page.screenshot({ path: testInfo.outputPath('catalog-side-nav-properties.png'), fullPage: true });
});
