import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../tooling/testing/accessibility.mjs';

// SegmentedControl uses a visually hidden native radio. Click its real visible label,
 // then assert native checked state; standard radios retain the ordinary check action.
async function chooseConfigurationRadio(scope, name) {
  const radio = scope.getByRole('radio', { name, exact: true });
  const label = radio.locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]');
  if (await label.count()) {
    await label.click();
    await expect(radio).toBeChecked();
  } else await radio.check();
}

test('Button playground keeps configuration, interaction and generated usage synchronized', async ({ page }) => {
  await page.goto('/next/react/components/button/');
  const playground = page.locator('[data-vf-docs-component-playground="Button"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'Button preview' });
  const button = preview.getByRole('button', { name: 'Save changes' });
  const code = playground.getByRole('region', { name: 'Generated React usage' });
  await playground.getByRole('radio', { name: 'secondary', exact: true }).check();
  await playground.getByRole('radio', { name: 'lg', exact: true }).check();
  await expect(button).toHaveAttribute('data-vf-variant', 'secondary');
  await expect(button).toHaveAttribute('data-vf-size', 'lg');
  await expect(code).toContainText('variant="secondary"');
  await button.focus();
  await button.press('Space');
  await expect(preview.getByRole('status')).toHaveText('Activations: 1');
  await playground.getByRole('button', { name: 'Busy and disabled' }).click();
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute('aria-busy', 'true');
  await playground.getByRole('button', { name: 'Reset playground' }).click();
  await expect(button).toBeEnabled();
  await expect(code).not.toContainText(/<Button[^>]*\bvariant=/);
  await expect(preview.getByRole('status')).toBeEmpty();
});

test('Checkbox and Radio playground previews update configuration and source', async ({ page }) => {
  await page.goto('/next/react/components/checkbox/');
  const checkbox = page.locator('[data-vf-docs-component-playground="Checkbox"]');
  await checkbox.getByRole('tab', { name: 'All properties' }).click();
  const preview = checkbox.getByRole('region', { name: 'Checkbox preview' });
  await checkbox.getByRole('radio', { name: 'sm', exact: true }).check();
  await expect(preview.getByRole('checkbox')).toHaveAttribute('data-vf-size', 'sm');
  await expect(checkbox.getByRole('region', { name: 'Generated React usage' })).toContainText('size="sm"');
  await checkbox.getByRole('radio', { name: 'lg', exact: true }).check();
  await expect(preview.getByRole('checkbox')).toHaveCSS('width', '28px');
  await checkbox.getByRole('radio', { name: 'mixed', exact: true }).check();
  await expect(preview.getByRole('checkbox')).toHaveJSProperty('indeterminate', true);
  await preview.getByRole('checkbox').click();
  await expect(checkbox.getByRole('radio', { name: 'checked', exact: true })).toBeChecked();
  await expect(checkbox.getByRole('region', { name: 'Generated React usage' })).toContainText('defaultChecked');

  await page.goto('/next/react/components/radio/');
  const radio = page.locator('[data-vf-docs-component-playground="Radio"]');
  await radio.getByRole('tab', { name: 'All properties' }).click();
  const radioPreview = radio.getByRole('region', { name: 'Radio preview' });
  await radioPreview.getByRole('radio', { name: 'Standard' }).focus();
  await radioPreview.getByRole('radio', { name: 'Standard' }).press('ArrowRight');
  await expect(radioPreview.getByRole('radio', { name: 'Express' })).toBeChecked();
  await expect(radio.getByRole('region', { name: 'Generated React usage' })).toContainText('<Radio name="delivery" value="express" defaultChecked');
});

test('Playground preserves source and reflows at narrow widths with clipboard denied', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: () => Promise.reject(new Error('denied')),
    } });
  });
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto('/next/react/components/button/');
  const playground = page.locator('[data-vf-docs-component-playground="Button"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  await expect(playground.getByRole('button', { name: 'Copy code' })).toBeEnabled();
  await playground.screenshot({ path: testInfo.outputPath('playground-mobile-light.png') });
  await page.evaluate(() => { document.documentElement.dataset.vfTheme = 'dark'; });
  await playground.screenshot({ path: testInfo.outputPath('playground-mobile-dark.png') });
  await playground.getByRole('button', { name: 'Copy code' }).click();
  await expect(playground.getByRole('region', { name: 'Generated React usage' }).locator('pre')).toBeFocused();
  await expect(playground.getByText('Source selected. Use your device copy command.')).toBeVisible();
  await expect(playground).toBeVisible();
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await playground.screenshot({ path: testInfo.outputPath('playground-mobile-copy-fallback.png') });
});

test('Playground desktop and accessibility adaptations', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/button/');
  const playground = page.locator('[data-vf-docs-component-playground="Button"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  await expect(playground.getByRole('radio', { name: 'secondary' })).toBeEnabled();
  await playground.screenshot({ path: testInfo.outputPath('playground-desktop-light.png') });
  await page.evaluate(() => { document.documentElement.dataset.vfTheme = 'dark'; });
  await playground.screenshot({ path: testInfo.outputPath('playground-desktop-dark.png') });
  await expectNoAxeViolations(page, {
    include: '[data-vf-docs-component-playground="Button"]',
    tags: ['wcag2a', 'wcag2aa', 'wcag21aa'],
  });
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; document.documentElement.dataset.vfDensity = 'compact'; });
  await playground.getByRole('radio', { name: 'ghost' }).check();
  await expect(playground.getByRole('region', { name: 'Button preview' }).getByRole('button'))
    .toHaveAttribute('data-vf-variant', 'ghost');
  await playground.screenshot({ path: testInfo.outputPath('playground-rtl-forced-colors.png') });
});

test('Avatar and Badge conditionally expose valid controls and generate actual public usage', async ({ page }) => {
  await page.goto('/next/react/components/avatar/');
  const avatar = page.locator('[data-vf-docs-component-playground="Avatar"]');
  await avatar.getByRole('tab', { name: 'All properties' }).click();
  await avatar.getByRole('radio', { name: 'icon', exact: true }).check();
  await expect(avatar.getByRole('textbox', { name: 'Custom initials' })).toBeDisabled();
  await expect(avatar.getByRole('region', { name: 'Avatar preview' }).locator('[data-vf-avatar]'))
    .toHaveAttribute('data-vf-avatar-appearance', 'icon');
  await expect(avatar.getByRole('region', { name: 'Generated React usage' })).toContainText('icon={<Icon icon={userIcon} />}');
  await page.goto('/next/react/components/badge/');
  const badge = page.locator('[data-vf-docs-component-playground="Badge"]');
  await badge.getByRole('tab', { name: 'All properties' }).click();
  await badge.getByRole('spinbutton', { name: 'Count', exact: true }).fill('127');
  const preview = badge.getByRole('region', { name: 'Badge preview' });
  await expect(preview.locator('[data-vf-badge-indicator]')).toHaveText('99+');
  await expect(preview.getByRole('button', { name: 'Inbox, 127 unread messages' })).toBeVisible();
  await badge.getByRole('radio', { name: 'dot', exact: true }).check();
  await expect(badge.getByRole('spinbutton', { name: 'Count', exact: true })).toBeDisabled();
  await expect(badge.getByRole('region', { name: 'Generated React usage' })).not.toContainText('badgeContent');
});

test('Chip guide uses the shared playground, with valid source and removal focus', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/chip/');
  const playground = page.locator('[data-vf-docs-component-playground="Chip"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'Chip preview' });
  await playground.getByRole('radio', { name: 'selectable' }).check();
  await playground.getByRole('checkbox', { name: 'Deletable' }).check();
  await playground.getByRole('checkbox', { name: 'Custom delete icon' }).check();
  await preview.getByRole('button', { name: 'Engineering', exact: true }).click();
  await expect(playground.getByRole('checkbox', { name: 'Selected' })).toBeChecked();
  await expect(playground.getByRole('region', { name: 'Generated React usage' })).toContainText('defaultSelected');
  await preview.getByRole('button', { name: 'Remove Engineering' }).click();
  await expect(preview.getByRole('button', { name: 'Restore' })).toBeFocused();
  await playground.getByRole('button', { name: 'Reset playground' }).click();
  await expect(preview.locator('[data-vf-chip]')).toBeVisible();
  await expect(playground.getByRole('checkbox', { name: 'Custom delete icon' })).toBeDisabled();
  await playground.screenshot({ path: testInfo.outputPath('chip-shared-playground-desktop.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await playground.screenshot({ path: testInfo.outputPath('chip-shared-playground-mobile.png') });
});

test('Chip shared playground covers old link, artwork, custom removal, wrapping and reset scenarios', async ({ page }) => {
  await page.goto('/next/react/components/chip/');
  const playground = page.locator('[data-vf-docs-component-playground="Chip"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'Chip preview' });
  const source = playground.getByRole('region', { name: 'Generated React usage' });
  await playground.getByRole('textbox', { name: 'Label' }).fill('Frontend');
  await playground.getByRole('radio', { name: 'link', exact: true }).check();
  await playground.getByRole('radio', { name: 'outlined', exact: true }).check();
  await playground.getByRole('combobox', { name: 'Tone' }).selectOption('success');
  await expect(preview.locator('[data-vf-chip]')).toHaveAttribute('data-vf-chip-tone', 'success');
  await playground.getByRole('combobox', { name: 'Tone' }).selectOption('danger');
  await playground.getByRole('radio', { name: 'lg', exact: true }).check();
  await playground.getByRole('radio', { name: 'avatar', exact: true }).check();
  await playground.getByRole('checkbox', { name: 'Deletable' }).check();
  await playground.getByRole('checkbox', { name: 'Custom delete icon' }).check();
  await playground.getByRole('checkbox', { name: 'Multiline' }).check();
  const chip = preview.locator('[data-vf-chip]');
  await expect(chip).toHaveAttribute('data-vf-chip-tone', 'danger');
  await expect(chip).toHaveAttribute('data-vf-chip-variant', 'outlined');
  await expect(chip).toHaveAttribute('data-vf-chip-size', 'lg');
  await expect(chip).toHaveAttribute('data-vf-chip-wrap', '');
  await expect(chip.locator('[data-vf-avatar]')).toBeVisible();
  await expect(chip.locator('[data-vf-chip-remove] [data-vf-icon]')).toBeVisible();
  await expect(source).toContainText('href="#chip-destination"');
  await expect(source).toContainText('removeIcon={<Icon icon={trashIcon}');
  await playground.getByRole('checkbox', { name: 'Disabled' }).check();
  await expect(preview.getByRole('link', { name: 'Frontend' })).toHaveAttribute('aria-disabled', 'true');
  await playground.getByRole('button', { name: 'Reset playground' }).click();
  await expect(playground.getByRole('textbox', { name: 'Label' })).toHaveValue('Engineering');
  await expect(source).not.toContainText('onRemove=');
});
test('ToggleButton, Divider and List guides share the playground and public properties', async ({ page }) => {
  await page.goto('/next/react/components/toggle-button/');
  const toggle = page.locator('[data-vf-docs-component-playground="ToggleButton"]');
  await toggle.getByRole('tab', { name: 'All properties' }).click();
  const togglePreview = toggle.getByRole('region', { name: 'ToggleButton preview' });
  await toggle.getByRole('checkbox', { name: 'Icon only' }).check();
  await togglePreview.getByRole('button', { name: 'Bookmark article' }).click();
  await expect(toggle.getByRole('checkbox', { name: 'Pressed' })).toBeChecked();
  await expect(togglePreview.getByRole('button', { name: 'Bookmark article' })).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle.getByRole('region', { name: 'Generated React usage' })).toContainText('useState(true)');
  await page.goto('/next/react/components/divider/');
  const divider = page.locator('[data-vf-docs-component-playground="Divider"]');
  await divider.getByRole('tab', { name: 'All properties' }).click();
  await divider.getByRole('radio', { name: 'vertical', exact: true }).check();
  await divider.getByRole('radio', { name: 'bottom-to-top', exact: true }).check();
  const line = divider.getByRole('region', { name: 'Divider preview' }).locator('[data-vf-divider]');
  await expect(line).toHaveAttribute('data-vf-divider-text-direction', 'bottom-to-top');
  await divider.getByRole('textbox', { name: 'Label' }).fill('');
  await expect(line).toHaveAttribute('aria-hidden', 'true');
  await expect(divider.getByRole('radio', { name: 'bottom-to-top' })).toBeDisabled();
  await page.goto('/next/react/components/list/');
  const list = page.locator('[data-vf-docs-component-playground="List"]');
  await list.getByRole('tab', { name: 'All properties' }).click();
  await list.getByRole('radio', { name: 'ol', exact: true }).check();
  await list.getByRole('radio', { name: 'divided', exact: true }).check();
  await list.getByRole('combobox', { name: 'Gutter' }).selectOption('lg');
  const listPreview = list.getByRole('region', { name: 'List preview' }).getByRole('list');
  await expect(listPreview).toHaveAttribute('data-vf-list-variant', 'divided');
  await expect(listPreview).toHaveAttribute('data-vf-list-gutter', 'lg');
  await expect(listPreview.locator('li')).toHaveCount(3);
  await expect(list.getByRole('region', { name: 'Generated React usage' })).toContainText('as="ol"');
});

test('Playground source is component-first, without preview-only scaffolding', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/button/');
  const button = page.locator('[data-vf-docs-component-playground="Button"]');
  await button.getByRole('tab', { name: 'All properties' }).click();
  const code = button.getByRole('region', { name: 'Generated React usage' });
  await expect(code).toContainText('bookmarkIcon');
  await button.getByRole('button', { name: 'Reset playground' }).click();
  await expect(code).toHaveText("import { Button } from '@vyrnforge/react/button'; <Button type=\"button\">Save changes</Button>");
  await expect(code).not.toContainText(/Flow|Text|useState|Activations/);
  await button.getByRole('radio', { name: 'secondary' }).check();
  await button.getByRole('radio', { name: 'lg' }).check();
  await expect(code).toContainText('<Button type="button" variant="secondary" size="lg">Save changes</Button>');
  await button.getByRole('radio', { name: 'icon only' }).check();
  await expect(code).toContainText('iconOnly');
  await expect(code).toContainText('aria-label="Save changes"');
  await expect(code).toContainText("import { bookmarkIcon } from '@vyrnforge/icons/bookmark';");
  await button.getByRole('button', { name: 'Reset playground' }).click();
  await expect(code).not.toContainText('bookmarkIcon');

  await page.goto('/next/react/components/chip/');
  const chip = page.locator('[data-vf-docs-component-playground="Chip"]');
  await chip.getByRole('tab', { name: 'All properties' }).click();
  const source = chip.getByRole('region', { name: 'Generated React usage' });
  await expect(source).toHaveText("import { Chip } from '@vyrnforge/react/chip'; <Chip>Engineering</Chip>");
  await chip.getByRole('radio', { name: 'selectable' }).check();
  await chip.getByRole('checkbox', { name: 'Selected' }).check();
  await chip.getByRole('checkbox', { name: 'Deletable' }).check();
  await expect(source).toContainText('defaultSelected');
  await expect(source).toContainText('onRemove={onRemove}');
  await expect(source).not.toContainText(/@vyrnforge\/react\/(?:layout|text)|Restore|Live preview|useEffect/);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await chip.screenshot({ path: testInfo.outputPath('chip-configured-desktop-light.png') });
  await page.evaluate(() => { document.documentElement.dataset.vfTheme = 'dark'; });
  await chip.screenshot({ path: testInfo.outputPath('chip-configured-desktop-dark.png') });
  await page.setViewportSize({ width: 320, height: 800 });
  await chip.screenshot({ path: testInfo.outputPath('chip-configured-mobile-dark.png') });
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});

test('Checkbox presentations preserve naming and label activation', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/checkbox/');
  const playground = page.locator('[data-vf-docs-component-playground="Checkbox"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'Checkbox preview' });
  const source = playground.getByRole('region', { name: 'Generated React usage' });
  const control = preview.getByRole('checkbox', { name: 'Include a gift receipt', exact: true });
  const presentation = async (value) => {
    const select = playground.getByRole('combobox', { name: 'Presentation' });
    if (await select.count()) await select.selectOption(value);
    else await playground.getByRole('radio', { name: value, exact: true }).check();
  };
  await presentation('standalone');
  await expect(control).toHaveAttribute('aria-label', 'Include a gift receipt');
  await expect(source).toContainText('aria-label=');
  await presentation('icon label');
  await expect(preview.locator('[data-vf-icon]')).toBeVisible();
  await preview.getByText('Include a gift receipt', { exact: true }).click();
  await expect(control).toBeChecked();
  await expect(source).toContainText('<Icon icon={tagIcon}');
  await expect(source).toContainText('<Text>Include a gift receipt</Text>');
  await expect(preview.locator('[data-vf-text]').filter({ hasText: 'Include a gift receipt' })).toBeVisible();
  await presentation('label and description');
  await expect(control).toHaveAccessibleDescription('A separate receipt without prices.');
  await preview.getByText('A separate receipt without prices.', { exact: true }).click();
  await expect(control).not.toBeChecked();
  await control.focus();
  await control.press('Space');
  await expect(control).toBeChecked();
  await expect(source).toContainText('aria-describedby={descriptionId}');
  await expect(preview.locator('span[data-vf-flow][data-vf-flow-gap="xs"]')).toHaveCSS('display', 'flex');
  await expect(source).not.toContainText('display: "grid"');
  await playground.screenshot({ path: testInfo.outputPath('checkbox-composed-label.png') });
});

test('TextField playground uses native public components and focused import-only source', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/text-field/');
  const playground = page.locator('[data-vf-docs-component-playground="TextField"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'TextField preview' });
  const source = playground.getByRole('region', { name: 'Generated React usage' });
  await expect(preview.getByRole('textbox', { name: 'Display name' })).toBeVisible();
  await playground.getByRole('button', { name: 'Invalid', exact: true }).click();
  await expect(preview.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  await expect(source).toContainText('error="Choose a different display name."');
  await playground.getByRole('checkbox', { name: 'Multiline', exact: true }).check();
  await expect(preview.locator('textarea[data-vf-textarea]')).toBeVisible();
  await expect(source).toContainText('multiline');
  await expect(source).not.toContainText(/styles\/|useState|<Flow/);
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const theme of ['light', 'dark']) {
      await page.evaluate(theme => { document.documentElement.dataset.vfTheme = theme; }, theme);
      await playground.screenshot({ path: testInfo.outputPath('text-field-playground-' + width + '-' + theme + '.png') });
    }
  }
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  await playground.screenshot({ path: testInfo.outputPath('text-field-playground-rtl-forced.png') });
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});

test('TextField playground switches the real public component between visibly distinct variants', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/next/react/components/text-field/');
  const playground = page.locator('[data-vf-docs-component-playground="TextField"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'TextField preview' });
  const source = playground.getByRole('region', { name: 'Generated React usage' });
  const root = preview.locator('[data-vf-text-field]');
  const shell = root.locator('[data-vf-text-field-control]');
  const editor = preview.getByRole('textbox', { name: 'Display name' });
  for (const theme of ['light', 'dark']) {
    await page.locator('#vf-react-theme').selectOption(theme);
    await expect(page.locator('html')).toHaveAttribute('data-vf-theme', theme);
    await playground.getByRole('radiogroup', { name: 'Variant', exact: true }).getByText('filled', { exact: true }).click();
    await expect(playground.getByRole('radio', { name: 'filled', exact: true })).toBeChecked();
    await expect(root).toHaveAttribute('data-vf-text-field-variant', 'filled');
    await expect(source).toContainText('variant="filled"');
    await expect(shell).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(shell).not.toHaveCSS('border-top-left-radius', '0px');
    await expect(editor).toHaveCSS('padding-inline-start', '12px');
    await editor.fill('Ada');
    await editor.blur();
    await preview.screenshot({ path: testInfo.outputPath('text-field-playground-filled-' + theme + '.png') });
    // SegmentedControl's visible label is the pointer target; its native radio is visually hidden.
    await playground.getByRole('radiogroup', { name: 'Variant', exact: true }).getByText('underlined', { exact: true }).click();
    await expect(playground.getByRole('radio', { name: 'underlined', exact: true })).toBeChecked();
    await expect(root).toHaveAttribute('data-vf-text-field-variant', 'underlined');
    await expect(source).toContainText('variant="underlined"');
    await expect(shell).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(shell).toHaveCSS('border-top-left-radius', '0px');
    await expect(editor).toHaveCSS('padding-inline-start', '4px');
    await expect(editor).toHaveValue('Ada');
    await preview.screenshot({ path: testInfo.outputPath('text-field-playground-underlined-' + theme + '.png') });
    await expect(source).toContainText('@vyrnforge/react/text-field');
    await expect(source).not.toContainText(/styles\//);
  }
});


test('Radio playground uses centered shared artwork and composed public label source', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/next/react/components/radio/');
  const playground = page.locator('[data-vf-docs-component-playground="Radio"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'Radio preview' });
  const source = playground.getByRole('region', { name: 'Generated React usage' });
  const standard = preview.getByRole('radio', { name: 'Standard', exact: true });
  await expect(standard).toBeChecked();
  await expect(standard).toHaveCSS('align-items', 'center');
  await expect(standard).toHaveCSS('justify-items', 'center');
  const dimensions = await standard.evaluate(element => ({ target: element.getBoundingClientRect().width,
    dot: parseFloat(getComputedStyle(element, '::after').width) }));
  expect(dimensions.dot).toBeCloseTo(dimensions.target / 2, 1);
  await expect(source).toContainText('<Flow as="label"');
  await expect(source).toContainText('<Text>Standard</Text>');
  await preview.getByText('Express', { exact: true }).click();
  await expect(preview.getByRole('radio', { name: 'Express', exact: true })).toBeChecked();
  await playground.getByRole('radio', { name: 'sm', exact: true }).check();
  await expect(standard).toHaveAttribute('data-vf-size', 'sm');
  await expect(standard).toHaveCSS('width', '24px');
  await expect(source).toContainText('size="sm"');
  await playground.getByRole('radio', { name: 'lg', exact: true }).check();
  await expect(standard).toHaveCSS('width', '28px');
  await playground.getByRole('radio', { name: 'none', exact: true }).check();
  await expect(preview.getByRole('radio', { name: 'Express', exact: true })).not.toBeChecked();
  await playground.getByRole('radio', { name: 'label and description', exact: true }).check();
  await expect(standard).toHaveAccessibleDescription('Arrives in 3–5 days.');
  await playground.getByRole('checkbox', { name: 'Invalid', exact: true }).check();
  await expect(standard).toHaveAttribute('aria-invalid', 'true');
  await playground.getByRole('radio', { name: 'horizontal', exact: true }).check();
  await expect(source).toContainText('direction="inline"');
  await playground.screenshot({ path: testInfo.outputPath('radio-centered-playground.png') });
});


for (const name of ['Input', 'Textarea']) {
  test(name + ' playground preserves native editing across distinct appearances', async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/next/react/components/' + name.toLowerCase() + '/');
    const playground = page.locator('[data-vf-docs-component-playground="' + name + '"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
    const preview = playground.getByRole('region', { name: name + ' preview' });
    const source = playground.getByRole('region', { name: 'Generated React usage' });
    const editor = preview.getByRole('textbox');
    await editor.fill('Native value');
    await playground.getByRole('radio', { name: 'filled', exact: true }).check();
    await expect(editor).toHaveAttribute('data-vf-editor-variant', 'filled');
    await expect(editor).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await editor.fill('');
    for (const theme of ['light', 'dark']) {
      await page.locator('html').evaluate((el, value) => { el.dataset.vfTheme = value; }, theme);
      const contrast = await editor.evaluate(el => {
        const style = getComputedStyle(el);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d');
        const luminance = color => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 1, 1);
          return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3)
            .map(c => c / 255).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
            .reduce((sum, c, index) => sum + c * [0.2126, 0.7152, 0.0722][index], 0);
        };
        const a = luminance(style.backgroundColor);
        const b = luminance(getComputedStyle(el, '::placeholder').color);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      });
      expect(contrast).toBeGreaterThanOrEqual(4.5);
      await preview.screenshot({ path: testInfo.outputPath(name.toLowerCase() + '-filled-' + theme + '.png') });
    }
    await editor.fill('Native value');
    await playground.getByRole('radio', { name: 'underlined', exact: true }).check();
    await expect(editor).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await playground.getByRole('radio', { name: 'unstyled', exact: true }).check();
    await expect(editor).toHaveCSS('border-top-width', '0px');
    await expect(editor).toHaveCSS('padding-left', '0px');
    await expect(editor).toHaveValue('Native value');
    await expect(source).toContainText('variant="unstyled"');
    await expect(source).toContainText('@vyrnforge/react/' + name.toLowerCase());
    await expect(source).not.toContainText(/styles\//);
    if (name === 'Textarea') {
      await playground.getByRole('checkbox', { name: 'Autosize', exact: true }).check();
      await expect(editor).toHaveAttribute('data-vf-textarea-autosize', '');
      if (await editor.evaluate(() => CSS.supports('field-sizing', 'content'))) {
        await editor.fill('Short');
        const short = await editor.evaluate(el => el.clientHeight);
        const shortWidth = await editor.evaluate(el => el.getBoundingClientRect().width);
        expect(shortWidth).toBeGreaterThan(100);
        await editor.fill(Array(14).fill('A line').join('\n'));
        await expect.poll(() => editor.evaluate(el => el.clientHeight)).toBeGreaterThan(short);
        expect(await editor.evaluate(el => el.getBoundingClientRect().width)).toBeCloseTo(shortWidth, 0);
        expect(await editor.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
        await editor.fill('Short');
        await expect.poll(() => editor.evaluate(el => el.clientHeight)).toBe(short);
      }
    }
    await playground.getByRole('radio', { name: 'outlined', exact: true }).check();
    await playground.screenshot({ path: testInfo.outputPath(name.toLowerCase() + '-desktop.png') });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('html').evaluate(el => el.setAttribute('dir', 'rtl'));
    await page.emulateMedia({ forcedColors: 'active' });
    await editor.focus();
    await playground.screenshot({ path: testInfo.outputPath(name.toLowerCase() + '-mobile-rtl-forced-colors.png') });
  });
}

test('Slider guide uses the native control and synchronizes value, marks, labels and source', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/slider/');
  const playground = page.locator('[data-vf-docs-component-playground="Slider"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'Slider preview' });
  const control = preview.getByRole('slider', { name: 'Volume' });
  await expect(control).toHaveJSProperty('value', '50');
  await playground.getByRole('radiogroup', { name: 'Size', exact: true }).getByRole('radio', { name: 'lg', exact: true }).check();
  await expect(control).toHaveAttribute('data-vf-size', 'lg');
  await playground.getByRole('button', { name: 'Stepped with labels' }).click();
  await expect(preview.locator('[data-vf-slider-value]')).toHaveText('50');
  await control.press('ArrowRight');
  await expect(control).toHaveJSProperty('value', '75');
  await expect(preview.locator('[data-vf-slider-value]')).toHaveText('75');
  await expect(playground.getByRole('region', { name: 'Generated React usage' })).toContainText('defaultValue={75}');
  await expect(preview.locator('[data-vf-slider-mark]')).toHaveCount(3);
  await playground.screenshot({ path: testInfo.outputPath('slider-playground-horizontal.png') });
  await playground.getByRole('button', { name: 'Vertical volume' }).click();
  await expect(control).toHaveAttribute('aria-orientation', 'vertical');
  await control.hover();
  await expect(preview.locator('[data-vf-slider-value]')).toBeVisible();
  await playground.getByRole('region', { name: 'Generated React usage' }).hover();
  await control.focus();
  await control.press('ArrowUp');
  await expect.poll(() => control.evaluate(element => element.matches(':focus-visible'))).toBe(true);
  await expect(preview.locator('[data-vf-slider-value]')).toBeVisible();
  await expect(control).toHaveJSProperty('value', '51');
  await playground.getByRole('checkbox', { name: 'Controlled usage' }).check();
  await expect(playground.getByRole('region', { name: 'Generated React usage' })).toContainText('value={value}');
  await expect(playground.getByRole('region', { name: 'Generated React usage' })).toContainText('tooltip={{');
  await expect(playground.getByRole('region', { name: 'Generated React usage' })).not.toContainText('TooltipRoot');
  await expect(preview.locator('[data-vf-slider-value]')).toHaveAttribute('data-vf-arrow', '');
  await playground.screenshot({ path: testInfo.outputPath('slider-playground-vertical.png') });
});


test('TextField autosize alone selects Textarea and emits concise matching usage', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/text-field/');
  const playground = page.locator('[data-vf-docs-component-playground="TextField"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'TextField preview' });
  const source = playground.getByRole('region', { name: 'Generated React usage' });
  await expect(preview.locator('input[data-vf-input]')).toBeVisible();
  await preview.getByRole('textbox').fill('Keep this');
  await playground.getByRole('checkbox', { name: 'Autosize', exact: true }).check();
  const editor = preview.locator('textarea[data-vf-textarea]');
  await expect(editor).toHaveValue('Keep this');
  await expect(editor).toHaveAttribute('rows', '1');
  await expect(playground.getByRole('checkbox', { name: 'Multiline', exact: true })).not.toBeChecked();
  await expect(source).toContainText('autosize');
  await expect(source).toContainText('minRows={1}');
  await expect(source).not.toContainText(/multiline|rows=|styles\/|useState/);
  await editor.fill(Array(10).fill('A line').join('\n'));
  await editor.evaluate(el => { el.scrollTop = el.scrollHeight; });
  const label = preview.locator('[data-vf-text-field-label]');
  const bounds = await label.boundingBox();
  const editorBounds = await editor.boundingBox();
  expect(editorBounds.y).toBeGreaterThanOrEqual(bounds.y + bounds.height - 1);
  for (const theme of ['light', 'dark']) {
    await page.locator('#vf-react-theme').selectOption(theme);
    await preview.screenshot({ path: testInfo.outputPath('auto-field-' + theme + '.png') });
  }
  await page.setViewportSize({ width: 320, height: 900 });
  await page.locator('html').evaluate(el => { el.dir = 'rtl'; });
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await preview.screenshot({ path: testInfo.outputPath('auto-field-mobile-rtl-forced.png') });
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});

test('Tooltip guide exposes compact anchored help and generated public usage', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/tooltip/');
  const playground = page.locator('[data-vf-docs-component-playground="Tooltip"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'Tooltip preview' });
  const trigger = preview.getByRole('button', { name: 'About this setting' });
  const tooltip = preview.getByRole('tooltip');
  const source = playground.getByRole('region', { name: 'Generated React usage' });
  await trigger.hover();
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toHaveCSS('font-weight', '400');
  await expect(tooltip).toHaveCSS('font-size', '14px');
  await expect(tooltip).not.toHaveAttribute('data-vf-arrow');
  async function anchoredRight() {
    const anchor = await trigger.boundingBox();
    const surface = await tooltip.boundingBox();
    if (!anchor || !surface) return false;
    return surface.x >= anchor.x + anchor.width + 3 &&
      Math.abs(surface.y + surface.height / 2 - anchor.y - anchor.height / 2) <= 2;
  }
  await expect.poll(anchoredRight).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('tooltip-playground-light.png') });
  await trigger.press('Escape');
  await expect(tooltip).toBeHidden();
  await page.mouse.move(0, 0);
  await playground.getByRole('button', { name: 'Long description' }).click();
  await expect(source).toContainText('placement="bottom"');
  await page.locator('#vf-react-theme').selectOption('dark');
  // The library correctly flips an anchored surface when space is insufficient.
  // Center the anchor before asserting the requested bottom placement.
  await trigger.evaluate(node => node.scrollIntoView({ block: 'center', inline: 'nearest' }));
  await trigger.focus();
  await expect(tooltip).toBeVisible();
  await expect.poll(async () => {
    const anchor = await trigger.boundingBox();
    const surface = await tooltip.boundingBox();
    return Boolean(anchor && surface && surface.y >= anchor.y + anchor.height + 3 &&
      Math.abs(surface.x + surface.width / 2 - anchor.x - anchor.width / 2) <= 2);
  }).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('tooltip-playground-dark.png') });
  await playground.getByRole('button', { name: 'Brand tokens' }).click();
  await trigger.hover();
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toHaveCSS('background-color', 'rgb(30, 58, 138)');
  await expect(tooltip).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(tooltip).toHaveCSS('border-radius', '8px');
  await expect(source).toContainText('ThemeScope');
  await expect(source).toContainText('tooltip:');
  await expect(source).not.toContainText('--vf-');
  await expect.poll(anchoredRight).toBe(true);
  await expect(tooltip).toHaveAttribute('data-vf-tooltip-side', 'right');
  await expect(tooltip).toHaveAttribute('data-vf-arrow', '');
  await expect(source).toContainText('arrowSize');
  await page.screenshot({ path: testInfo.outputPath('tooltip-playground-brand.png') });
  await playground.getByRole('button', { name: 'With arrow' }).click();
  await playground.getByRole('radio', { name: 'lg', exact: true }).check();
  await trigger.hover();
  await expect(tooltip).toHaveCSS('font-size', '16px');
  await expect(tooltip).toHaveAttribute('data-vf-tooltip-side', 'top');
  await expect(source).toContainText('size="lg"');
  await expect(source).toContainText('arrow');
});

test('NumberField playground uses native numeric editing and concise public usage', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/number-field/');
  const playground = page.locator('[data-vf-docs-component-playground="NumberField"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'NumberField preview' });
  const source = playground.getByRole('region', { name: 'Generated React usage' });
  await expect(preview.getByRole('spinbutton', { name: 'Quantity' })).toHaveValue('1');
  await playground.getByRole('radio', { name: 'horizontal', exact: true }).check();
  await preview.getByRole('button', { name: 'Increase Quantity' }).click();
  await expect(preview.getByRole('spinbutton')).toHaveValue('2');
  await expect(source).toContainText('stepControls="horizontal"');
  await playground.getByRole('checkbox', { name: 'Controlled usage', exact: true }).check();
  await preview.getByRole('spinbutton').fill('3');
  await expect(preview.getByRole('spinbutton')).toHaveValue('3');
  await expect(source).toContainText('value={value}');
  await expect(source).toContainText('onValueChange={setValue}');
  await expect(source).toContainText('@vyrnforge/react/number-field');
  await expect(source).not.toContainText(/styles\/|--vf-/);
  await playground.getByRole('button', { name: 'Decimal temperature', exact: true }).click();
  await expect(preview.getByRole('spinbutton', { name: 'Temperature' })).toHaveValue('-2.5');
  await expect(preview.getByRole('button', { name: 'Increase Temperature' })).toBeVisible();
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const theme of ['light', 'dark']) {
      await page.evaluate(theme => { document.documentElement.dataset.vfTheme = theme; }, theme);
      await preview.screenshot({ path: testInfo.outputPath('number-field-' + width + '-' + theme + '.png') });
    }
  }
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  const affix = preview.locator('[data-vf-text-field-suffix]');
  await expect(affix).toHaveCSS('direction', 'rtl');
  await expect(affix.locator('bdi')).toHaveCSS('direction', 'ltr');
  await expect(affix.locator('bdi')).toHaveText('°C');
  await preview.screenshot({ path: testInfo.outputPath('number-field-rtl-forced.png') });
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});

test('Component playground reuses a saved Studio draft', async ({ page }) => {
  await page.goto('/next/react/foundations/theme-builder/');
  const studio = page.locator('[data-vf-docs-theme-builder]');
  await studio.locator('[data-vf-docs-builder-palette]').selectOption('teal');
  await studio.getByRole('button', { name: 'Save local draft' }).click();
  await page.goto('/next/react/components/button/');
  const playground = page.locator('[data-vf-docs-component-playground="Button"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'Button preview' });
  await playground.getByRole('button', { name: 'Load Studio theme' }).click();
  await expect(playground.getByLabel('Playground theme')).toHaveValue('light');
  const canvas = preview.locator('.vf-docs-playground-canvas');
  await expect.poll(() => canvas.evaluate(node => getComputedStyle(node).getPropertyValue('--vf-color-accent-background').trim())).toBe('#0f766e');
  await playground.getByLabel('Playground theme').selectOption('dark');
  await expect.poll(() => canvas.evaluate(node => getComputedStyle(node).getPropertyValue('--vf-color-accent-background').trim())).toBe('#5eead4');
  await expect(playground.getByRole('region', { name: 'Generated React usage' })).toContainText('Save changes');
});

test('Rating playground renders native choices, synchronized source and read-only score', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/rating/');
  const playground = page.locator('[data-vf-docs-component-playground="Rating"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'Rating preview' });
  const source = playground.getByRole('region', { name: 'Generated React usage' });
  await expect(preview.getByRole('radio')).toHaveCount(5);
  await expect(preview.getByRole('radio').first()).toHaveCSS('opacity', '0');
  await expect(preview.locator('[data-vf-rating-artwork] [data-vf-icon]').first()).toHaveCSS('width', '20px');
  await expect(preview.locator('[data-vf-rating-root]')).toHaveCSS('display', /^(inline-)?flex$/);
  expect(await preview.locator('[data-vf-rating-star]').first().evaluate(el => el.getBoundingClientRect().height)).toBeLessThanOrEqual(40);
  await playground.getByRole('button', { name: 'Half stars' }).click();
  await expect(preview.getByRole('radio')).toHaveCount(10);
  await expect(preview.getByRole('radio', { name: '3.5', exact: true })).toBeChecked();
  await expect(preview.locator('[data-vf-rating-artwork]').nth(3)).toHaveCSS('--_vf-rating-fill', '50%');
  await preview.getByRole('radio', { name: '4', exact: true }).check();
  await expect(source).toContainText('defaultValue={4}');
  await playground.getByRole('checkbox', { name: 'Clearable' }).check();
  await expect(source).toContainText('clearable');
  await expect(source).not.toContainText('clearLabel');
  await expect(preview.getByRole('button')).toHaveCount(0);
  await preview.getByRole('radio', { name: '4', exact: true }).click();
  await expect(preview.locator('input:checked')).toHaveCount(0);
  await expect(source).toContainText('defaultValue={0}');
  await expect(preview.locator('[data-vf-rating-artwork]').nth(3)).toHaveCSS('--_vf-rating-fill', '0%');
  await playground.screenshot({ path: testInfo.outputPath('rating-playground-cleared.png') });
  await preview.getByRole('radio', { name: '4', exact: true }).click();
  await expect(preview.getByRole('radio', { name: '4', exact: true })).toBeChecked();
  await playground.screenshot({ path: testInfo.outputPath('rating-playground-half.png') });
  await playground.getByRole('button', { name: 'Review score' }).click();
  await expect(preview.getByRole('img')).toHaveCount(1);
  await expect(source).toContainText('readOnly');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('html').evaluate(el => el.setAttribute('dir', 'rtl'));
  await page.emulateMedia({ forcedColors: 'active' });
  await playground.screenshot({ path: testInfo.outputPath('rating-playground-mobile-rtl-forced-colors.png') });
});

test('NativeSelect and Select guides use public controls and matching generated source', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/native-select/');
  const native = page.locator('[data-vf-docs-react-native-select] [data-vf-docs-component-playground]');
  await native.getByRole('tab', { name: 'All properties' }).click();
  const nativePreview = native.getByRole('region', { name: /preview/i });
  const nativeControl = nativePreview.getByRole('combobox', { name: 'Country' });
  await native.getByRole('radio', { name: 'lg', exact: true }).check();
  await expect(nativeControl).toHaveAttribute('data-vf-editor-size', 'lg');
  await nativeControl.selectOption('sg');
  await expect(nativeControl).toHaveValue('sg');
  await expect(native.getByRole('region', { name: 'Generated React usage' })).toContainText('fieldSize="lg"');

  await page.goto('/next/react/components/select/');
  const custom = page.locator('[data-vf-docs-react-select] [data-vf-docs-component-playground]');
  await custom.getByRole('tab', { name: 'All properties' }).click();
  const preview = custom.getByRole('region', { name: /preview/i });
  await custom.getByRole('checkbox', { name: 'Full width' }).check();
  await custom.getByRole('checkbox', { name: 'Clearable' }).check();
  const trigger = preview.locator('[data-vf-select-trigger]');
  await trigger.click();
  const popup = page.getByRole('listbox', { name: 'Country' });
  await expect(popup).toBeVisible();
  await popup.getByRole('option', { name: 'Indonesia' }).click();
  await expect(trigger).toHaveAccessibleName('Country Indonesia');
  await expect(custom.getByRole('region', { name: 'Generated React usage' })).toContainText('clearable');
  await custom.screenshot({ path: testInfo.outputPath('select-light.png') });
  await page.evaluate(() => { document.documentElement.dataset.vfTheme = 'dark'; });
  await trigger.click();
  await expect(popup).toBeVisible();
  await expect(popup).toHaveAttribute('data-vf-placement', 'bottom-start');
  await page.screenshot({ path: testInfo.outputPath('select-dark-open.png'), animations: 'disabled' });
  await page.keyboard.press('Escape');
  await preview.getByRole('button', { name: 'Clear country' }).click();
  await expect(trigger).toHaveAccessibleName('Country Choose a country');
});

test('FAB playground renders the real preset and generates independent placement composition', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/button/');
  const playground = page.locator('[data-vf-docs-component-playground="Button"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  await expect(playground.getByRole('radiogroup', { name: 'FAB variant' })).toHaveCount(0);
  await playground.getByRole('button', { name: 'Floating action', exact: true }).click();
  await expect(playground.getByRole('radiogroup', { name: 'Variant', exact: true })).toHaveCount(0);
  await playground.getByRole('radiogroup', { name: 'FAB variant' }).getByRole('radio', { name: 'secondary' }).check();
  const preview = playground.getByRole('region', { name: 'Button preview' });
  const fab = preview.getByRole('button', { name: 'Save bookmark' });
  const code = playground.getByRole('region', { name: 'Generated React usage' });
  await expect(fab).toHaveAttribute('data-vf-fab', '');
  await expect(fab).toHaveAttribute('data-vf-variant', 'secondary');
  await expect(code).toContainText('variant="secondary"');
  await expect(fab).toHaveCSS('height', '56px');
  await expect(preview.locator('[data-vf-float]')).toHaveAttribute('data-vf-float-placement', 'bottom-end');
  await expect(code).toContainText("import { Fab } from '@vyrnforge/react/button'");
  await expect(code).toContainText("import { Float } from '@vyrnforge/react/layout'");
  await playground.getByRole('checkbox', { name: 'Extended FAB' }).check();
  await expect(fab).not.toHaveAttribute('data-vf-icon-only', '');
  await expect(code).toContainText('extended');
  await playground.getByRole('button', { name:'Magnification 1×',exact:true }).click();
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(fab).toBeVisible();
  await expect.poll(async () => (await fab.boundingBox())?.height ?? 0).toBe(56);
  await expect.poll(async () => (await fab.boundingBox())?.width ?? 0).toBeGreaterThan(120);
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await playground.screenshot({ path: testInfo.outputPath('fab-playground-mobile.png') });
});

test('Select floating label playground uses the public placement API in each variant', async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  await page.goto('/next/react/components/select/');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const playground = page.locator('[data-vf-docs-react-select] [data-vf-docs-component-playground]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: /preview/i });
  const field = preview.locator('[data-vf-select-field]');
  const trigger = preview.locator('[data-vf-select-trigger]');
  await chooseConfigurationRadio(playground, 'floating');
  await expect(field).toHaveAttribute('data-vf-select-label-placement', 'floating');
  await expect(playground.getByRole('region', { name: 'Generated React usage' })).toContainText('labelPlacement="floating"');
  await expect(field.locator('[data-vf-select-outline]')).toHaveCount(1);
  for (const variant of ['outlined', 'filled', 'underlined']) {
    await chooseConfigurationRadio(playground, variant);
    await expect(field.locator('[data-vf-select-control]')).toHaveAttribute('data-vf-editor-variant', variant);
    await trigger.click();
    await page.getByRole('listbox', { name: 'Country' }).getByRole('option', { name: 'Indonesia' }).click();
    await expect(trigger).toHaveAccessibleName('Country Indonesia');
    await expect(field.locator('[data-vf-select-label]')).toHaveCSS('visibility', 'visible');
    if (variant === 'outlined') {
      await expect(field.locator('[data-vf-select-outline] > legend > span')).toHaveCSS('visibility', 'hidden');
    }
    await preview.screenshot({ path: testInfo.outputPath('select-floating-' + variant + '.png'), animations: 'disabled' });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('html').evaluate(node => node.setAttribute('dir', 'rtl'));
  await page.emulateMedia({ forcedColors: 'active' });
  await chooseConfigurationRadio(playground, 'outlined');
  await preview.screenshot({ path: testInfo.outputPath('select-floating-rtl-forced-colors.png'), animations: 'disabled' });
});


test('Autocomplete guide renders the actual options-based component and matching generated source', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/next/react/components/combobox/');
  const playground = page.locator('[data-vf-docs-react-combobox] [data-vf-docs-component-playground]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  await expect(playground).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Selection and customization', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Native forms', exact: true })).toBeVisible();
  const single = playground.getByRole('region', { name: /preview/i }).getByRole('combobox', { name: 'Country', exact: true });
  const popup = page.getByRole('listbox', { name: 'Country', exact: true });
  await single.click();
  await expect(popup).toBeVisible();
  await single.press('Escape');
  await expect(popup).toBeHidden();
  await single.click();
  await expect(popup).toBeVisible();
  await single.press('Escape');
  await expect(popup).toBeHidden();
  await playground.getByRole('region', { name: /preview/i }).getByRole('button', { name: 'Country', exact: true }).click();
  await expect(popup).toBeVisible();
  await single.press('Escape');
  await expect(popup).toBeHidden();
  await playground.getByRole('checkbox', { name: 'Multiple selection' }).check();
  const input = playground.getByRole('region', { name: /preview/i }).getByRole('combobox', { name: 'Country', exact: true });
  await input.fill('Sing');
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(playground.getByRole('button', { name: 'Remove Singapore' })).toBeVisible();
  const source = playground.getByRole('region', { name: 'Generated React usage' });
  await expect(source).toContainText('@vyrnforge/react/combobox');
  await expect(source).toContainText('multiple');
  await expect(source).toContainText('removeLabel');
  await playground.screenshot({ path: testInfo.outputPath('autocomplete-playground.png') });
});


test('Switch playground preserves native state and synchronizes customization', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/switch/');
  const playground = page.locator('[data-vf-docs-component-playground="Switch"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'Switch preview' });
  const control = preview.getByRole('switch', { name: 'Notifications' });
  const track = preview.locator('[data-vf-switch-track]');
  const code = playground.getByRole('region', { name: 'Generated React usage' });
  await expect(control).toBeChecked();
  await control.focus();
  await control.press('Space');
  await expect(control).not.toBeChecked();
  await playground.getByRole('radio', { name: 'lg', exact: true }).check();
  await expect(track).toHaveCSS('width', '52px');
  await expect(code).toContainText('size="lg"');
  await playground.getByRole('checkbox', { name: 'Read-only', exact: true }).check();
  await expect(control).toHaveAttribute('aria-readonly', 'true');
  await control.focus();
  await control.press('Space');
  await expect(control).not.toBeChecked();
  await expect(control).toBeFocused();
  await playground.getByRole('checkbox', { name: 'Read-only', exact: true }).uncheck();
  await playground.getByRole('checkbox', { name: 'Custom theme geometry', exact: true }).check();
  await playground.getByRole('spinbutton', { name: 'Medium track width (px)', exact: true }).fill('60');
  await expect(track).toHaveCSS('width', '68px');
  await expect(code).toContainText('ThemeScope');
  await preview.screenshot({ path: testInfo.outputPath('switch-preview-light.png') });
  await page.evaluate(() => { document.documentElement.dataset.vfTheme = 'dark'; });
  await preview.screenshot({ path: testInfo.outputPath('switch-preview-dark.png') });
  await page.setViewportSize({ width: 375, height: 900 });
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  await expect(control).toBeVisible();
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await preview.screenshot({ path: testInfo.outputPath('switch-preview-mobile-rtl.png') });
});


test('Switch playground centers real check, close, moon and sun artwork in each slot', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/next/react/components/switch/');
  const playground = page.locator('[data-vf-docs-component-playground="Switch"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'Switch preview' });
  const control = preview.getByRole('switch', { name: 'Notifications' });
  const track = preview.locator('[data-vf-switch-track]');
  const checked = playground.getByRole('checkbox', { name: 'Checked', exact: true });
  const pairs = [['check / close', 'check', 'close'], ['moon / sun', 'moon', 'sun']];
  const assertCenter = async (placement, name) => {
    const slot = track.locator(placement === 'thumb' ? '[data-vf-switch-thumb]' : '[data-vf-switch-track-artwork]');
    const icon = slot.locator('svg:visible');
    await expect(icon).toHaveCount(1);
    await expect(icon).toHaveAttribute('data-vf-icon-name', name);
    await expect.poll(async () => {
      const b = await slot.boundingBox();
      const i = await icon.boundingBox();
      if (!b || !i) return Infinity;
      return Math.max(Math.abs(b.x + b.width / 2 - i.x - i.width / 2), Math.abs(b.y + b.height / 2 - i.y - i.height / 2));
    }).toBeLessThanOrEqual(0.5);
    const bounds = await icon.boundingBox();
    expect(bounds.width).toBeGreaterThan(0);
    expect(bounds.height).toBeGreaterThan(0);
  };
  for (const dir of ['ltr', 'rtl']) {
    await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
    for (const [pair, on, off] of pairs) {
      await playground.getByRole('radio', { name: pair, exact: true }).check();
      for (const placement of ['thumb', 'track']) {
        await playground.getByRole('radio', { name: placement, exact: true }).check();
        for (const size of ['sm', 'md', 'lg']) {
          await playground.getByRole('radio', { name: size, exact: true }).check();
          await checked.check();
          await expect(control).toBeChecked();
          await assertCenter(placement, on);
          await checked.uncheck();
          await expect(control).not.toBeChecked();
          await assertCenter(placement, off);
          if (size === 'md') await preview.screenshot({ path: testInfo.outputPath('switch-artwork-' + dir + '-' + on + '-' + placement + '.png') });
        }
      }
    }
  }
  await playground.getByRole('radio', { name: 'thumb', exact: true }).check();
  await playground.getByRole('checkbox', { name: 'Custom theme geometry', exact: true }).check();
  await playground.getByRole('spinbutton', { name: 'Medium thumb size (px)', exact: true }).fill('8');
  await playground.getByRole('radio', { name: 'md', exact: true }).check();
  await assertCenter('thumb', 'sun');
  await playground.getByRole('checkbox', { name: 'Loading', exact: true }).check();
  await expect(track.locator('svg:visible')).toHaveCount(0);
  await expect(track.locator('[data-vf-switch-loading]')).toBeVisible();
  await playground.getByRole('checkbox', { name: 'Loading', exact: true }).uncheck();
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(track.locator('svg:visible')).toHaveCount(0);
});


test('Autocomplete advanced playground uses real renderers, bounded results and approval Dialog', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/combobox/');
  const playground = page.locator('[data-vf-docs-react-combobox] [data-vf-docs-component-playground]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: /preview/i });
  await playground.getByRole('button', { name: 'Advanced list', exact: true }).click();
  const input = preview.getByRole('combobox', { name: 'Country', exact: true });
  await input.click();
  const listbox = page.getByRole('listbox', { name: 'Country', exact: true });
  await expect(listbox.getByRole('option')).toHaveCount(2);
  await expect(listbox.getByRole('option').first()).toContainText('Indonesia');
  await expect(preview.getByRole('status').filter({ hasText: 'Showing 2 of 3' })).toBeVisible();
  const source = playground.getByRole('region', { name: 'Generated React usage' });
  await expect(source).toContainText('renderOption');
  await expect(source).toContainText('limit={2}');
  await input.press('Escape');
  await playground.getByRole('button', { name: 'Managed creation', exact: true }).click();
  await input.fill('Nova');
  await page.getByRole('option', { name: 'Create "Nova"' }).click();
  const dialog = page.getByRole('dialog', { name: 'Create country' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();
  await input.fill('Nova');
  await page.getByRole('option', { name: 'Create "Nova"' }).click();
  await expect(dialog).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('autocomplete-create-dialog.png') });
  await dialog.getByRole('button', { name: 'Approve and create' }).click();
  await expect(dialog).toBeHidden();
  await expect(input).toHaveValue('Nova');
  await expect(source).toContainText('onCreateRequest');
  await expect(source).toContainText('DialogRoot');
});

test('SideNav playground uses the actual public destination and geometry props', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/side-nav/');
  const playground = page.locator('[data-vf-docs-component-playground="SideNav"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const preview = playground.getByRole('region', { name: 'SideNav preview' });
  const nav = preview.getByRole('navigation', { name: 'Workspace' });
  const code = playground.getByRole('region', { name: 'Generated React usage' });
  await expect(nav.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
  await chooseConfigurationRadio(playground, 'filled');
  await chooseConfigurationRadio(playground, 'lg');
  await chooseConfigurationRadio(playground, 'projects');
  await expect(nav).toHaveAttribute('data-vf-variant', 'filled');
  await expect(nav).toHaveAttribute('data-vf-size', 'lg');
  await expect(nav.getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'page');
  await expect(code).toContainText('variant="filled"');
  await expect(code).toContainText('size="lg"');
  await playground.getByRole('checkbox', { name: 'Collapsed rail' }).check();
  await expect(nav.getByRole('link', { name: 'Projects' })).toHaveAccessibleName('Projects');
  await expect(nav.getByRole('link', { name: 'Projects' }).locator('[data-vf-side-nav-label]')).toHaveCSS('clip-path', 'inset(50%)');
  await expect(code).toContainText('collapsed');
  await chooseConfigurationRadio(playground, 'horizontal');
  await expect(nav).toHaveAttribute('data-vf-orientation', 'horizontal');
  await expect(nav).not.toHaveAttribute('data-vf-collapsed');
  await expect(code).not.toContainText('collapsed');
  const path = testInfo.outputPath('side-nav-playground.png');
  await playground.screenshot({ path, animations: 'disabled' });
  await testInfo.attach('side-nav-playground', { path, contentType: 'image/png' });
});


test('Component Studio pilot keeps live preview, categorized properties, scenarios and callbacks together', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/button/');
  const studio = page.locator('[data-vf-docs-component-studio]');
  await expect(studio.getByRole('tab', { name: 'Appearance' })).toHaveAttribute('aria-selected','true');
  await expect(studio.getByRole('textbox',{ name:'Label',exact:true })).toHaveCount(0);
  await studio.getByRole('tab',{name:'Content'}).click();
  await studio.getByRole('textbox',{name:'Label',exact:true}).fill('Publish');
  const preview = studio.getByRole('region',{name:'Button preview'});
  const code = studio.getByRole('region',{name:'Generated React usage'});
  await expect(preview.getByRole('button',{name:'Publish'})).toBeVisible();
  await expect(code).toContainText('Publish');
  await studio.getByRole('tab',{name:'Content'}).press('ArrowRight');
  await expect(studio.getByRole('tab',{name:'Behavior'})).toHaveAttribute('aria-selected','true');
  await studio.getByRole('searchbox',{name:'Find properties'}).fill('size');
  await expect(studio.getByRole('tab',{name:'All properties'})).toHaveAttribute('aria-selected','true');
  await expect(studio.getByRole('radio',{name:'lg',exact:true})).toBeVisible();
  await studio.getByRole('searchbox',{name:'Find properties'}).fill('not-a-property');
  await expect(studio.getByText('No matching properties for this configuration.')).toBeVisible();
  await studio.getByRole('searchbox',{name:'Find properties'}).fill('');
  await preview.getByRole('button',{name:'Publish'}).click();
  await studio.getByText('Interaction inspector',{exact:true}).click();
  await expect(studio.getByRole('list',{name:'Preview events'})).toContainText('onClick');
  await studio.getByRole('button',{name:'Clear events'}).click();
  await expect(studio.getByText('Interact with the preview to see callbacks.')).toBeVisible();
  await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
  await studio.getByRole('combobox',{name:'Preview width'}).selectOption('320');
  await expect(preview.locator('.vf-docs-studio-viewport')).toHaveAttribute('data-vf-theme','dark');
  await expect(code).not.toContainText(/ThemeScope|320px/);
  await studio.getByRole('button',{name:'Extended FAB',exact:true}).click();
  await expect(preview.locator('[data-vf-fab]')).toBeVisible();
  await expect(code).toContainText('extended');
  await expect(studio.getByText('Loaded: Extended FAB')).toBeVisible();
  await studio.getByRole('button',{name:'Reset playground'}).click();
  await expect(preview.getByRole('button',{name:'Save changes'})).toBeVisible();
  await expect(studio.getByText('Loaded: Default')).toBeVisible();
  await expect(page.locator('[data-vf-docs-react-component="button"] > section > h2').first()).toHaveText('Playground');
  await page.setViewportSize({width:1440,height:1000});
  await studio.getByRole('tab',{name:'Appearance'}).click();
  await studio.screenshot({path:testInfo.outputPath('studio-button-desktop.png')});
  await page.goto('/next/react/components/text-field/');
  const textStudio = page.locator('[data-vf-docs-component-studio]');
  await textStudio.getByRole('button',{name:'Password',exact:true}).click();
  const input = textStudio.getByRole('region',{name:'TextField preview'}).locator('input[type=password]');
  await input.fill('never record this');
  await textStudio.getByText('Interaction inspector',{exact:true}).click();
  await expect(textStudio.getByRole('list',{name:'Preview events'})).toContainText('onChange');
  await expect(textStudio.getByRole('list',{name:'Preview events'})).not.toContainText('never record this');
  await textStudio.getByRole('button',{name:'Auto-expanding message',exact:true}).click();
  await expect(textStudio.locator('[data-vf-textarea]')).toBeVisible();
  await expect(textStudio.getByRole('region',{name:'Generated React usage'})).toContainText('autosize');
  await textStudio.screenshot({path:testInfo.outputPath('studio-textfield-desktop.png')});
  await page.goto('/next/react/components/combobox/');
  const auto = page.locator('[data-vf-docs-component-studio]');
  await auto.getByRole('button',{name:'Advanced list',exact:true}).click();
  await auto.getByRole('tab',{name:'Data',exact:true}).click();
  await expect(auto.getByRole('region',{name:'Generated React usage'})).toContainText('limit={2}');
  await auto.getByRole('region',{name:/preview/i}).getByRole('combobox',{name:'Country'}).click();
  await expect(page.getByRole('listbox',{name:'Country'}).getByRole('option')).toHaveCount(2);
  await page.screenshot({path:testInfo.outputPath('studio-autocomplete-desktop.png')});
  await page.keyboard.press('Escape');
  await auto.getByRole('tab',{name:'Options',exact:true}).click();
  await page.setViewportSize({width:320,height:900});
  await auto.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
  await auto.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
  await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});
  await auto.screenshot({path:testInfo.outputPath('studio-autocomplete-mobile-rtl.png')});
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});


test('Studio rollout uses real scenarios and preserves guide content', async ({ page }, testInfo) => {
  for (const [route, name, preset] of [['switch','Switch','Day and night'],['number-field','NumberField','Decimal temperature'],['select','Select','Grouped rich options'],['dialog','Dialog','Scrollable details'],['side-nav','SideNav','Collapsed rail'],['chip','Chip','Selectable filter']]) {
    await page.goto('/next/react/components/' + route + '/');
    const studio = page.locator('[data-vf-docs-component-studio]');
    await studio.getByRole('button',{name:preset,exact:true}).click();
    await expect(studio.getByText('Loaded: ' + preset)).toBeVisible();
    await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('@vyrnforge/react');
    await expect(page.getByRole('heading',{name:'Get started',exact:true})).toBeVisible();
    if (route === 'dialog') {
      await studio.getByRole('button',{name:'Open dialog'}).click();
      await expect(studio.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(studio.getByRole('dialog')).toBeHidden();
    }
    await studio.screenshot({path:testInfo.outputPath('studio-rollout-' + route + '.png')});
  }
});

test('SideNav Playground bottom layout uses the native presentation and generated prop', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/side-nav/');
  const playground = page.locator('[data-vf-docs-component-playground="SideNav"]');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  const nav = playground.getByRole('region', { name: 'SideNav preview' }).getByRole('navigation', { name: 'Workspace' });
  const code = playground.getByRole('region', { name: 'Generated React usage' });
  await chooseConfigurationRadio(playground, 'bottom');
  await expect(nav).toHaveAttribute('data-vf-layout', 'bottom');
  await expect(nav.getByRole('link', { name: 'Overview' })).toHaveCSS('flex-direction', 'column');
  await expect(code).toContainText('layout="bottom"');
  await nav.getByRole('link', { name: 'Settings' }).click();
  await expect(nav.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page');
  await expect(playground.getByRole('checkbox', { name: 'Collapsed rail' })).toHaveCount(0);
  const path = testInfo.outputPath('side-nav-bottom-playground.png');
  await playground.screenshot({ path, animations: 'disabled' });
  await testInfo.attach('side-nav-bottom-playground', { path, contentType: 'image/png' });
});

test('Button Atlas measures the actual Studio specimen and exports the shared model', async ({ page, request }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/button/');
  const playground = page.locator('[data-vf-docs-component-playground="Button"]');
  const atlas = playground.getByRole('region', { name: 'Component Atlas' });
  const specimen = playground.getByRole('region', { name: 'Button preview' }).locator('[data-vf-button]');
  const value = property => atlas.locator('[data-vf-docs-atlas-property="' + property + '"]');
  await expect(atlas.getByRole('heading', { name:'Button anatomy' })).toBeVisible();
  await expect(specimen.locator('svg')).toHaveCount(1);
  await expect(specimen).toHaveAttribute('data-vf-size','lg');
  await expect(atlas.getByRole('tab',{name:'Spacing',exact:true})).toHaveAttribute('aria-selected','true');
  await expect(atlas.locator('.vf-docs-atlas-canvas').getByRole('button',{name:'Save changes'})).toHaveCount(1);
  await expect(atlas.locator('[data-vf-docs-atlas-measure="padding-top"]')).toHaveCount(1);
  for (const side of ['top','right','bottom','left']) {
    const marker=atlas.locator('[data-vf-docs-atlas-measure="padding-'+side+'"]');
    await expect.poll(async()=>Number(await marker.getAttribute('data-vf-docs-atlas-value'))).toBe(await specimen.evaluate((node,key)=>parseFloat(getComputedStyle(node).getPropertyValue('padding-'+key)),side));
  }
  await atlas.getByRole('checkbox',{name:'Padding',exact:true}).uncheck();
  await expect(atlas.locator('[data-vf-docs-atlas-layer="padding"]')).toHaveCount(0);
  await atlas.getByRole('checkbox',{name:'Padding',exact:true}).check();
  await expect(atlas.getByRole('checkbox',{name:'Padding',exact:true})).toBeChecked();
  await expect(atlas.locator('[data-vf-docs-atlas-layer="padding"]')).toHaveCount(4);
  expect(errors).toEqual([]);
  await atlas.getByRole('checkbox',{name:'Icon / label bounds',exact:true}).check();
  await expect(atlas.locator('[data-vf-docs-atlas-measure="icon"]')).toHaveCount(1);
  await expect(atlas.locator('[data-vf-docs-atlas-measure="label-0"]')).toHaveCount(1);
  await expect(atlas.locator('[data-vf-docs-atlas-measure="icon-label-gap"]')).toHaveCount(1);
  await atlas.getByRole('checkbox',{name:'Icon / label bounds',exact:true}).uncheck();
  await atlas.getByRole('checkbox',{name:'Focus boundary',exact:true}).check();
  await expect(atlas.locator('[data-vf-docs-atlas-layer="focus"]')).toHaveCount(1);
  await atlas.getByRole('button', { name:'Atlas inline icon' }).click();
  await expect(specimen.locator('svg')).toHaveCount(0);
  await expect(atlas.locator('[data-vf-docs-atlas-measure="icon-label-gap"]')).toHaveCount(0);
  await atlas.getByRole('button', { name:'Atlas inline icon' }).click();
  await expect(specimen.locator('svg')).toHaveCount(1);
  await atlas.getByRole('button', {name:'Atlas SM'}).click();
  await expect(specimen).toHaveAttribute('data-vf-size','sm');
  await atlas.getByRole('button', { name:'Atlas LG' }).click();
  await expect(specimen).toHaveAttribute('data-vf-size','lg');
  await atlas.getByRole('button', { name:'Atlas Secondary' }).click();
  await expect(specimen).toHaveAttribute('data-vf-variant','secondary');
  await atlas.getByRole('button', {name:'Expand canvas'}).click();
  await expect(atlas.locator('[data-vf-docs-atlas-expanded]')).toHaveCount(1);
  await atlas.getByRole('button', {name:'Reduce canvas'}).click();
  await atlas.getByRole('tab',{name:'Surface',exact:true}).click();
  await expect(value('background-color')).toBeVisible();
  await expect(value('background-color')).not.toHaveText('—');
  async function expectStyle(property) {
    await expect.poll(async () => (await value(property).textContent()) ===
      await specimen.evaluate((node, key) => getComputedStyle(node).getPropertyValue(key).trim(), property)).toBe(true);
  }
  await expectStyle('background-color');
  await atlas.getByRole('button',{name:'Atlas Primary'}).click();
  await playground.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
  await atlas.getByRole('tab',{name:'Focus',exact:true}).click();
  await expect(atlas.locator('.vf-docs-atlas-canvas')).toBeVisible();
  await atlas.getByRole('tab',{name:'Spacing',exact:true}).click();
  await expect(atlas.locator('[data-vf-docs-atlas-measure="padding-top"]')).toHaveCount(1);
  await atlas.screenshot({ path: testInfo.outputPath('button-atlas-live-geometry.png'), animations:'disabled' });
  await atlas.getByRole('tab',{name:'Focus',exact:true}).click();
  await atlas.screenshot({ path: testInfo.outputPath('button-atlas-reference.png'), animations:'disabled' });
  await atlas.getByRole('tab', {name:'Focus',exact:true}).click();
  await expect(atlas.getByRole('heading',{name:'Focus indication'})).toBeVisible();
  await atlas.getByText('Observed CSS values',{exact:true}).click();
  await expect(atlas.getByText('2px solid',{exact:true})).toBeVisible();
  await specimen.focus();
  await specimen.press('Space');
  await expect(atlas.locator('[data-vf-docs-atlas-state]')).toContainText('focus-visible');
  await expectStyle('outline-style');
  await expectStyle('outline-width');
  await playground.getByRole('tab', { name: 'All properties' }).click();
  await playground.getByRole('radio', { name: 'secondary', exact: true }).check();
  await playground.getByRole('radio', { name: 'lg', exact: true }).check();
  await expect(specimen).toHaveAttribute('data-vf-size', 'lg');
  await atlas.getByRole('tab',{name:'Spacing',exact:true}).click();
  if (await atlas.getByText('All spacing CSS values',{exact:true}).locator('..').getAttribute('open') === null) await atlas.getByText('All spacing CSS values',{exact:true}).click();
  await expectStyle('padding-inline-start');
  await atlas.getByRole('tab',{name:'Surface',exact:true}).click();
  await expectStyle('background-color');
  await playground.getByRole('combobox', { name: 'Preview appearance' }).selectOption('dark');
  await expectStyle('background-color');
  await playground.getByRole('button', { name: 'Busy and disabled' }).click();
  await expect(atlas.locator('[data-vf-docs-atlas-state]')).toContainText('disabled');
  await expect(atlas.locator('[data-vf-docs-atlas-state]')).toContainText('loading');
  await expectStyle('color');
  await atlas.getByRole('tab',{name:'Focus',exact:true}).click();
  await expectStyle('outline-style');
  await expect(atlas.locator('[data-vf-docs-atlas-size]')).toHaveText(/\d+(\.\d+)? × \d+(\.\d+)? CSS px/);
  const relationships=atlas.getByRole('region',{name:'Component relationships'});
  await expect(relationships.getByText('No direct references to other VyrnForge components were resolved.')).toBeVisible();
  const iconHref=await relationships.getByRole('link',{name:'Icon',exact:true}).getAttribute('href');
  expect(new URL(iconHref,page.url()).pathname).toMatch(/\/react\/(?:api\/)?components\/icon\/$/);
  await expect(atlas.getByText('Anatomy and interaction notes',{exact:true})).toHaveCount(0);
  await expect(relationships.getByRole('link',{name:'Button Group',exact:true})).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Button Group',exact:true}).filter({hasNot:relationships}).first()).toHaveAttribute('href', /patterns\/button-group/);
  const response = await request.get('/next/react/components/button/atlas.json');
  expect(response.ok()).toBe(true);
  const payload = await response.json();
  expect(payload.schemaVersion).toBe(1);
  expect(payload.atlas.unit).toBe('component:button');
  expect(payload.atlas.relationships.map(relation => relation.target)).toContain('component:icon');
  await atlas.screenshot({ path: testInfo.outputPath('button-atlas-desktop.png') });
  await page.setViewportSize({ width: 375, height: 900 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await atlas.screenshot({ path: testInfo.outputPath('button-atlas-mobile.png') });
  await playground.getByRole('button', { name: 'Icon only', exact: true }).click();
  await expect(specimen).toHaveAttribute('data-vf-icon-only', '');
  await atlas.getByRole('tab',{name:'Spacing',exact:true}).click();
  await expectStyle('padding-inline-start');
  await expect(atlas.locator('[data-vf-docs-atlas-measure="icon-label-gap"]')).toHaveCount(0);
  await playground.getByRole('button', { name: 'Floating action', exact: true }).click();
  await expect(specimen).toHaveAttribute('data-vf-fab', '');
  await expectStyle('min-block-size');
  expect(errors).toEqual([]);
});


test('Button Atlas retains intrinsic specimen access without document overflow at 400% text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/next/react/components/button/');
  const playground = page.locator('[data-vf-docs-component-playground="Button"]');
  const canvas = playground.getByRole('region', { name: 'Button specimen canvas' });
  const specimen = canvas.getByRole('button', { name: 'Save changes' });
  await expect(specimen).toHaveAttribute('data-vf-size', 'lg');
  await expect(specimen.locator('svg')).toHaveCount(1);
  await page.evaluate(() => { document.documentElement.style.fontSize = '400%'; });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await expect.poll(() => canvas.evaluate(el => el.scrollWidth - el.clientWidth)).toBeGreaterThan(0);
  await canvas.focus();
  await expect(canvas).toBeFocused();
  await canvas.press('ArrowRight');
  await expect.poll(() => canvas.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  await expect(specimen).toBeEnabled();
});


test('Button Atlas magnifies the real specimen and geometry without changing original CSS metrics', async ({ page }, testInfo) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/button/');
  const playground=page.locator('[data-vf-docs-component-playground="Button"]');
  const atlas=playground.getByRole('region',{name:'Component Atlas'});
  const specimen=atlas.getByRole('region',{name:'Button preview'}).locator('[data-vf-button]');
  const zoom=atlas.locator('[data-vf-docs-atlas-magnification]');
  const actual=atlas.locator('[data-vf-docs-atlas-size]');
  const pad=atlas.locator('[data-vf-docs-atlas-measure="padding-left"]');
  const measure=()=>specimen.evaluate(node=>{
    const rect=node.getBoundingClientRect(), css=getComputedStyle(node), icon=node.querySelector('svg').getBoundingClientRect();
    return {width:rect.width,height:rect.height,iconWidth:icon.width,padding:css.paddingLeft,font:css.fontSize,border:css.borderTopWidth,radius:css.borderTopLeftRadius};
  });
  await expect(zoom).toHaveAttribute('data-vf-docs-atlas-magnification','2');
  await expect(specimen).toHaveCount(1);
  await expect.poll(async()=>Number(await pad.getAttribute('width'))).toBe(await specimen.evaluate(node=>parseFloat(getComputedStyle(node).paddingLeft)*2));
  const doubled=await measure();
  const originalSize=await actual.textContent();
  const source=await playground.getByRole('region',{name:'Generated React usage'}).textContent();
  await atlas.getByRole('button',{name:'Magnification 1×',exact:true}).click();
  await expect(zoom).toHaveAttribute('data-vf-docs-atlas-magnification','1');
  await expect.poll(async()=>Math.abs((await measure()).width*2-doubled.width)).toBeLessThan(0.25);
  const base=await measure();
  for (const property of ['width','height','iconWidth']) expect(doubled[property]).toBeCloseTo(base[property]*2,0);
  for (const property of ['padding','font','border','radius']) expect(doubled[property]).toBe(base[property]);
  await expect(actual).toHaveText(originalSize);
  await expect(playground.getByRole('region',{name:'Generated React usage'})).toHaveText(source);
  await atlas.getByRole('button',{name:'Magnification 1.5×',exact:true}).click();
  await expect.poll(async()=>Math.abs((await measure()).height-base.height*1.5)).toBeLessThan(0.25);
  await expect(actual).toHaveText(originalSize);
  await atlas.getByRole('button',{name:'Magnification 2×',exact:true}).click();
  await expect.poll(async()=>Math.abs((await measure()).height-base.height*2)).toBeLessThan(0.25);
  await specimen.click();
  await expect(atlas.getByRole('region',{name:'Button preview'}).getByRole('status')).toHaveText('Activations: 1');
  await atlas.screenshot({path:testInfo.outputPath('button-atlas-2x.png'),animations:'disabled'});
  await atlas.getByRole('button',{name:'Magnification 3×',exact:true}).click();
  await expect.poll(async()=>Math.abs((await measure()).width-base.width*Number(await zoom.getAttribute('data-vf-docs-atlas-magnification')))).toBeLessThan(0.5);
  await atlas.getByRole('button',{name:'Magnification fit',exact:true}).click();
  await page.setViewportSize({width:375,height:900});
  await expect.poll(async()=>Number(await zoom.getAttribute('data-vf-docs-atlas-magnification'))).toBeLessThan(2);
  await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await expect(actual).toHaveText(originalSize);
  await expect(specimen).toBeVisible();
  await atlas.screenshot({path:testInfo.outputPath('button-atlas-fit-mobile.png'),animations:'disabled'});
});


test('shared Atlas resolves native input, Switch parts, repeated Tabs and native popup from metadata', async ({page,request},testInfo) => {
  test.setTimeout(90_000);
  await page.setViewportSize({width:1440,height:1000});
  for (const id of ['input','switch','tabs','combobox']) {
    await page.goto('/next/react/components/'+id+'/');
    const atlas=page.getByRole('region',{name:'Component Atlas'});
    await expect(atlas).toHaveAttribute('data-vf-docs-component-atlas','component:'+id);
    await expect(atlas.locator('[data-vf-docs-atlas-size]')).toHaveText(/\d+(\.\d+)? × \d+(\.\d+)? CSS px/);
    const preview=atlas.getByRole('region',{name:/ preview$/});
    const compare=async selector=>{
      const actual=preview.locator(selector).first();
      const marker=atlas.locator('[data-vf-docs-atlas-measure="padding-left"]');
      await expect.poll(async()=>Number(await marker.getAttribute('data-vf-docs-atlas-value'))).toBe(await actual.evaluate(node=>parseFloat(getComputedStyle(node).paddingLeft)));
    };
    if(id==='input') {
      await compare('[data-vf-input]');
      const input=preview.getByRole('textbox');
      await input.fill('atlas@example.com');
      await expect(input).toHaveValue('atlas@example.com');
      await atlas.getByRole('button',{name:'Magnification 2×',exact:true}).click();
      await compare('[data-vf-input]');
    }
    if(id==='switch') {
      await expect.poll(async()=>Number(await atlas.locator('[data-vf-docs-atlas-magnification]').getAttribute('data-vf-docs-atlas-magnification'))).toBeGreaterThan(1);
      await atlas.locator('[data-vf-docs-atlas-part="thumb:0"]').click();
      await expect(atlas.locator('[data-vf-docs-atlas-measure="selected-part"]')).toHaveCount(1);
      await expect(atlas.locator('[data-vf-docs-atlas-part-name]')).not.toBeEmpty();
      await compare('[data-vf-switch-thumb]');
      await preview.getByRole('switch').press('Space');
      await expect(preview.getByRole('switch')).not.toBeChecked();
      await atlas.getByRole('button',{name:'Pick part in canvas'}).click();
      await preview.locator('[data-vf-switch-track]').scrollIntoViewIfNeeded();
      await expect(atlas.locator('.vf-docs-atlas-pick-surface')).toBeVisible();
      const track=await preview.locator('[data-vf-switch-track]').boundingBox();
      const thumb=await preview.locator('[data-vf-switch-thumb]').boundingBox();
      const x=thumb.x+thumb.width/2<track.x+track.width/2?track.x+track.width-4:track.x+4;
      await page.mouse.click(x,track.y+track.height/2);
      await expect(atlas.locator('[data-vf-docs-atlas-part="track:0"]')).toHaveAttribute('aria-pressed','true');
      await expect(preview.getByRole('switch')).not.toBeChecked();
      await expect(atlas.getByRole('button',{name:'Pick part in canvas'})).toHaveAttribute('aria-pressed','false');
      await compare('[data-vf-switch-track]');
      await atlas.getByText('Source-backed track token references',{exact:true}).click();
      await expect(atlas.getByText('--vf-switch-track-width',{exact:true})).toBeVisible();
      await atlas.getByText('Source-backed track token references',{exact:true}).click();
      await atlas.getByRole('button',{name:'Pick part in canvas'}).click();
      await atlas.getByRole('button',{name:'Cancel pick'}).press('Escape');
      await expect(atlas.locator('.vf-docs-atlas-pick-surface')).toHaveCount(0);
    }
    if(id==='tabs') {
      await expect(atlas.locator('[data-vf-docs-atlas-part^="tab:"]')).toHaveCount(3);
      await atlas.locator('[data-vf-docs-atlas-part="list:0"]').click();
      await expect(atlas.locator('[data-vf-docs-atlas-measure^="layout-gap-"]')).toHaveCount(2);
      await atlas.locator('[data-vf-docs-atlas-part="tab:1"]').click();
      await expect(atlas.locator('[data-vf-docs-atlas-measure="selected-part"]')).toHaveCount(1);
      await expect(atlas.locator('[data-vf-docs-atlas-part-name]')).not.toBeEmpty();
      await preview.getByRole('tab',{name:'Billing'}).click();
      await expect(preview.getByRole('tab',{name:'Billing'})).toHaveAttribute('aria-selected','true');
      await expect(atlas.locator('[data-vf-docs-atlas-state]')).toContainText('selected');
    }
    if(id==='combobox') {
      await atlas.locator('[data-vf-docs-atlas-part="popup:0"]').click();
      await expect(atlas.locator('[data-vf-docs-atlas-size]')).toHaveText('Selected part not visible');
      await preview.getByRole('combobox',{name:'Country'}).click();
      await expect(page.getByRole('listbox',{name:'Country'})).toBeVisible();
      await expect(atlas.locator('[data-vf-docs-atlas-size]')).toHaveText(/\d+(\.\d+)? × \d+(\.\d+)? CSS px/);
      await expect(atlas.getByText(/Native top-layer surface:/)).toBeVisible();
      await expect(atlas.locator('.vf-docs-atlas-overlay')).toHaveCount(0);
      await atlas.screenshot({path:testInfo.outputPath('combobox-shared-atlas-open.png'),animations:'disabled'});
      await preview.getByRole('combobox',{name:'Country'}).press('Escape');
      await expect(atlas.locator('[data-vf-docs-atlas-size]')).toHaveText('Selected part not visible');
    }
    const response=await request.get('/next/react/components/'+id+'/atlas.json');
    expect(response.ok()).toBe(true);
    expect((await response.json()).atlas.profile).toBe('box');
    await atlas.screenshot({path:testInfo.outputPath(id+'-shared-atlas-refined.png'),animations:'disabled'});
    await page.setViewportSize({width:375,height:900});
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await page.setViewportSize({width:1440,height:1000});
  }
});


test('Atlas default overview annotates meaningful live relationships without selecting a part', async ({page},testInfo)=>{
  test.setTimeout(90_000);
  await page.setViewportSize({width:1440,height:1000});
  for(const [id,expected] of [['input',['surface','editor','padding','focus']],['switch',['track','thumb','inset','travel','focus']],['tabs',['list','item','padding','gap','indicator','panel']],['combobox',['field','editor','content','actions','padding','popup','option','option-padding']]]){
    await page.goto('/next/react/components/'+id+'/');
    const atlas=page.getByRole('region',{name:'Component Atlas'});
    const facts=atlas.locator('[data-vf-docs-atlas-overview-fact]');
    for(const key of expected)await expect(atlas.locator('[data-vf-docs-atlas-overview-fact="'+key+'"]')).toHaveCount(1);
    await expect(atlas.locator('[data-vf-docs-atlas-overview-callout]').first()).toBeVisible();
    await expect(atlas.locator('[data-vf-docs-atlas-overview-callout]').nth(1)).toBeVisible();
    await atlas.screenshot({path:testInfo.outputPath(id+'-anatomy-default.png'),animations:'disabled'});
    if(id==='input'){
      const contentToggle=atlas.locator('[data-vf-docs-atlas-toggle="content"] input');
      await expect(contentToggle).toBeChecked();
      await contentToggle.uncheck();
      await expect(atlas.locator('[data-vf-docs-atlas-overview-callout="editor"]')).toHaveCount(0);
      await expect(atlas.locator('[data-vf-docs-atlas-overview-shape="editor"]')).toHaveCount(0);
      await expect(atlas.locator('[data-vf-docs-atlas-overview-fact="editor"]')).toBeVisible();
      await contentToggle.check();
      await expect(atlas.locator('[data-vf-docs-atlas-overview-shape="editor"]')).toHaveCount(1);
    }
    if(id==='switch'){
      await expect(atlas.locator('[data-vf-docs-atlas-overview-fact="travel"] dd')).toHaveText(/\d+(\.\d+)? px/);
      await expect(atlas.locator('[data-vf-docs-atlas-overview-shape="thumb"]')).toHaveCount(1);
      const range=await atlas.getByRole('region',{name:'Switch preview'}).locator('[data-vf-switch-track]').evaluate(node=>{const css=getComputedStyle(node),thumb=node.querySelector('[data-vf-switch-thumb]');return parseFloat(css.width)-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight)-parseFloat(css.borderLeftWidth)-parseFloat(css.borderRightWidth)-parseFloat(getComputedStyle(thumb).width);});
      await expect(atlas.locator('[data-vf-docs-atlas-overview-fact="travel"] dd')).toHaveText(Math.round(range*10)/10+' px');
    }
    if(id==='tabs'){
      await expect(atlas.locator('[data-vf-docs-atlas-overview-fact="indicator"] dd')).toHaveText(/\d+(\.\d+)? × 2 px/);
      await atlas.getByRole('region',{name:'Tabs preview'}).getByRole('tab',{name:'Billing'}).click();
      await expect(atlas.locator('[data-vf-docs-atlas-overview-shape="item"]')).toHaveCount(1);
      await atlas.screenshot({path:testInfo.outputPath('tabs-underline-overview.png'),animations:'disabled'});
      await atlas.getByRole('button',{name:'Atlas Pill',exact:true}).click();
      await expect(atlas.locator('[data-vf-docs-atlas-overview-fact="indicator"] dd')).toHaveText('Not rendered');
    }
    if(id==='combobox'){
      const relationships=atlas.getByRole('region',{name:'Component relationships'});
      const hrefs=await relationships.getByRole('link').evaluateAll(links=>links.map(link=>new URL(link.href).pathname));
      for(const target of ['components/chip','components/icon','patterns/loading','components/tag-group','components/text-field']) {
        const matched=hrefs.filter(href=>href.endsWith('/'+target+'/'));
        expect(matched).toHaveLength(1);
        expect((await page.request.get(matched[0])).ok()).toBe(true);
      }
      const preview=atlas.getByRole('region',{name:/ preview$/});
      const field=preview.locator('[data-vf-text-field-control]');
      const editor=preview.getByRole('combobox',{name:'Country'});
      const dimensions=await field.evaluate(node=>{const r=node.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' px';});
      await expect(atlas.locator('[data-vf-docs-atlas-overview-fact="field"] dd')).toHaveText(dimensions);
      const padding=await editor.evaluate(node=>{const css=getComputedStyle(node);return ['Top','Right','Bottom','Left'].map(side=>parseFloat(css['padding'+side])).join(' / ')+' px';});
      expect(padding).not.toBe('0 / 0 / 0 / 0 px');
      await expect(atlas.locator('[data-vf-docs-atlas-overview-fact="padding"] dd')).toHaveText(padding);
      await expect(atlas.locator('[data-vf-docs-atlas-overview-fact="popup"] dd')).toHaveText('Not visible');
      await expect(atlas.locator('[data-vf-docs-atlas-overview-fact="option-padding"] dd')).toHaveText('Not visible');
      await atlas.getByRole('region',{name:/ preview$/}).getByRole('combobox',{name:'Country'}).click();
      await expect(atlas.locator('[data-vf-docs-atlas-overview-fact="popup"] dd')).toHaveText(/\d+(\.\d+)? × \d+(\.\d+)? px/);
      const option=page.getByRole('listbox',{name:'Country'}).getByRole('option').first();
      const optionPadding=await option.evaluate(node=>{const css=getComputedStyle(node);return ['Top','Right','Bottom','Left'].map(side=>parseFloat(css['padding'+side])).join(' / ')+' px';});
      await expect(atlas.locator('[data-vf-docs-atlas-overview-fact="option-padding"] dd')).toHaveText(optionPadding);
      await atlas.screenshot({path:testInfo.outputPath('combobox-overview-open.png'),animations:'disabled'});
      await atlas.getByRole('region',{name:/ preview$/}).getByRole('combobox',{name:'Country'}).press('Escape');
    }
    await atlas.screenshot({path:testInfo.outputPath(id+'-anatomy-overview.png'),animations:'disabled'});
    await page.setViewportSize({width:375,height:900});
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await expect(facts.first()).toBeVisible();
    await atlas.screenshot({path:testInfo.outputPath(id+'-anatomy-overview-mobile.png'),animations:'disabled'});
    await page.setViewportSize({width:1440,height:1000});
  }
});
