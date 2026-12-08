import { test, expect } from '@playwright/test';
import { leadersConflict } from '../../measurement-callout-routing.mjs';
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
  await playground.getByRole('combobox', { name: 'Property group' }).selectOption('all');
  const preview = playground.getByRole('region', { name: 'Button preview' });
  const button = preview.getByRole('button', { name: 'Save changes' });
  const code = playground.getByRole('region', { name: 'Generated React usage' });
  await chooseConfigurationRadio(playground, 'secondary');
  await chooseConfigurationRadio(playground, 'lg');
  await expect(button).toHaveAttribute('data-vf-variant', 'secondary');
  await expect(button).toHaveAttribute('data-vf-size', 'lg');
  await expect(code).toContainText('variant="secondary"');
  await button.focus();
  await button.press('Space');
  await expect(preview.getByRole('status')).toHaveText('Activations: 1');
  await playground.getByRole('combobox', { name: 'Scenario' }).selectOption('Busy and disabled');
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
  await playground.getByRole('combobox', { name: 'Property group' }).selectOption('all');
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
  await playground.getByRole('combobox', { name: 'Property group' }).selectOption('all');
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
  await chooseConfigurationRadio(playground, 'ghost');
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
  await button.getByRole('combobox', { name: 'Property group' }).selectOption('all');
  const code = button.getByRole('region', { name: 'Generated React usage' });
  await button.getByRole('button', { name: 'With icon', exact: true }).click();
  await expect(code).toContainText('bookmarkIcon');
  await button.getByRole('button', { name: 'Reset playground' }).click();
  await expect(code).toHaveText("import { Button } from '@vyrnforge/react/button'; <Button type=\"button\">Save changes</Button>");
  await expect(code).not.toContainText(/Flow|Text|useState|Activations/);
  await chooseConfigurationRadio(button, 'secondary');
  await chooseConfigurationRadio(button, 'lg');
  await expect(code).toContainText('<Button type="button" variant="secondary" size="lg">Save changes</Button>');
  await chooseConfigurationRadio(button, 'icon only');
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
  await playground.getByRole('combobox', { name: 'Property group' }).selectOption('all');
  const preview = playground.getByRole('region', { name: 'Button preview' });
  await playground.getByText('Preview settings',{exact:true}).click();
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
  await playground.getByRole('combobox', { name: 'Property group' }).selectOption('all');
  await expect(playground.getByRole('radiogroup', { name: 'FAB variant' })).toHaveCount(0);
  await playground.getByRole('button', { name: 'FAB', exact: true }).click();
  await expect(playground.getByRole('radiogroup', { name: 'Variant', exact: true })).toHaveCount(0);
  await chooseConfigurationRadio(playground.getByRole('radiogroup', { name: 'FAB variant' }), 'secondary');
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
  await playground.getByRole('button', { name:'Inspect measurements',exact:true }).click();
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
  await expect(studio.getByRole('combobox', { name: 'Property group' })).toHaveValue('group-0');
  await expect(studio.getByRole('textbox',{ name:'Label',exact:true })).toHaveCount(0);
  await studio.getByRole('combobox', { name: 'Property group' }).selectOption('group-1');
  await studio.getByRole('textbox',{name:'Label',exact:true}).fill('Publish');
  const preview = studio.getByRole('region',{name:'Button preview'});
  const code = studio.getByRole('region',{name:'Generated React usage'});
  await expect(preview.getByRole('button',{name:'Publish'})).toBeVisible();
  await expect(code).toContainText('Publish');
  await studio.getByRole('combobox', { name: 'Property group' }).selectOption('group-2');
  await studio.getByRole('searchbox',{name:'Find properties'}).fill('size');
  await expect(studio.getByRole('combobox', { name: 'Property group' })).toHaveValue('all');
  await expect(studio.getByRole('radio',{name:'lg',exact:true})).toBeVisible();
  await studio.getByRole('searchbox',{name:'Find properties'}).fill('not-a-property');
  await expect(studio.getByText('No matching properties for this configuration.')).toBeVisible();
  await studio.getByRole('searchbox',{name:'Find properties'}).fill('');
  await preview.getByRole('button',{name:'Publish'}).click();
  await studio.getByText('Interaction inspector',{exact:true}).click();
  await expect(studio.getByRole('list',{name:'Preview events'})).toContainText('onClick');
  await studio.getByRole('button',{name:'Clear events'}).click();
  await expect(studio.getByText('Interact with the preview to see callbacks.')).toBeVisible();
  await studio.getByText('Preview settings',{exact:true}).click();
  await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
  await studio.getByRole('combobox',{name:'Preview width'}).selectOption('320');
  await expect(preview.locator('.vf-docs-studio-viewport')).toHaveAttribute('data-vf-theme','dark');
  await expect(code).not.toContainText(/ThemeScope|320px/);
  await studio.getByRole('button',{name:'Extended FAB',exact:true}).click();
  await expect(preview.locator('[data-vf-fab]')).toBeVisible();
  await expect(code).toContainText('extended');
  await expect(studio.getByRole('button', { name: 'Extended FAB', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await studio.getByRole('button',{name:'Reset playground'}).click();
  await expect(preview.getByRole('button',{name:'Save changes'})).toBeVisible();
  await expect(studio.getByRole('combobox', { name: 'Scenario' })).toHaveValue('');
  await expect(page.locator('[data-vf-docs-react-component="button"] > section > h2').first()).toHaveText('Playground');
  await page.setViewportSize({width:1440,height:1000});
  await studio.getByRole('combobox', { name: 'Property group' }).selectOption('group-0');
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

test('Component relationships replace the anatomy workspace and keep a single live preview', async ({page,request},testInfo)=>{
  test.setTimeout(90_000);
  for(const id of ['button','input','switch','tabs','combobox']){
    await page.setViewportSize({width:1440,height:1000});
    await page.goto('/next/react/components/'+id+'/');
    const playground=page.locator('[data-vf-docs-component-playground]');
    const relationships=playground.getByRole('region',{name:'Component relationships'});
    if (id === 'button') await expect(relationships).toHaveCount(0);
    else await expect(relationships).toBeVisible();
    await expect(playground.getByRole('region',{name:/ preview$/})).toHaveCount(1);
    await expect(playground.getByRole('region',{name:'Component Atlas'})).toHaveCount(0);
    await expect(playground.locator('[data-vf-docs-component-atlas], [data-vf-docs-atlas-magnifier], [data-vf-docs-atlas-overview-fact]')).toHaveCount(0);
    await expect(playground.getByText(/anatomy/i)).toHaveCount(0);
    await expect(playground.getByRole('button',{name:'Pick part in canvas'})).toHaveCount(0);
    await expect(playground.getByRole('region',{name:'Live measurements'})).toBeVisible();
    await expect(playground.getByRole('region',{name:'Generated React usage'})).toBeVisible();
    const response=await request.get('/next/react/components/'+id+'/relationships.json');
    expect(response.ok()).toBe(true);
    const payload=await response.json();
    expect(payload.unit).toBe('component:'+id);
    expect(payload).not.toHaveProperty('atlas');
    const hrefs=await relationships.getByRole('link').evaluateAll(links=>links.map(link=>link.href));
    expect(hrefs).toHaveLength(payload.componentRelations.length);
    for(const href of hrefs) {
      const url=new URL(href);
      if(url.origin===new URL(page.url()).origin) expect((await request.get(url.pathname)).ok(), href).toBe(true);
      else {
        expect(url.origin).toBe('https://github.com');
        expect(url.pathname).toMatch(/^\/vyrnforge\/vyrnforge-ui\/tree\/main\/product\/(?:components|patterns)\/.+\/(?:react|web)\/$/);
      }
    }
    if(id==='button'){
      expect(payload.componentRelations).toEqual([]);
      await expect(relationships).toHaveCount(0);
      await expect(playground.getByRole('region',{name:'Button preview'}).getByRole('button',{name:'Save changes'})).toBeVisible();
    }
    if(id==='combobox'){
      expect(payload.componentRelations.map(edge=>edge.target).sort()).toEqual(['component:chip','component:icon','component:tag-group','component:text-field','pattern:loading']);
      for(const target of ['components/chip','components/icon','patterns/loading','components/text-field']) expect(hrefs.filter(href=>href.endsWith('/'+target+'/'))).toHaveLength(1);
      expect(hrefs.filter(href=>href.endsWith('/tag-group/') || href.endsWith('/tag-group/react/'))).toHaveLength(1);
      const editor=playground.getByRole('region',{name:'Combobox preview'}).getByRole('combobox',{name:'Country'});
      await editor.click();
      await expect(page.getByRole('listbox',{name:'Country'})).toBeVisible();
      await editor.press('Escape');
      await expect(page.getByRole('listbox',{name:'Country'})).toBeHidden();
    }
    if (id !== 'button') await relationships.screenshot({path:testInfo.outputPath(id+'-relationships-desktop.png'),animations:'disabled'});
    await playground.screenshot({path:testInfo.outputPath(id+'-playground-measurements-desktop.png'),animations:'disabled'});
    await page.setViewportSize({width:375,height:900});
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    if (id === 'button') await expect(relationships).toHaveCount(0);
    else await expect(relationships).toBeVisible();
    await playground.screenshot({path:testInfo.outputPath(id+'-playground-measurements-mobile.png'),animations:'disabled'});
  }
});

test('Button playground retains usable preview at enlarged text size without anatomy', async ({page})=>{
  await page.setViewportSize({width:375,height:900});
  await page.goto('/next/react/components/button/');
  await page.evaluate(()=>{document.documentElement.style.fontSize='200%';});
  const playground=page.locator('[data-vf-docs-component-playground="Button"]');
  await expect(playground.getByRole('region',{name:'Button preview'}).getByRole('button',{name:'Save changes'})).toBeVisible();
  await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
});

test('Button measures the real box model independently of the component relationships', async ({page},testInfo)=>{
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/button/');
  const playground=page.locator('[data-vf-docs-component-playground="Button"]');
  await playground.getByRole('button',{name:'With icon',exact:true}).click();
  const inspectorToggle=playground.getByRole('button',{name:'Inspect measurements',exact:true});
  await expect(inspectorToggle).toHaveAttribute('aria-pressed','false');
  await expect(playground.getByRole('checkbox',{name:'Margin',exact:true})).toHaveCount(0);
  const specimen=playground.getByRole('region',{name:'Button preview'}).locator('[data-vf-button]');
  await specimen.click();
  await expect(playground.getByRole('region',{name:'Button preview'}).getByRole('status')).toHaveText('Activations: 1');
  await inspectorToggle.click();
  await expect(inspectorToggle).toHaveAttribute('aria-pressed','true');
  const measurements=playground.getByRole('region',{name:'Live measurements'});
  await expect(playground.getByRole('region',{name:'Button preview'}).getByRole('status')).toHaveText('Activations: 1');
  await expect(measurements.getByRole('heading',{name:'Button measurements'})).toBeVisible();
  await expect(measurements.locator('[data-vf-docs-measurement-size]')).toHaveText(/\d+(\.\d+)? × \d+(\.\d+)? CSS px/);
  for(const side of ['top','right','bottom','left']) {
    const marker=measurements.locator('[data-vf-docs-measurement-measure="padding-'+side+'"]');
    await expect.poll(async()=>Number(await marker.getAttribute('data-vf-docs-measurement-value'))).toBe(await specimen.evaluate((node,key)=>parseFloat(getComputedStyle(node).getPropertyValue('padding-'+key)),side));
  }
  await expect(measurements.getByRole('checkbox',{name:'Margin',exact:true})).toBeVisible();
  await measurements.getByRole('checkbox',{name:'Margin',exact:true}).check();
  await measurements.getByRole('checkbox',{name:'Padding',exact:true}).uncheck();
  await expect(measurements.locator('[data-vf-docs-measurement-layer="padding"]')).toHaveCount(0);
  await measurements.getByRole('checkbox',{name:'Padding',exact:true}).check();
  await expect(measurements.locator('[data-vf-docs-measurement-layer="padding"]')).toHaveCount(4);
  const size=await measurements.locator('[data-vf-docs-measurement-size]').textContent();
  await measurements.getByRole('button',{name:'Magnification 1×',exact:true}).click();
  await expect(measurements.locator('[data-vf-docs-measurement-size]')).toHaveText(size);
  await measurements.getByRole('button',{name:'Magnification 2×',exact:true}).click();
  await expect(measurements.locator('[data-vf-docs-measurement-size]')).toHaveText(size);
  await expect(measurements.getByRole('region',{name:'Component relationships'})).toHaveCount(0);
  await measurements.screenshot({path:testInfo.outputPath('button-live-box-model.png'),animations:'disabled'});
  await inspectorToggle.click();
  await expect(inspectorToggle).toHaveAttribute('aria-pressed','false');
  await expect(playground.getByRole('checkbox',{name:'Margin',exact:true})).toHaveCount(0);
  await expect(specimen).toBeVisible();
  await expect(playground.getByRole('region',{name:'Button preview'}).getByRole('status')).toHaveText('Activations: 1');
});


test('Intrinsic Checkbox and Avatar measurements retain CSS geometry at real magnification', async ({page},testInfo)=>{
  for(const id of ['checkbox','avatar']){
    await page.setViewportSize({width:1440,height:1000});
    await page.goto('/next/react/components/'+id+'/');
    const playground=page.locator('[data-vf-docs-component-playground]');
    const measurements=playground.getByRole('region',{name:'Live measurements'});
    const specimen=playground.getByRole('region',{name:/ preview$/}).locator('[data-vf-'+id+']');
    await expect(specimen).toHaveCount(1);
    await expect(playground.getByRole('region',{name:'Component relationships'})).toBeVisible();
    await expect(playground.getByText(/anatomy/i)).toHaveCount(0);
    const size=measurements.locator('[data-vf-docs-measurement-size]');
    await measurements.getByRole('button',{name:'Measurement SM',exact:true}).click();
    const cssSize=await specimen.evaluate(node=>{
      const css=getComputedStyle(node);return parseFloat(css.width)+' × '+parseFloat(css.height)+' CSS px';
    });
    await expect(size).toHaveText(cssSize);
    for(const factor of [1,2]){
      await measurements.getByRole('button',{name:'Magnification '+factor+'×',exact:true}).click();
      await expect(measurements.locator('[data-vf-docs-measurement-magnification]')).toHaveAttribute('data-vf-docs-measurement-magnification',String(factor));
      await expect.poll(()=>specimen.evaluate(node=>{
        const r=node.getBoundingClientRect(), css=getComputedStyle(node);
        return Math.round(r.width/parseFloat(css.width)*100)/100;
      })).toBe(factor);
      await expect(size).toHaveText(cssSize);
    }
    if(id==='checkbox'){
      const indicator=measurements.locator('[data-vf-docs-measurement-overview-fact="indicator"] dd');
      await expect(indicator).toHaveText(await specimen.evaluate(node=>{
        const css=getComputedStyle(node,'::before');return css.width+' × '+css.height+' (CSS)';
      }));
      await expect(measurements.locator('[data-vf-docs-measurement-overview-shape="indicator"]')).toHaveCount(0);
      await specimen.focus();await specimen.press('Space');await expect(specimen).toBeChecked();
      await expect(playground.getByRole('region',{name:'Generated React usage'})).toContainText('defaultChecked');
    }else{
      await expect(measurements.locator('[data-vf-docs-measurement-overview-fact="initials"]')).not.toContainText('Not visible');
      await measurements.getByRole('button',{name:'Measurement Square',exact:true}).click();
      await expect(specimen).toHaveCSS('border-top-left-radius','0px');
    }
    await measurements.screenshot({path:testInfo.outputPath(id+'-intrinsic-measurements-desktop.png'),animations:'disabled'});
    await page.setViewportSize({width:375,height:900});
    await playground.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
    await playground.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await expect(size).toHaveText(cssSize);
    const heading=playground.getByRole('region',{name:/ preview$/}).getByRole('heading',{name:'Preview',exact:true});
    await expect.poll(()=>heading.evaluate(node=>getComputedStyle(node).color)).toBe(await measurements.locator('.vf-docs-measurement-canvas').evaluate(node=>getComputedStyle(node).color));
    if(id==='checkbox'){
      await specimen.focus();
      await expect.poll(()=>specimen.evaluate(node=>{
        const text=node.closest('label').querySelector(':scope > [data-vf-text]');
        const a=node.getBoundingClientRect(), b=text.getBoundingClientRect(), css=getComputedStyle(node);
        const gap=Math.max(a.left-b.right,b.left-a.right);
        const scale=a.width/parseFloat(css.width);
        return gap >= (parseFloat(css.outlineWidth)+Math.max(0,parseFloat(css.outlineOffset)))*scale;
      })).toBe(true);
    }
    await measurements.screenshot({path:testInfo.outputPath(id+'-intrinsic-measurements-mobile-rtl-dark.png'),animations:'disabled'});
  }
});


test('Family measurement profiles preserve real native layout and conditional targets', async ({page},testInfo)=>{
  test.setTimeout(90_000);
  const formatBox=node=>{const r=node.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' px';};
  const routes=['radio','badge','chip','toggle-button'];
  for(const id of routes){
    await page.setViewportSize({width:1440,height:1000});
    await page.goto('/next/react/components/'+id+'/');
    const studio=page.locator('[data-vf-docs-component-playground]');
    const inspector=studio.getByRole('region',{name:'Live measurements'});
    const preview=studio.getByRole('region',{name:/ preview$/});
    const readout=inspector.locator('[data-vf-docs-measurement-size]');
    const fact=name=>inspector.locator('[data-vf-docs-measurement-overview-fact="'+name+'"] dd');
    await expect(studio.getByRole('region',{name:/ preview$/})).toHaveCount(1);
    await expect(studio.getByRole('region',{name:'Component relationships'})).toBeVisible();
    await expect(readout).toHaveText(/\d+(\.\d+)? × \d+(\.\d+)? CSS px/);
    await studio.getByRole('tab',{name:'All properties'}).click();
    if(id==='radio'){
      const standard=preview.getByRole('radio',{name:'Standard'});
      const express=preview.getByRole('radio',{name:'Express'});
      await expect(fact('target')).toHaveText(await standard.evaluate(formatBox));
      await standard.focus();await standard.press('ArrowRight');await expect(express).toBeChecked();
      await expect(fact('checked')).toHaveText(await express.evaluate(formatBox));
      await studio.getByRole('radio',{name:'none',exact:true}).check();
      await expect(fact('checked')).toHaveText('No checked option');
      await expect(inspector.locator('[data-vf-docs-measurement-state]')).not.toContainText('mixed');
      await page.emulateMedia({forcedColors:'active'});
      await expect(fact('indicator')).toHaveText('Not rendered');
      await page.emulateMedia({forcedColors:'none'});
    }else if(id==='badge'){
      const indicator=preview.locator('[data-vf-badge-indicator]');
      await expect(fact('indicator')).toHaveText(await indicator.evaluate(formatBox));
      await studio.getByRole('button',{name:'Status dot',exact:true}).click();
      await expect(fact('indicator')).toHaveText(await indicator.evaluate(formatBox));
      await studio.getByRole('tab',{name:'All properties'}).click();
      await studio.getByRole('checkbox',{name:'Invisible',exact:true}).check();
      await expect(indicator).toBeHidden();await expect(fact('indicator')).toHaveText('Not visible');
      await studio.getByRole('checkbox',{name:'Invisible',exact:true}).uncheck();
      await expect(fact('indicator')).toHaveText(await indicator.evaluate(formatBox));
    }else if(id==='chip'){
      await studio.getByRole('button',{name:'Removable avatar',exact:true}).click();
      const remove=preview.getByRole('button',{name:'Remove Engineering'});
      await expect(fact('remove')).toHaveText(await remove.evaluate(formatBox));
      await remove.click();
      await expect(readout).toHaveText('Specimen not visible');
      await expect(preview.getByRole('button',{name:'Restore'})).toBeFocused();
      await preview.getByRole('button',{name:'Restore'}).click();
      await expect(fact('remove')).toHaveText(await remove.evaluate(formatBox));
    }else{
      const toggle=preview.getByRole('button',{name:'Bookmark article'});
      await inspector.getByRole('button',{name:'Magnification 1×',exact:true}).click();
      await expect(readout).toHaveText((await toggle.evaluate(formatBox)).replace(' px',' CSS px'));
      const unscaled=await readout.textContent();
      await inspector.getByRole('button',{name:'Magnification 2×',exact:true}).click();
      await expect(readout).toHaveText(unscaled);
      await toggle.focus();await toggle.press('Space');
      await expect(toggle).toHaveAttribute('aria-pressed','true');
      await expect(inspector.locator('[data-vf-docs-measurement-state]')).toContainText('pressed');
      await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('defaultPressed');
    }
    if(id!=='toggle-button')await expect(inspector.locator('[data-vf-docs-measurement-magnification]')).toHaveAttribute('data-vf-docs-measurement-magnification','1');
    await inspector.screenshot({path:testInfo.outputPath(id+'-family-measurements-desktop.png'),animations:'disabled'});
    await page.setViewportSize({width:375,height:900});
    await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
    await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await inspector.screenshot({path:testInfo.outputPath(id+'-family-measurements-mobile-rtl-dark.png'),animations:'disabled'});
  }
});


test('Field measurement profiles follow real editors, step controls and popup lifecycle', async ({page},testInfo)=>{
  test.setTimeout(120_000);
  const geometry=node=>{const r=node.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' px';};
  const padding=node=>{const c=getComputedStyle(node);return [c.paddingTop,c.paddingRight,c.paddingBottom,c.paddingLeft].map(v=>parseFloat(v)||0).join(' / ')+' px';};
  for(const [id,root,editor,boxFact,paddingFact] of [
    ['textarea','data-vf-textarea','data-vf-textarea','surface','padding'],
    ['native-select','data-vf-native-select','data-vf-native-select','surface','padding'],
    ['text-field','data-vf-text-field','data-vf-text-field-value','editor','editor-padding'],
    ['number-field','data-vf-number-field-root','data-vf-number-field-input','editor','padding'],
    ['select','data-vf-select-field','data-vf-select-trigger','trigger','padding'],
  ]){
    await page.setViewportSize({width:1440,height:1000});
    await page.goto('/next/react/components/'+id+'/');
    const studio=page.locator('[data-vf-docs-component-playground]');
    const inspector=studio.getByRole('region',{name:'Live measurements'});
    const preview=studio.getByRole('region',{name:/ preview$/});
    const target=preview.locator('['+editor+']').first();
    const fact=name=>inspector.locator('[data-vf-docs-measurement-overview-fact="'+name+'"] dd');
    await expect(preview.locator('['+root+']')).toHaveCount(1);
    await expect(studio.getByRole('region',{name:'Component relationships'})).toBeVisible();
    await expect(inspector.locator('[data-vf-docs-measurement-magnification]')).toHaveAttribute('data-vf-docs-measurement-magnification','1');
    await expect(fact(boxFact)).toHaveText(await target.evaluate(geometry));
    await expect(fact(paddingFact)).toHaveText(await target.evaluate(padding));
    if(id==='textarea'){
      await studio.getByRole('button',{name:'Auto-expanding notes',exact:true}).click();
      await target.fill('One\nTwo\nThree\nFour\nFive');
      await expect(fact(boxFact)).toHaveText(await target.evaluate(geometry));
    }else if(id==='number-field'){
      await studio.getByRole('button',{name:'Decimal temperature',exact:true}).click();
      const increment=preview.locator('[data-vf-number-field-increment]');
      await expect(fact('increment')).toHaveText(await increment.evaluate(geometry));
      await increment.click();
      await expect(target).toHaveValue('-2.4');
    }else if(id==='text-field'){
      await studio.getByRole('button',{name:'Invalid',exact:true}).click();
      await expect(fact('error')).toHaveText(await preview.locator('[data-vf-text-field-error]').evaluate(geometry));
    }else if(id==='select'){
      await expect(fact('popup')).toHaveText('Not visible');
      await target.click();
      const popup=preview.locator('[data-vf-select-content]').first();
      await expect(popup).toBeVisible();
      await expect(fact('popup')).toHaveText(await popup.evaluate(geometry));
      await target.press('Escape');
      await expect(fact('popup')).toHaveText('Not visible');
    }
    await inspector.screenshot({path:testInfo.outputPath(id+'-field-measurements-desktop.png'),animations:'disabled'});
    await page.setViewportSize({width:375,height:900});
    await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
    await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await inspector.screenshot({path:testInfo.outputPath(id+'-field-measurements-mobile-rtl-dark.png'),animations:'disabled'});
  }
});


// Check actual component instances and observed DOM geometry. These do not
// replace the owner-specific behavior and accessibility suites.
async function assertNativeMeasurement(page,id,hook,testInfo,route='components',before){
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/'+route+'/'+id+'/');
  const studio=page.locator('[data-vf-docs-component-playground]');
  const inspector=studio.getByRole('region',{name:'Live measurements'});
  const preview=studio.getByRole('region',{name:/ preview$/});
  const specimen=preview.locator('['+hook+']').first();
  if(before)await before(studio,preview,inspector);
  await expect(specimen).toBeVisible();
  await expect(studio.getByRole('region',{name:'Component relationships'})).toBeVisible();
  await expect(inspector.locator('[data-vf-docs-measurement-magnification]')).toHaveAttribute('data-vf-docs-measurement-magnification','1');
  await expect.poll(async()=>({
    measured:await inspector.locator('[data-vf-docs-measurement-size]').textContent(),
    actual:await specimen.evaluate(node=>{const r=node.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' CSS px';})
  })).toEqual(expect.objectContaining({measured:expect.stringMatching(/\d+(\.\d+)? × \d+(\.\d+)? CSS px/),actual:expect.stringMatching(/\d+(\.\d+)? × \d+(\.\d+)? CSS px/)}));
  await expect.poll(async()=>{
    const actual=await specimen.evaluate(node=>{const r=node.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' CSS px';});
    return (await inspector.locator('[data-vf-docs-measurement-size]').textContent())===actual;
  }).toBe(true);
  await inspector.screenshot({path:testInfo.outputPath(id+'-native-measurement-desktop.png'),animations:'disabled'});
  await page.setViewportSize({width:375,height:900});
  await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
  await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
  await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await inspector.screenshot({path:testInfo.outputPath(id+'-native-measurement-mobile.png'),animations:'disabled'});
}

test('Native collection and composition measurement rollout',async({page},testInfo)=>{
  test.setTimeout(150_000);
  for(const [id,hook] of [['slider','data-vf-slider'],['rating','data-vf-rating-root'],['divider','data-vf-divider'],['list','data-vf-list'],['side-nav','data-vf-side-nav'],['pagination','data-vf-pagination-root'],['app-shell','data-vf-app-shell']]){
    await assertNativeMeasurement(page,id,hook,testInfo);
  }
});
test('Native feedback and loading measurement rollout',async({page},testInfo)=>{
  test.setTimeout(150_000);
  for(const [id,hook] of [['skeleton','data-vf-skeleton'],['progress','data-vf-progress'],['backdrop','data-vf-backdrop'],['status-indicator','data-vf-status-indicator'],['alert','data-vf-alert']]){
    await assertNativeMeasurement(page,id,hook,testInfo);
  }
  await assertNativeMeasurement(page,'loading','data-vf-loading',testInfo,'patterns');
  await assertNativeMeasurement(page,'toast','data-vf-toast-root',testInfo,'components',async(studio,preview)=>{
    await studio.getByRole('button',{name:'Persistent notification',exact:true}).click();
    await preview.getByRole('button',{name:'Show notification'}).click();
  });
});
test('Native overlay measurement targets remain real, including closed modal capture',async({page},testInfo)=>{
  test.setTimeout(150_000);
  for(const id of ['dialog','alert-dialog','drawer']){
    await page.setViewportSize({width:1440,height:1000});
    await page.goto('/next/react/components/'+id+'/');
    const studio=page.locator('[data-vf-docs-component-playground]');
    const inspector=studio.getByRole('region',{name:'Live measurements'});
    const preview=studio.getByRole('region',{name:/ preview$/});
    const readout=inspector.locator('[data-vf-docs-measurement-size]');
    await expect(readout).toHaveText('Specimen not visible');
    const trigger=preview.getByRole('button',{name:'Open '+id.replace('-',' ')});
    await trigger.click();
    const modal=preview.locator('[data-vf-'+id+'-root]');
    await expect(modal).toBeVisible();
    await expect.poll(()=>modal.evaluate(node=>node.matches(':modal'))).toBe(true);
    const dimensions=await modal.evaluate(node=>{const r=node.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' CSS px';});
    await expect(readout).toHaveText(dimensions);
    await page.screenshot({path:testInfo.outputPath(id+'-actual-native-open.png'),animations:'disabled'});
    await modal.getByRole('button',{name:id==='alert-dialog'?'Cancel':'Close',exact:true}).click();
    await expect(modal).toBeHidden();
    await expect(readout).toHaveText('Last open: '+dimensions);
    await expect(inspector.locator('[data-vf-docs-measurement-state]')).toContainText('not live');
    await expect(trigger).toBeFocused();
    await inspector.screenshot({path:testInfo.outputPath(id+'-last-observed-geometry.png'),animations:'disabled'});
    await page.setViewportSize({width:375,height:900});
    await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
    await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await trigger.click();
    await expect(modal).toBeVisible();
    await page.screenshot({path:testInfo.outputPath(id+'-actual-native-mobile.png'),animations:'disabled'});
    await modal.getByRole('button',{name:id==='alert-dialog'?'Cancel':'Close',exact:true}).click();
  }
  for(const [id,hook,popup] of [['tooltip','data-vf-tooltip-trigger','data-vf-tooltip-content'],['menu','data-vf-menu-trigger','data-vf-menu-content'],['context-menu','data-vf-context-menu-trigger','data-vf-context-menu-content'],['menubar','data-vf-menubar-root','data-vf-menu-content']]){
    await assertNativeMeasurement(page,id,hook,testInfo,'components',async(studio,preview,inspector)=>{
      const trigger=preview.locator('['+hook+']').first();
      if(id==='tooltip')await trigger.focus();
      else if(id==='context-menu')await trigger.click({button:'right'});
      else if(id==='menubar'){const file=preview.getByRole('menuitem',{name:'File',exact:true});await file.focus();await file.press('ArrowDown');}
      else await trigger.click();
      const surface=preview.locator('['+popup+']:popover-open').first();
      await expect(surface).toBeVisible();
      await expect(inspector.locator('[data-vf-docs-measurement-overview-fact="popup"] dd')).not.toHaveText('Not visible');
      await page.screenshot({path:testInfo.outputPath(id+'-actual-open-popup.png'),animations:'disabled'});
      await page.keyboard.press('Escape');
    });
  }
});

test('New guide Studios measure their public specimens, not documentation chrome',async({page},testInfo)=>{
  test.setTimeout(150_000);
  for(const [id,hook] of [['text','data-vf-text'],['code','data-vf-code'],['kbd','data-vf-kbd'],['icon','data-vf-icon'],['image','data-vf-image'],['layout','data-vf-flow'],['toggle-group','data-vf-toggle-group-root']]){
    await page.setViewportSize({width:1440,height:1000});
    await page.goto('/next/react/components/'+id+'/');
    const studio=page.locator('[data-vf-docs-component-playground]');
    const inspector=studio.getByRole('region',{name:'Live measurements'});
    const preview=studio.locator('[data-vf-docs-specimen-content]');
    const specimen=preview.locator('['+hook+']').first();
    await expect(specimen).toBeVisible();
    await expect(inspector.locator('[data-vf-docs-measurement-size]')).toHaveText(/\d+(\.\d+)? × \d+(\.\d+)? CSS px/);
    await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('@vyrnforge/react/'+id);
    await expect(studio.getByRole('region',{name:'Component relationships'})).toBeVisible();
    if(id==='text'){
      await studio.getByRole('button',{name:'Heading',exact:true}).click();
      await expect(preview.locator('h2[data-vf-text]')).toBeVisible();
    }
    if(id==='icon'){
      await inspector.getByRole('button',{name:'Magnification 1×',exact:true}).click();
      await expect.poll(()=>specimen.evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(0);
      const size=await specimen.evaluate(el=>{const r=el.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' CSS px';});
      await expect(inspector.locator('[data-vf-docs-measurement-size]')).toHaveText(size);
      await inspector.getByRole('button',{name:'Magnification 3×',exact:true}).click();
      await expect(inspector.locator('[data-vf-docs-measurement-size]')).toHaveText(size);
    }
    if(id==='image'){
      await specimen.scrollIntoViewIfNeeded();
      await expect.poll(()=>specimen.evaluate(el=>el.complete&&el.naturalWidth>0)).toBe(true);
      await studio.getByRole('button',{name:'Decorative',exact:true}).click();
      await expect(specimen).toHaveAttribute('alt','');
    }
    if(id==='layout'){
      await studio.getByRole('button',{name:'Intrinsic grid',exact:true}).click();
      await expect(preview.locator('[data-vf-auto-grid]')).toBeVisible();
    }
    if(id==='toggle-group'){
      await preview.getByRole('button',{name:'week',exact:true}).click();
      await expect(preview.getByRole('button',{name:'week',exact:true})).toHaveAttribute('aria-pressed','true');
    }
    await inspector.screenshot({path:testInfo.outputPath(id+'-guide-studio-desktop.png'),animations:'disabled'});
    await page.setViewportSize({width:375,height:900});
    await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
    await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await inspector.screenshot({path:testInfo.outputPath(id+'-guide-studio-mobile-rtl-dark.png'),animations:'disabled'});
  }
});

test('New selection and command guides use real native targets and generated usage',async({page},testInfo)=>{
  test.setTimeout(150_000);
  for(const [id,hook] of [['range-slider','data-vf-range-slider-root'],['segmented-control','data-vf-segmented-control-root'],['listbox','data-vf-listbox-root'],['multi-select','data-vf-multi-select-trigger'],['tag-group','data-vf-tag-group-root'],['split-button','data-vf-split-button-root'],['toolbar','data-vf-toolbar-root']]){
    await page.setViewportSize({width:1440,height:1000});
    await page.goto('/next/react/components/'+id+'/');
    const studio=page.locator('[data-vf-docs-component-playground]');
    const inspector=studio.getByRole('region',{name:'Live measurements'});
    const specimen=studio.locator('[data-vf-docs-specimen-content]');
    const target=specimen.locator('['+hook+']').first();
    await expect(target).toBeVisible();
    await expect.poll(async()=>{const actual=await target.evaluate(el=>{const r=el.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' CSS px';});return (await inspector.locator('[data-vf-docs-measurement-size]').textContent())===actual;}).toBe(true);
    await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('@vyrnforge/react/'+id);
    if(id==='range-slider'){const lower=specimen.getByRole('slider',{name:'Minimum price'});await lower.focus();await lower.press('ArrowRight');await expect(lower).toHaveValue('25');}
    if(id==='segmented-control'){await specimen.getByRole('radio',{name:'Grid'}).check();await expect(specimen.getByRole('radio',{name:'Grid'})).toBeChecked();}
    if(id==='listbox'){await specimen.getByRole('option',{name:'React'}).focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('Space');await expect(specimen.getByRole('option',{name:'Vue'})).toHaveAttribute('aria-selected','true');}
    if(id==='multi-select'){await specimen.getByRole('button',{name:'Choose frameworks'}).click();await expect(specimen.getByRole('listbox')).toBeVisible();await expect(inspector.locator('[data-vf-docs-measurement-overview-fact="popup"] dd')).not.toHaveText('Not visible');await page.keyboard.press('Escape');}
    if(id==='tag-group'){await specimen.getByRole('button',{name:'Remove Design'}).click();await expect(specimen.getByRole('button',{name:'Remove Design'})).toHaveCount(0);}
    if(id==='split-button'){await specimen.getByRole('button',{name:'More save options'}).click();await expect(specimen.getByRole('menuitem',{name:'Save as copy'})).toBeVisible();await page.keyboard.press('Escape');}
    if(id==='toolbar'){await specimen.getByRole('button',{name:'Bold'}).focus();await page.keyboard.press('ArrowRight');await expect(specimen.getByRole('button',{name:'Italic'})).toBeFocused();}
    await inspector.screenshot({path:testInfo.outputPath(id+'-additional-guide-desktop.png'),animations:'disabled'});
    await page.setViewportSize({width:375,height:900});
    await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
    await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await inspector.screenshot({path:testInfo.outputPath(id+'-additional-guide-mobile.png'),animations:'disabled'});
  }
});

test('Remaining field, disclosure, overlay and native-control guides use real public specimens',async({page},testInfo)=>{
  test.setTimeout(180_000);
  for(const [id,hook] of [["color-picker","data-vf-color-picker-root"],["file-uploader","data-vf-file-uploader-root"],["otp-field","data-vf-otp-field-root"],["password-field","data-vf-password-field-root"],["search-field","data-vf-search-field-root"],["carousel","data-vf-carousel-root"],["accordion","data-vf-accordion-root"],["disclosure","data-vf-disclosure-root"],["split-panel","data-vf-split-panel-root"],["popover","data-vf-popover-trigger"],["preview-card","data-vf-preview-card-trigger"],["file-input","data-vf-file-input"],["link","data-vf-link"]]){
    await page.setViewportSize({width:1440,height:1000});
    await page.goto('/next/react/components/'+id+'/');
    const studio=page.locator('[data-vf-docs-component-playground]');
    const inspector=studio.getByRole('region',{name:'Live measurements'});
    const specimen=studio.locator('[data-vf-docs-specimen-content]');
    const target=specimen.locator('['+hook+']').first();
    await expect(target).toBeVisible();
    await expect.poll(async()=>{const actual=await target.evaluate(el=>{const r=el.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' CSS px';});return (await inspector.locator('[data-vf-docs-measurement-size]').textContent())===actual;}).toBe(true);
    await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('@vyrnforge/react/'+id);
    if(id==='color-picker'){await specimen.getByRole('textbox',{name:'Color value'}).fill('#123456');await expect(specimen.locator('[data-vf-color-picker-input]')).toHaveValue('#123456');}
    if(id==='file-input'||id==='file-uploader'){const input=specimen.locator('input[type=file]');await input.setInputFiles({name:'example.txt',mimeType:'text/plain',buffer:Buffer.from('Example only')});await expect.poll(()=>input.evaluate(el=>el.files.length)).toBe(1);}
    if(id==='otp-field'){const input=specimen.getByRole('textbox',{name:'Example verification code'});await input.fill('1234');await expect(input).toHaveValue('1234');}
    if(id==='password-field'){const input=specimen.locator('[data-vf-password-field-input]');await input.fill('example-only');await specimen.getByRole('button',{name:'Show password'}).click();await expect(input).toHaveAttribute('type','text');await specimen.getByRole('button',{name:'Hide password'}).click();await input.clear();}
    if(id==='search-field'){await specimen.getByRole('button',{name:'Clear search'}).click();await expect(specimen.getByRole('searchbox')).toHaveValue('');}
    if(id==='carousel'){await specimen.getByRole('button',{name:'Next'}).click();await expect(specimen.getByRole('group',{name:'2 of 3'})).toBeVisible();}
    if(id==='accordion'){await specimen.getByRole('button',{name:'Details'}).click();await expect(specimen.getByText('Details content.',{exact:true})).toBeVisible();}
    if(id==='disclosure'){await specimen.getByRole('button',{name:'Details'}).click();await expect(specimen.getByText('Additional information.',{exact:true})).toBeVisible();}
    if(id==='split-panel'){const handle=specimen.getByRole('separator',{name:'Primary pane'});await handle.focus();await handle.press('ArrowRight');await expect(handle).toHaveAttribute('aria-valuenow','51');}
    if(id==='popover'||id==='preview-card'){if(id==='popover')await target.click();else await target.focus();await expect(specimen.locator(id==='popover'?'[data-vf-popover-content]':'[data-vf-preview-card-content]')).toBeVisible();await expect(inspector.locator('[data-vf-docs-measurement-overview-fact="surface"] dd')).not.toHaveText('Not visible');await page.keyboard.press('Escape');}
    if(id==='link'){await expect(target).toHaveAttribute('href','#studio-link-destination');await target.focus();}
    await inspector.screenshot({path:testInfo.outputPath(id+'-remaining-guide-desktop.png'),animations:'disabled'});
    await page.setViewportSize({width:375,height:900});
    await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
    await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await inspector.screenshot({path:testInfo.outputPath(id+'-remaining-guide-mobile.png'),animations:'disabled'});
  }
});


test('Shared measurement leaders avoid crossings and retain accessible readouts across component families',async({page},testInfo)=>{
  test.setTimeout(180_000);
  const ids=['switch','checkbox','radio','tabs','combobox','select','multi-select','toolbar','split-button','tag-group','popover','app-shell'];
  async function assertRouting(inspector){
    const overlay=inspector.locator('.vf-docs-measurement-overview-overlay');
    await expect(overlay).toHaveAttribute('data-vf-docs-measurement-routed',/^\d+$/);
    const routes=await overlay.locator('[data-vf-docs-measurement-overview-callout]').evaluateAll(groups=>groups.map(group=>{
      const path=group.querySelector('path');
      const start=path.getPointAtLength(0);
      const end=path.getPointAtLength(path.getTotalLength());
      return {id:group.getAttribute('data-vf-docs-measurement-overview-callout'),segment:[{x:start.x,y:start.y},{x:end.x,y:end.y}],compact:group.getAttribute('data-compact')==='true'};
    }));
    for(let i=0;i<routes.length;i++)for(let j=i+1;j<routes.length;j++){
      expect(leadersConflict(routes[i].segment,routes[j].segment,5.9),routes[i].id+' / '+routes[j].id).toBe(false);
    }
    for(const route of routes)await expect(inspector.locator('[data-vf-docs-measurement-overview-fact="'+route.id+'"] dd')).not.toBeEmpty();
    // Check actual painted text/marker bounds and leader paths against the
    // Preview heading, not its full-width containing block. Reflow may
    // schedule a measurement frame after the viewport/theme change.
    await expect(inspector.locator('.vf-docs-component-playground-preview > h3')).toBeVisible();
    await expect.poll(async()=>{
      const painted=await inspector.evaluate(region=>{
        const heading=region.querySelector('.vf-docs-component-playground-preview > h3');
        const range=document.createRange();
        range.selectNodeContents(heading);
        const bounds=rect=>({x:rect.left,y:rect.top,width:rect.width,height:rect.height});
        return {
          heading:[...range.getClientRects()].map(bounds),
          callouts:[...region.querySelectorAll('[data-vf-docs-measurement-overview-callout]')].map(group=>{
            const path=group.querySelector('path'),matrix=path.getScreenCTM();
            const screen=p=>{const q=new DOMPoint(p.x,p.y).matrixTransform(matrix);return {x:q.x,y:q.y};};
            return {id:group.getAttribute('data-vf-docs-measurement-overview-callout'),
              segment:[screen(path.getPointAtLength(0)),screen(path.getPointAtLength(path.getTotalLength()))],
              labels:[...group.querySelectorAll('text,.vf-docs-measurement-callout-marker rect')].map(node=>bounds(node.getBoundingClientRect()))};
          })
        };
      });
      const overlap=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
      return painted.callouts.filter(callout=>painted.heading.some(r=>{
        const a={x:r.x,y:r.y},b={x:r.x+r.width,y:r.y},c={x:r.x+r.width,y:r.y+r.height},d={x:r.x,y:r.y+r.height};
        const inside=p=>p.x>=a.x&&p.x<=c.x&&p.y>=a.y&&p.y<=c.y;
        return callout.labels.some(label=>overlap(label,r))||callout.segment.some(inside)||
          [[a,b],[b,c],[c,d],[d,a]].some(edge=>leadersConflict(edge,callout.segment,.1));
      })).map(callout=>callout.id);
    }).toEqual([]);
    return routes;
  }
  for(const id of ids){
    await page.setViewportSize({width:1440,height:1000});
    await page.goto('/next/react/components/'+id+'/');
    const studio=page.locator('[data-vf-docs-component-playground]');
    const inspector=studio.getByRole('region',{name:'Live measurements'});
    await expect(inspector.locator('[data-vf-docs-measurement-size]')).toHaveText(/\d+(\.\d+)? × \d+(\.\d+)? CSS px/);
    // Retain measured values, including unrouted facts.
    const facts=inspector.locator('[data-vf-docs-measurement-overview-fact]');
    expect(await facts.count()).toBeGreaterThan(0);
    const routes=await assertRouting(inspector);
    if(id==='switch'){
      expect(routes.length).toBeGreaterThanOrEqual(3);
      const focus=inspector.locator('[data-vf-docs-measurement-overview-fact="focus"] dd');
      if((await focus.textContent())==='On keyboard focus')await expect(inspector.locator('[data-vf-docs-measurement-overview-callout="focus"]')).toHaveCount(0);
      const highlight=inspector.getByRole('button',{name:'2 Thumb',exact:true});
      await highlight.focus();
      await expect(inspector.locator('[data-vf-docs-measurement-overview-shape="thumb"]')).toHaveAttribute('data-active','true');
      await highlight.press('Space');
      await expect(highlight).toHaveAttribute('aria-pressed','true');
      await highlight.evaluate(el=>el.blur());
      await expect(inspector.locator('[data-vf-docs-measurement-overview-shape="thumb"]')).toHaveAttribute('data-active','true');
      await highlight.press('Space');
      await expect(highlight).toHaveAttribute('aria-pressed','false');
      await highlight.evaluate(el=>el.blur());
      await page.mouse.move(0,0);
      await inspector.getByRole('button',{name:'Magnification 2×',exact:true}).click();
      await assertRouting(inspector);
      await inspector.getByRole('button',{name:'Magnification fit',exact:true}).click();
    }
    await inspector.locator('.vf-docs-measurement-frame').screenshot({path:testInfo.outputPath(id+'-clean-callouts-desktop.png'),animations:'disabled'});
    await page.setViewportSize({width:375,height:900});
    await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
    await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await assertRouting(inspector);
    await expect(facts.first().locator('dd')).not.toBeEmpty();
    await inspector.locator('.vf-docs-measurement-frame').screenshot({path:testInfo.outputPath(id+'-clean-callouts-mobile-rtl-dark.png'),animations:'disabled'});
  }
});

test('Button guide preview-first pilot preserves accessible reflow and theme adaptation', async ({page},testInfo)=>{
  await page.goto('/next/react/components/button/');
  const family=page.locator('[data-vf-docs-family-studio]');
  const playground=family.locator('[data-vf-docs-component-playground]');
  const preview=playground.getByRole('region',{name:'Button preview'});
  await expect(playground.getByRole('button',{name:'Inspect measurements'})).toBeEnabled();
  await expect(playground.getByRole('combobox',{name:'Preview appearance'})).toHaveCount(0);
  await expect(playground.getByRole('button',{name:'Load Studio theme'})).toHaveCount(0);
  const presentations=playground.getByRole('group',{name:'Presentation'});
  const code=playground.getByRole('region',{name:'Generated React usage'});
  const action=preview.getByRole('button',{name:'Save changes'});
  await expect(action).toHaveCSS('min-height','40px');
  await expect(code).not.toContainText('bookmarkIcon');
  await presentations.getByRole('button',{name:'Icon Button',exact:true}).press('Enter');
  await expect(preview.getByRole('button',{name:'Bookmark'})).toHaveAttribute('data-vf-icon-only','');
  await expect(code).toContainText('iconOnly');
  await presentations.getByRole('button',{name:'FAB',exact:true}).click();
  await expect(preview.getByRole('button',{name:'Save bookmark'})).toHaveAttribute('data-vf-fab','');
  await expect(code).toContainText('import { Fab }');
  await presentations.getByRole('button',{name:'Extended FAB',exact:true}).click();
  await expect(preview.getByRole('button',{name:'Create project'})).not.toHaveAttribute('data-vf-icon-only','');
  await expect(code).toContainText('extended');
  await presentations.getByRole('button',{name:'Standard Button',exact:true}).click();
  await expect(action).not.toHaveAttribute('data-vf-icon-only','');
  await expect(code).not.toContainText('bookmarkIcon');
  for(const width of [1440,768,375]){
    await page.setViewportSize({width,height:1000});
    for(const theme of ['light','dark']){
      await page.evaluate(theme=>{document.documentElement.dataset.vfTheme=theme;},theme);
      await expect(preview.getByRole('button',{name:'Save changes'})).toBeVisible();
      await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      await page.locator('[data-vf-docs-react-component="button"] > header').scrollIntoViewIfNeeded();
      await page.screenshot({path:testInfo.outputPath('button-guide-identity-'+width+'-'+theme+'.png'),animations:'disabled'});
      await family.scrollIntoViewIfNeeded();
      await page.screenshot({path:testInfo.outputPath('button-guide-pilot-'+width+'-'+theme+'.png'),animations:'disabled'});
    }
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>{document.documentElement.dir='rtl';document.documentElement.style.fontSize='200%';});
  await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await expectNoAxeViolations(page,{include:'[data-vf-docs-family-studio]',tags:['wcag2a','wcag2aa','wcag21aa']});
});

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

test('Developer Studio review: Button inspector and generated usage stay synchronized', async ({ page }) => {
  await page.goto('/next/react/components/button/?studio=developer');
  const studio = page.locator('[data-vf-docs-developer-studio]');
  await studio.getByRole('combobox', { name: 'Property group' }).selectOption('all');
  await chooseConfigurationRadio(studio, 'secondary');
  const preview = studio.getByRole('region', { name: 'Button preview' });
  await expect(preview.getByRole('button', { name: 'Save changes' })).toHaveAttribute('data-vf-variant', 'secondary');
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('variant="secondary"');
  await preview.getByRole('button', { name: 'Save changes' }).focus();
  await preview.getByRole('button', { name: 'Save changes' }).press('Space');
  await expect(preview.getByRole('status')).toHaveText('Activations: 1');
  await studio.getByRole('button', { name: 'Inspect measurements' }).click();
  await expect(preview.getByRole('status')).toHaveText('Activations: 1');
  await studio.getByRole('button', { name: 'Reset playground' }).click();
  await expect(preview.getByRole('status')).toBeEmpty();
});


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


test('Compact Button pilot: inherited density and explicit medium agree with generated usage', async ({ page }) => {
  await page.goto('/next/react/components/button/');
  const studio = page.locator('[data-vf-docs-component-playground="Button"]');
  await studio.getByRole('combobox', { name: 'Property group' }).selectOption('all');
  const preview = studio.getByRole('region', { name: 'Button preview' });
  const button = preview.getByRole('button', { name: 'Save changes' });
  const code = studio.getByRole('region', { name: 'Generated React usage' });
  await studio.locator('.vf-docs-review-environment > summary').click();
  await studio.getByRole('combobox', { name: 'Preview density' }).selectOption('compact');
  await expect(button).not.toHaveAttribute('data-vf-size', /.+/);
  await expect(button).toHaveCSS('min-height', '32px');
  await expect(code).not.toContainText('size=');
  await chooseConfigurationRadio(studio, 'md');
  await expect(button).toHaveAttribute('data-vf-size', 'md');
  await expect(button).toHaveCSS('min-height', '40px');
  await expect(code).toContainText('size="md"');
});


test('Button visual editors retain keyboard selection, help and preview environment parity', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/button/');
  const studio = page.locator('[data-vf-docs-developer-studio]');
  await expect(studio.getByRole('button', { name: 'Reset playground' })).toBeEnabled();
  const variant = studio.getByRole('radiogroup', { name: 'Variant', exact: true });
  await variant.getByRole('radio', { name: 'primary', exact: true }).focus();
  await expect(variant.getByRole('tooltip', { name: 'primary', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(variant.getByRole('tooltip', { name: 'primary', exact: true })).toBeHidden();
  await page.keyboard.press('ArrowRight');
  await expect(variant.getByRole('radio', { name: 'secondary', exact: true })).toBeChecked();
  const source = studio.getByRole('region', { name: 'Generated React usage' });
  await expect(source).toContainText('variant="secondary"');
  const before = await source.innerText();
  const theme = studio.getByRole('radiogroup', { name: 'Quick preview appearance' });
  await chooseConfigurationRadio(theme, 'Dark preview');
  await expect(studio.locator('.vf-docs-studio-viewport')).toHaveAttribute('data-vf-theme', 'dark');
  await expect(source).toHaveText(before);
  await studio.locator('summary[aria-label="Help for Variant"]').click();
  await expect(studio.getByText('Primary is the main action', { exact: false })).toBeVisible();
  await studio.locator('summary[aria-label="Help for Variant"]').click();
  await page.screenshot({ path: testInfo.outputPath('button-visual-editor-desktop.png'), fullPage: true });
  await studio.getByRole('button', { name: 'FAB', exact: true }).click();
  await expect(studio.getByRole('radiogroup', { name: 'FAB shape' })).toBeVisible();
  await chooseConfigurationRadio(studio.getByRole('radiogroup', { name: 'FAB shape' }), 'round');
  await expect(source).toContainText('shape="round"');
  await page.setViewportSize({ width: 375, height: 900 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await expectNoAxeViolations(page, { include: '[data-vf-docs-developer-studio]', tags: ['wcag2a', 'wcag2aa', 'wcag21aa'] });
  await studio.screenshot({ path: testInfo.outputPath('button-visual-editor-fab-mobile.png') });
});
