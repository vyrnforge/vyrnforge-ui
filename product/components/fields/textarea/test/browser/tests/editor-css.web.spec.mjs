import { test, expect } from '@playwright/test';
import { assertDisabledInvalidPaint } from '../../../../../../_test-support/browser-css/editor-state-evidence.mjs';

test('Textarea keeps disabled presentation authoritative when application invalid state remains', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/components/textarea/web.html');
  await assertDisabledInvalidPaint(page, page.locator('#editable'), page.locator('#disabled'));
});

test('Textarea uses scoped editor geometry while preserving native row and column dimensions', async ({ page }) => {
  await page.goto('/components/textarea/web.html');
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
