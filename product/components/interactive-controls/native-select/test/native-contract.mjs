export default {
  id: 'native-select', exportName: 'NativeSelect', angularName: 'VfNativeSelectDirective',
  markup: '<label for="control">Option</label><select id="control" name="control" required data-vf-native-select><option value="one">One</option><option value="two" selected>Two</option></select>',
  angular: '<label for="control">Option</label><select id="control" name="control" vfNativeSelect required><option value="one">One</option><option value="two" selected>Two</option></select>',
  props: { name: 'control', defaultValue: 'two', required: true }, select: true, semantics: { tag: 'SELECT' },
  async assertBrowser({ page, control, expect }) {
    await expect(control).toHaveValue('two');
    await expect(control).not.toHaveAttribute('data-vf-editor-size');
    const port = process.env.VF_COMPONENT_PORT || 'web';
    // The native size property must stay independent of inherited editor size.
    const sizes = port === 'web' ? [['sm', '32px', '8px'], ['md', '40px', '12px'], ['lg', '48px', '16px']] : [['lg', '48px', '16px']];
    for (const [size, height, padding] of sizes) {
      await page.locator('html').evaluate((el, value) => { el.dataset.vfControlSize = value; }, size);
      await expect(control).toHaveCSS('min-height', height);
      await expect(control).toHaveCSS('padding-inline-start', padding);
      await expect(control).toHaveCSS('padding-block-start', '0px');
      await expect(control).toHaveJSProperty('size', 0);
      await control.evaluate((el, value) => { el.dataset.vfEditorSize = value; }, size);
      await expect(control).toHaveCSS('min-height', height);
      await expect(control).toHaveCSS('padding-inline-start', padding);
      await control.evaluate(el => { delete el.dataset.vfEditorSize; });
    }
    await page.locator('html').evaluate(el => { delete el.dataset.vfControlSize; });
    await control.blur();
    await expect.poll(() => control.evaluate((element) => getComputedStyle(element).borderColor)).toBe('rgb(86, 103, 123)');
    const normalBoundary = await control.evaluate((element) => getComputedStyle(element).borderColor);
    await control.evaluate((element) => { element.value = ''; });
    expect(await control.evaluate((element) => element.matches(':invalid'))).toBe(true);
    expect(await control.evaluate((element) => element.matches(':user-invalid'))).toBe(false);
    expect(await control.evaluate((element) => getComputedStyle(element).borderColor)).toBe(normalBoundary);

    await page.locator('#form').evaluate((form) => form.requestSubmit());
    expect(await control.evaluate((element) => element.matches(':user-invalid'))).toBe(true);
    await expect.poll(() => control.evaluate((element) => getComputedStyle(element).borderColor)).not.toBe(normalBoundary);

    await control.selectOption('one');
    expect(await page.locator('#form').evaluate((form) => new FormData(form).get('control'))).toBe('one');
  },
};
