import { test, expect } from '@playwright/test';
import { assertDisabledInvalidPaint } from '../../../../../../_test-support/browser-css/editor-state-evidence.mjs';

test('Input keeps disabled presentation authoritative when application invalid state remains', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/components/input/web.html');
  await assertDisabledInvalidPaint(page, page.locator('#editable'), page.locator('#disabled'));
});

test('prototype scoped Input geometry matches explicit editor size and preserves native numeric size', async ({ page }) => {
  await page.goto('/components/input/web.html');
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
