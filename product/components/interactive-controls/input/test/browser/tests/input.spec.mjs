import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';
import { assertDisabledInvalidPaint, assertEditorKeyboardFocus } from '../../../../../../_test-support/browser-css/editor-state-evidence.mjs';

const port = process.env.VF_COMPONENT_PORT || 'web';

test('Input preserves native form semantics and shared styling across ports', async ({ page }) => {
  await page.goto(`/components/input/${port}.html`);

  const editable = page.locator('#editable');
  const readonly = page.locator('#readonly');
  const disabled = page.locator('#disabled');
  const required = page.locator('#required');
  const appInvalid = page.locator('#app-invalid');
  const quantity = page.locator('#quantity');
  const startsOn = page.locator('#starts-on');
  const accent = page.locator('#accent');

  for (const input of [editable, readonly, disabled, required, appInvalid, quantity, startsOn, accent]) {
    await expect(input).toHaveJSProperty('tagName', 'INPUT');
    await expect(input).toHaveAttribute('data-vf-input', '');
  }

  await editable.fill('changed');
  await expect(editable).toHaveValue('changed');
  await expect(readonly).toHaveAttribute('readonly', '');
  await expect(readonly).toHaveCSS('background-color', 'rgb(250, 250, 250)');
  await expect(disabled).toBeDisabled();

  const formData = await page.locator('#form').evaluate((form) => Object.fromEntries(new FormData(form).entries()));
  expect(formData.editable).toBe('changed');
  expect(formData.readonly).toBe('kept');
  expect(formData.disabled).toBeUndefined();

  expect(await required.evaluate((input) => input.validity.valueMissing)).toBe(true);
  expect(await required.evaluate((input) => input.matches(':invalid'))).toBe(true);
  expect(await required.evaluate((input) => input.matches(':user-invalid'))).toBe(false);
  const normalBoundary = await readonly.evaluate((input) => getComputedStyle(input).borderColor);
  expect(await required.evaluate((input) => getComputedStyle(input).borderColor)).toBe(normalBoundary);
  await page.locator('#form').evaluate((form) => form.requestSubmit());
  expect(await required.evaluate((input) => input.matches(':user-invalid'))).toBe(true);
  await expect.poll(() => required.evaluate((input) => getComputedStyle(input).borderColor)).not.toBe(normalBoundary);
  await expect(appInvalid).toHaveAttribute('aria-invalid', 'true');

  await expect(quantity).toHaveAttribute('type', 'number');
  await expect(quantity).toHaveValue('2');
  await quantity.evaluate((input) => input.stepUp());
  await expect(quantity).toHaveValue('3');

  await expect(startsOn).toHaveAttribute('type', 'date');
  await expect(startsOn).toHaveValue('2026-10-23');

  await expect(accent).toHaveAttribute('type', 'color');
  await expect(accent).toHaveValue('#245edb');
  await expect(accent).toHaveCSS('height', '40px');
  await expect(accent).toHaveCSS('background-color', 'rgb(255, 255, 255)');

  const modeFormData = await page.locator('#form').evaluate((form) => Object.fromEntries(new FormData(form).entries()));
  expect(modeFormData.quantity).toBe('3');
  expect(modeFormData.startsOn).toBe('2026-10-23');
  expect(modeFormData.accent).toBe('#245edb');

  await editable.blur();
  await expect.poll(() => editable.evaluate((input) => getComputedStyle(input).borderColor)).toBe('rgb(113, 113, 122)');
  const normalBorder = await editable.evaluate((input) => getComputedStyle(input).borderColor);
  const invalidBorder = await appInvalid.evaluate((input) => getComputedStyle(input).borderColor);
  expect(invalidBorder).not.toBe(normalBorder);

  await assertEditorKeyboardFocus(page, editable);

  await page.locator('html').evaluate((html) => html.setAttribute('data-vf-theme', 'dark'));
  await expect
    .poll(() => editable.evaluate((input) => getComputedStyle(input).backgroundColor))
    .toBe('rgb(24, 24, 27)');

  await expectNoAxeViolations(page);
  // Reset the actually edited native fields without loading the same fixture again.
  await page.locator('#form').evaluate((form) => form.reset());
  await expect(editable).toHaveValue('alpha');
  await expect(quantity).toHaveValue('2');
  const resetData = await page.locator('#form').evaluate((form) => Object.fromEntries(new FormData(form)));
  expect(resetData.editable).toBe('alpha');
  expect(resetData.quantity).toBe('2');
});

test('Input and native color subtype inherit comfortable/compact control rhythm without per-instance sizing', async ({ page }, testInfo) => {
  await page.goto(`/components/input/${port}.html`);
  const editable = page.locator('#editable');
  const color = page.locator('#accent');
  await expect(editable).toHaveCSS('min-height', '40px');
  await expect(editable).toHaveCSS('padding-top', '7px');
  await expect(color).toHaveCSS('height', '40px');

  await page.locator('html').evaluate((node) => node.setAttribute('data-vf-density', 'compact'));
  await expect(editable).toHaveCSS('min-height', '32px');
  await expect(editable).toHaveCSS('padding-top', '2px');
  await expect(color).toHaveCSS('height', '32px');
  expect((await editable.boundingBox())?.height).toBeGreaterThanOrEqual(32);

  await page.locator('#form').evaluate((node) => node.setAttribute('data-vf-density', 'comfortable'));
  await expect(editable).toHaveCSS('min-height', '40px');
  await expect(color).toHaveCSS('height', '40px');
  await page.locator('#form').evaluate((node) => node.removeAttribute('data-vf-density'));
  await expect(editable).toHaveCSS('min-height', '32px');

  await editable.focus();
  await expect(editable).toBeFocused();
  expect(await editable.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  await page.locator('html').evaluate((node) => node.setAttribute('data-vf-theme', 'dark'));
  await expect(editable).toHaveCSS('min-height', '32px');
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(editable).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath(`input-density-${port}.png`), fullPage: true });
});

test('compact Input preserves width and access at 320px with 200% text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto(`/components/input/${port}.html`);
  await page.locator('html').evaluate((el) => {
    el.setAttribute('data-vf-density', 'compact');
    el.style.fontSize = '200%';
    el.dir = 'rtl';
  });
  const input = page.locator('#editable');
  await input.focus();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('alpha');
  const bounds = await input.boundingBox();
  expect(bounds.height).toBeGreaterThanOrEqual(32);
  const width = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth,
  }));
  expect(width.scroll).toBeLessThanOrEqual(width.client);
  await page.keyboard.press('Tab');
  await expect(page.locator('#readonly')).toBeFocused();
});


test('Input keeps disabled presentation authoritative when application invalid state remains', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/components/input/${port}.html`);
  await assertDisabledInvalidPaint(page, page.locator('#editable'), page.locator('#disabled'));
});

test('prototype scoped Input geometry matches explicit editor size and preserves native numeric size', async ({ page }) => {
  await page.goto(`/components/input/${port}.html`);
  const input = page.locator('#editable');
  const explicit = page.locator('#required');
  await input.evaluate(el => { el.setAttribute('size', '30'); });
  // Exercise the documented Native Web styling hook without changing the adapter.
  await explicit.evaluate(el => { el.dataset.vfEditorSize = 'md'; });
  await page.locator('html').evaluate(el => { el.dataset.vfDensity = 'compact'; });
  await expect(input).toHaveCSS('min-height', '32px');
  const geometry = (control) => control.evaluate(el => {
    const style = getComputedStyle(el);
    return [style.minHeight, style.paddingBlockStart, style.paddingInlineStart, style.fontSize];
  });
  for (const density of ['comfortable', 'compact']) {
    await page.locator('html').evaluate((el, value) => { el.dataset.vfDensity = value; }, density);
    for (const [size, height] of [['sm', '32px'], ['md', '40px'], ['lg', '48px']]) {
      await page.locator('html').evaluate((el, value) => { el.dataset.vfControlSize = value; }, size);
      await expect(input).toHaveCSS('min-height', height);
      await expect(explicit).toHaveCSS('min-height', '40px');
      await expect(input).toHaveJSProperty('size', 30);
      const inherited = await geometry(input);
      await input.evaluate((el, value) => { el.dataset.vfEditorSize = value; }, size);
      expect(await geometry(input)).toEqual(inherited);
      await input.evaluate(el => { delete el.dataset.vfEditorSize; });
    }
  }
  const form = page.locator('#form');
  await form.evaluate(el => { el.dataset.vfControlSize = 'sm'; el.style.setProperty('--vf-control-height-sm', '35px'); });
  await expect(input).toHaveCSS('min-height', '35px');
  await expect(explicit).toHaveCSS('min-height', '40px');
  await form.evaluate(el => { delete el.dataset.vfControlSize; });
  await expect(input).toHaveCSS('min-height', '48px');
  await page.locator('html').evaluate(el => { delete el.dataset.vfControlSize; });
  await expect(input).toHaveCSS('min-height', '32px');
  await input.focus();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('alpha');
});
