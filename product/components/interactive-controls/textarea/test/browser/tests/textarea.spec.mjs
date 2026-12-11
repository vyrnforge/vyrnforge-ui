import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';
import { assertDisabledInvalidPaint, assertEditorKeyboardFocus } from '../../../../../../_test-support/browser-css/editor-state-evidence.mjs';

const port = process.env.VF_COMPONENT_PORT || 'web';

test('Textarea preserves native multiline form semantics and shared styling across ports', async ({ page }) => {
  await page.goto(`/components/textarea/${port}.html`);

  const editable = page.locator('#editable');
  const readonly = page.locator('#readonly');
  const disabled = page.locator('#disabled');
  const required = page.locator('#required');
  const constrained = page.locator('#constrained');
  const appInvalid = page.locator('#app-invalid');

  for (const textarea of [editable, readonly, disabled, required, constrained, appInvalid]) {
    await expect(textarea).toHaveJSProperty('tagName', 'TEXTAREA');
    await expect(textarea).toHaveAttribute('data-vf-textarea', '');
  }

  await expect(editable).toHaveAttribute('rows', '4');
  await expect(editable).toHaveAttribute('cols', '30');
  await expect(editable).toHaveAttribute('wrap', 'soft');
  await expect(editable).toHaveCSS('min-height', '40px');
  expect(['auto', 'both']).toContain(await editable.evaluate((textarea) => getComputedStyle(textarea).resize));

  const oneRowHeight = await editable.evaluate((textarea) => {
    textarea.rows = 1;
    return textarea.getBoundingClientRect().height;
  });
  const threeRowHeight = await editable.evaluate((textarea) => {
    textarea.rows = 3;
    return textarea.getBoundingClientRect().height;
  });
  expect(oneRowHeight).toBeGreaterThanOrEqual(40);
  expect(threeRowHeight).toBeGreaterThan(oneRowHeight);
  await editable.evaluate((textarea) => { textarea.rows = 4; });

  await editable.fill('changed\nline');
  await expect(editable).toHaveValue('changed\nline');
  await expect(readonly).toHaveAttribute('readonly', '');
  await expect(disabled).toBeDisabled();

  const formData = await page.locator('#form').evaluate((form) => Object.fromEntries(new FormData(form).entries()));
  expect(formData.editable).toBe('changed\nline');
  expect(formData.readonly).toBe('kept');
  expect(formData.disabled).toBeUndefined();

  await page.locator('#form').evaluate((form) => form.reset());
  await expect(editable).toHaveValue('alpha\nbeta');

  expect(await required.evaluate((textarea) => textarea.validity.valueMissing)).toBe(true);
  expect(await required.evaluate((textarea) => textarea.matches(':invalid'))).toBe(true);
  expect(await required.evaluate((textarea) => textarea.matches(':user-invalid'))).toBe(false);
  const normalBoundary = await readonly.evaluate((textarea) => getComputedStyle(textarea).borderColor);
  expect(await required.evaluate((textarea) => getComputedStyle(textarea).borderColor)).toBe(normalBoundary);
  await page.locator('#form').evaluate((form) => form.requestSubmit());
  expect(await required.evaluate((textarea) => textarea.matches(':user-invalid'))).toBe(true);
  await expect.poll(() => required.evaluate((textarea) => getComputedStyle(textarea).borderColor)).not.toBe(normalBoundary);
  await constrained.fill('x');
  expect(await constrained.evaluate((textarea) => textarea.validity.tooShort)).toBe(true);
  await expect(constrained).toHaveAttribute('minlength', '3');
  await expect(constrained).toHaveAttribute('maxlength', '8');
  await expect(appInvalid).toHaveAttribute('aria-invalid', 'true');

  await editable.blur();
  await expect.poll(() => editable.evaluate((textarea) => getComputedStyle(textarea).borderColor)).toBe('rgb(113, 113, 122)');
  const normalBorder = await editable.evaluate((textarea) => getComputedStyle(textarea).borderColor);
  const invalidBorder = await appInvalid.evaluate((textarea) => getComputedStyle(textarea).borderColor);
  expect(invalidBorder).not.toBe(normalBorder);

  await assertEditorKeyboardFocus(page, editable);

  await page.locator('html').evaluate((html) => html.setAttribute('data-vf-theme', 'dark'));
  await expect
    .poll(() => editable.evaluate((textarea) => getComputedStyle(textarea).backgroundColor))
    .toBe('rgb(24, 24, 27)');

  
  await expectNoAxeViolations(page);
});


test('Textarea keeps disabled presentation authoritative when application invalid state remains', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/components/textarea/${port}.html`);
  await assertDisabledInvalidPaint(page, page.locator('#editable'), page.locator('#disabled'));
});

test('Textarea retains native rows and cols without overflowing a narrow RTL container', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto(`/components/textarea/${port}.html`);
  const editable = page.locator('#editable');
  await page.locator('html').evaluate((node) => { node.dir = 'rtl'; node.style.fontSize = '200%'; });
  await editable.focus();
  await expect(editable).toBeFocused();
  await expect(editable).toHaveAttribute('rows', '4');
  await expect(editable).toHaveAttribute('cols', '30');
  const fits = await editable.evaluate((node) => node.getBoundingClientRect().width <= node.parentElement.getBoundingClientRect().width + 1);
  expect(fits).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((node, value) => node.setAttribute('data-vf-theme', value), theme);
    await expect(editable).toHaveCSS('background-color', theme === 'light' ? 'rgb(255, 255, 255)' : 'rgb(24, 24, 27)');
    await page.screenshot({ path: testInfo.outputPath(`textarea-narrow-${theme}-${port}.png`), fullPage: true });
  }
  await page.emulateMedia({ forcedColors: 'active' });
  await page.screenshot({ path: testInfo.outputPath(`textarea-narrow-forced-colors-${port}.png`), fullPage: true });
});


test('Textarea uses scoped editor geometry while preserving native row and column dimensions', async ({ page }) => {
  await page.goto(`/components/textarea/${port}.html`);
  const editable = page.locator('#editable');
  await expect(editable).not.toHaveAttribute('data-vf-editor-size');
  const read = () => editable.evaluate(el => {
    const css = getComputedStyle(el);
    return [css.minHeight, css.paddingBlockStart, css.paddingInlineStart];
  });
  for (const [size, height] of [['sm', 32], ['md', 40], ['lg', 48]]) {
    await page.locator('html').evaluate((el, value) => { el.dataset.vfControlSize = value; }, size);
    await expect(editable).toHaveCSS('min-height', height + 'px');
    await expect(editable).toHaveJSProperty('rows', 4);
    await expect(editable).toHaveJSProperty('cols', 30);
    const inherited = await read();
    await editable.evaluate((el, value) => { el.dataset.vfEditorSize = value; }, size);
    expect(await read()).toEqual(inherited);
    await editable.evaluate(el => { delete el.dataset.vfEditorSize; });
  }
  await editable.fill('Native\nmultiline');
  await expect(editable).toHaveValue('Native\nmultiline');
});
