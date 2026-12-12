import { test, expect } from '@playwright/test';

test('typed React editor tokens reach every native Input mode and specialized editor', async ({ page }) => {
  await page.goto('/components/input/react-token-audit.html');
  const modes = ['text', 'email', 'password', 'search', 'tel', 'url', 'number', 'date', 'time', 'datetime-local', 'month', 'week', 'color'];
  for (const scope of ['central', 'local']) {
    const root = page.locator('#' + scope);
    const names = [...modes, 'textarea', 'special-number', 'special-password', 'special-search', 'special-color', 'special-otp-continuous', 'special-combo', 'select', 'file'];
    for (const name of names) {
      const input = root.locator('[data-token-audit="' + name + '"]');
      await expect(input, name).toHaveCSS('border-top-left-radius', '11px');
      await expect(input, name).toHaveCSS('background-color', 'rgb(242, 243, 244)');
      await expect(input, name).toHaveCSS('border-top-color', 'rgb(35, 69, 103)');
      await expect(input, name).toHaveCSS('font-size', '18px');
    }
    // Segmented OTP projects editor decoration onto visible slots; the
    // single native input deliberately stays transparent. The continuous
    // witness above still verifies all four shared editor tokens.
    const otp = root.locator('[data-vf-otp-field-presentation]').filter({
      has: page.locator('[data-token-audit="special-otp"]'),
    });
    const native = otp.locator('input[data-vf-otp-field-input]');
    const slots = otp.locator('[data-vf-otp-field-slot]');
    await expect(native).toHaveCount(1);
    await expect(slots).toHaveCount(6);
    await expect(native).toHaveCSS('border-top-left-radius', '0px');
    await expect(native).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    for (const slot of await slots.all()) {
      await expect(slot).toBeVisible();
      await expect(slot).toHaveCSS('border-top-left-radius', '11px');
      await expect(slot).toHaveCSS('background-color', 'rgb(242, 243, 244)');
      await expect(slot).toHaveCSS('border-top-color', 'rgb(35, 69, 103)');
    }
    await expect(otp.locator('[data-vf-otp-field-slots]')).toHaveAttribute('aria-hidden', 'true');
    await expect(root.locator('[data-token-audit="special-otp-continuous"]')).toBeVisible();
    for (const name of [...modes.map(type => 'field-' + type), 'auto']) {
      const input = root.locator('[data-token-audit="' + name + '"]');
      const shell = root.locator('[data-vf-text-field-control]').filter({ has: page.locator('[data-token-audit="' + name + '"]') });
      await expect(shell, name).toHaveCSS('border-top-left-radius', '11px');
      await expect(shell, name).toHaveCSS('background-color', 'rgb(242, 243, 244)');
      await expect(input, name).toHaveCSS('font-size', '18px');
    }
    await expect(root.locator('[data-token-audit="instance"]')).toHaveCSS('font-size', '20px');
    const placeholder = await root.locator('[data-token-audit="text"]').evaluate(el => getComputedStyle(el, '::placeholder').fontSize);
    expect(placeholder).toBe('14px');
  }
  await expect(page.locator('[data-token-audit="outside"]')).not.toHaveCSS('border-top-left-radius', '11px');
});

test('native editors and buttons compose at shared comfortable and compact sizes', async ({ page }, testInfo) => {
  await page.goto('/components/input/react-token-audit.html');
  for (const density of ['comfortable', 'compact']) {
    const root = page.locator('[data-geometry="' + density + '"]');
    for (const [size, height, inset] of [
      ['auto', density === 'compact' ? 32 : 40, density === 'compact' ? 8 : 12],
      ['sm', 32, 8],
      ['md', 40, 12],
      ['lg', 48, 16],
    ]) {
      const row = root.locator('[data-geometry-size="' + size + '"]');
      for (const editor of [row.locator('[data-vf-input]').first(), row.locator('[data-vf-native-select]')]) {
        await expect(editor).toHaveCSS('min-height', height + 'px');
        await expect(editor).toHaveCSS('padding-inline-start', inset + 'px');
        expect((await editor.boundingBox()).height, `${density}/${size} ${await editor.getAttribute('aria-label')}`).toBeCloseTo(height, 0);
      }
      for (const [surface, editor] of [
        [row.locator('[data-vf-text-field-control]'), row.locator('[data-vf-text-field-value]')],
        [row.locator('[data-vf-select-control]'), row.locator('[data-vf-select-trigger]')],
      ]) {
        await expect(editor).toHaveCSS('padding-inline-start', inset + 'px');
        expect((await surface.boundingBox()).height).toBeCloseTo(height, 0);
      }
      const button = row.getByRole('button', { name: 'Apply' });
      const toggle = row.getByRole('button', { name: 'Pin' });
      const switchTarget = row.getByRole('switch');
      for (const control of [button, toggle, switchTarget]) {
        expect((await control.boundingBox()).height, density + '/' + size).toBeCloseTo(height, 0);
      }
      for (const control of [button, toggle, row.locator('[data-vf-switch-presentation]')]) {
        if (size === 'auto') await expect(control).not.toHaveAttribute('data-vf-size');
        else await expect(control).toHaveAttribute('data-vf-size', size);
      }
      const track = row.locator('[data-vf-switch-track]');
      expect((await track.boundingBox()).height).toBeCloseTo(size === 'sm' ? 20 : size === 'lg' ? 28 : 24, 0);
    }
    const popups = root.locator('[data-vf-select-content]');
    await expect(popups).toHaveCount(4);
    for (const popup of await popups.all()) {
      await expect(popup).toBeHidden();
      await expect(popup).toHaveCSS('display', 'none');
    }
    const trigger = root.locator('[data-geometry-size="md"] [data-vf-select-trigger]');
    const popup = root.locator('[data-geometry-size="md"] [data-vf-select-content]');
    await trigger.click();
    await expect(popup).toBeVisible();
    await expect(popup).toHaveCSS('display', 'grid');
    await page.keyboard.press('Escape');
    await expect(popup).toBeHidden();
    await root.screenshot({ path: testInfo.outputPath('control-geometry-' + density + '.png'), animations: 'disabled' });
    const native = root.locator('[data-geometry-size="sm"] [data-vf-native-select]');
    await native.focus();
    await expect(native).toBeFocused();
  }
  await page.setViewportSize({ width: 320, height: 900 });
  const compact = page.locator('[data-geometry="compact"]');
  await compact.evaluate(el => { el.dir = 'rtl'; el.setAttribute('data-vf-theme', 'dark'); });
  await expect(compact.locator('[data-geometry-size="auto"] [data-vf-native-select]')).toHaveCSS('padding-inline-start', '8px');
  await expect(compact.locator('[data-geometry-size="md"]').getByRole('button', { name: 'Apply' })).toHaveCSS('min-height', '40px');
  await compact.screenshot({ path: testInfo.outputPath('control-geometry-compact-rtl-dark.png'), animations: 'disabled' });
});

test('shared focus stays neutral and attached without suppressing keyboard focus', async ({ page }, testInfo) => {
  await page.goto('/components/input/react-token-audit.html');
  const root = page.locator('[data-geometry="comfortable"]');
  const row = root.locator('[data-geometry-size="auto"]');
  const input = row.locator('[data-vf-input]').first();
  const native = row.locator('[data-vf-native-select]');
  const field = row.locator('[data-vf-text-field-control]');
  const fieldInput = row.locator('[data-vf-text-field-value]');
  const button = row.getByRole('button', { name: 'Apply' });
  for (const [theme, color] of [['light', 'rgb(24, 24, 27)'], ['dark', 'rgb(250, 250, 250)']]) {
    await root.evaluate((el, value) => el.setAttribute('data-vf-theme', value), theme);
    await input.click();
    await expect(input).toBeFocused();
    await expect(input).toHaveCSS('outline-color', color);
    await expect(input).toHaveCSS('outline-width', '2px');
    await expect(input).toHaveCSS('outline-offset', '0px');
    await page.keyboard.press('Tab');
    await expect(native).toBeFocused();
    await expect(native).toHaveCSS('outline-color', color);
    await expect(native).toHaveCSS('outline-offset', '0px');
    await fieldInput.click();
    await expect(field).toHaveCSS('outline-color', color);
    await expect(field).toHaveCSS('outline-width', '2px');
    await expect(fieldInput).toHaveCSS('outline-style', 'none');
    await root.screenshot({ path: testInfo.outputPath('neutral-focus-' + theme + '.png'), animations: 'disabled' });
    await button.click();
    await expect(button).not.toHaveCSS('outline-style', 'solid');
    await fieldInput.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
    await expect(button).toHaveCSS('outline-color', color);
    await expect(button).toHaveCSS('outline-width', '2px');
  }
  await page.emulateMedia({ forcedColors: 'active' });
  await input.focus();
  await expect(input).toHaveCSS('outline-style', 'solid');
  await expect(input).toHaveCSS('outline-width', '2px');
});

test('specialized editors preserve inherited and explicit geometry without flattening native target exceptions', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/components/input/react-token-audit.html');
  const toolbarMeasurements = [];
  for (const density of ['comfortable', 'compact']) {
    const root = page.locator('[data-specialized-geometry="' + density + '"]');
    const inheritedHeight = density === 'comfortable' ? 40 : 32;
    for (const [size, height, inset] of [
      ['auto', inheritedHeight, density === 'comfortable' ? 12 : 8],
      ['sm', 32, 8], ['md', 40, 12], ['lg', 48, 16],
    ]) {
      const row = root.locator('[data-specialized-size="' + size + '"]');
      for (const name of ['number', 'autocomplete']) {
        const field = row.locator('[data-specialized-control="' + name + '"] [data-vf-text-field-control]');
        await expect(field).toBeVisible();
        expect((await field.boundingBox()).height, density + '/' + size + '/' + name).toBeCloseTo(height, 0);
        await expect(field.locator('[data-vf-text-field-value]')).toHaveCSS('padding-inline-start', inset + 'px');
      }
      const notes = row.getByRole('textbox', { name: 'Notes' });
      await expect(notes).toHaveCSS('min-height', height + 'px');
      await expect(notes).toHaveCSS('padding-inline-start', inset + 'px');
      // Multiline content is not a single-line editor.
      expect((await notes.boundingBox()).height).toBeGreaterThan(height);
      for (const choice of [row.getByRole('checkbox'), row.getByRole('radio')]) {
        const bounds = await choice.boundingBox();
        expect(bounds.width).toBeGreaterThanOrEqual(24);
        expect(bounds.height).toBeGreaterThanOrEqual(24);
        expect(bounds.height).toBeCloseTo(size === 'lg' ? 28 : 24, 0);
      }
    }
    const stacked = root.locator('[data-specialized-stacked]');
    for (const action of [stacked.getByRole('button', { name: 'Increase quantity' }), stacked.getByRole('button', { name: 'Decrease quantity' })]) {
      const bounds = await action.boundingBox();
      expect(bounds.height).toBeGreaterThanOrEqual(24);
      expect(bounds.width).toBeGreaterThanOrEqual(24);
    }
    for (const item of await root.locator('[data-vf-segmented-control-item]').all()) {
      expect((await item.boundingBox()).height).toBeCloseTo(inheritedHeight, 0);
    }
    const commands = root.locator('[data-specialized-command-row]');
    const toolbar = commands.getByRole('button', { name: 'Refresh' });
    const target = await toolbar.boundingBox();
    const sibling = await commands.getByRole('button', { name: 'Apply' }).boundingBox();
    expect(target.height).toBeCloseTo(inheritedHeight, 0);
    expect(sibling.height).toBeCloseTo(inheritedHeight, 0);
    expect(target.y + target.height / 2).toBeCloseTo(sibling.y + sibling.height / 2, 0);
    expect(target.width).toBeGreaterThanOrEqual(24);
    await expect(toolbar).toHaveCSS('font-size', '15px');
    toolbarMeasurements.push({ density, toolbarHeight: target.height, buttonHeight: sibling.height });
    const nested = root.locator('[data-specialized-nested]');
    expect((await nested.locator('[data-vf-text-field-control]').boundingBox()).height).toBeCloseTo(40, 0);
    expect((await nested.getByRole('button').boundingBox()).height).toBeCloseTo(40, 0);
    for (const theme of ['light', 'dark']) {
      await root.evaluate((node, theme) => { node.dataset.vfTheme = theme; node.dir = theme === 'dark' ? 'rtl' : 'ltr'; }, theme);
      await root.screenshot({ path: testInfo.outputPath('specialized-' + density + '-' + theme + '.png'), animations: 'disabled' });
    }
  }
  await testInfo.attach('toolbar-geometry-observation', { body: JSON.stringify(toolbarMeasurements), contentType: 'application/json' });
  const compact = page.locator('[data-specialized-geometry="compact"]');
  await page.setViewportSize({ width: 320, height: 900 });
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  const quantity = compact.locator('[data-specialized-size="auto"]').getByRole('spinbutton');
  await quantity.focus();
  await expect(quantity).toBeFocused();
  await compact.screenshot({ path: testInfo.outputPath('specialized-compact-320-forced-colors.png'), animations: 'disabled' });
});

test('mixed command row preserves accessible targets and focus at narrow enlarged text', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.goto('/components/input/react-token-audit.html');
  const compact = page.locator('[data-specialized-geometry="compact"]');
  const row = compact.locator('[data-specialized-command-row]');
  await expect(row).toBeVisible();
  await page.locator('html').evaluate((element) => {
    element.style.fontSize = '200%';
  });
  await row.scrollIntoViewIfNeeded();
  await row.screenshot({ path: testInfo.outputPath('toolbar-mixed-320-enlarged-forced-colors.png'), animations: 'disabled' });
  const rowBounds = await row.boundingBox();
  expect(rowBounds.x).toBeGreaterThanOrEqual(0);
  expect(rowBounds.x + rowBounds.width).toBeLessThanOrEqual(320);

  for (const item of await row.getByRole('button').all()) {
    const bounds = await item.boundingBox();
    expect(bounds.height).toBeGreaterThanOrEqual(24);
    expect(bounds.width).toBeGreaterThanOrEqual(24);
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
  }

  const refresh = row.getByRole('button', { name: 'Refresh' });
  const exportAction = row.getByRole('button', { name: 'Export' });
  await refresh.focus();
  await expect(refresh).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(exportAction).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(row.getByRole('button', { name: 'Apply' })).toBeFocused();
  await row.screenshot({ path: testInfo.outputPath('toolbar-mixed-320-enlarged-focus.png'), animations: 'disabled' });
});
