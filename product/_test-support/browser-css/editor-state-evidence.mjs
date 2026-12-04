import { expect } from '@playwright/test';

// Verify the paint rule can be observed before relying on its absence on a
// disabled editor. The enabled control must be otherwise valid and unfocused.
export async function assertDisabledInvalidPaint(page, enabled, disabled) {
  await expect(enabled).toBeEnabled();
  await expect(disabled).toBeDisabled();
  for (const forcedColors of ['none', 'active']) {
    await page.emulateMedia({ forcedColors, reducedMotion: 'reduce' });
    await expect.poll(() => page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(forcedColors === 'active');
    const readBorder = (target) => target.evaluate((node) => getComputedStyle(node).borderColor);
    const normal = await readBorder(enabled);
    const unavailable = await readBorder(disabled);
    try {
      await enabled.evaluate((node) => node.setAttribute('aria-invalid', 'true'));
      await expect(enabled).toHaveAttribute('aria-invalid', 'true');
      // The default theme exposes distinct invalid paint. Forced-color
      // environments may map authored colors to the same system color.
      if (forcedColors === 'none') await expect.poll(() => readBorder(enabled)).not.toBe(normal);
      await disabled.evaluate((node) => node.setAttribute('aria-invalid', 'true'));
      await expect(disabled).toBeDisabled();
      await expect(disabled).toHaveAttribute('aria-invalid', 'true');
      await expect.poll(() => readBorder(disabled)).toBe(unavailable);
    } finally {
      await enabled.evaluate((node) => node.removeAttribute('aria-invalid'));
      await disabled.evaluate((node) => node.removeAttribute('aria-invalid'));
    }
    await expect.poll(() => readBorder(enabled)).toBe(normal);
  }
}

export async function assertEditorKeyboardFocus(page, editor) {
  await page.keyboard.press('Tab');
  await editor.focus();
  await expect(editor).toBeFocused();
  await expect.poll(() => editor.evaluate((node) => node.matches(':focus-visible'))).toBe(true);
  await expect(editor).toHaveCSS('outline-style', 'solid');
  await expect.poll(() => editor.evaluate((node) => parseFloat(getComputedStyle(node).outlineWidth))).toBeGreaterThanOrEqual(2);
  const color = await editor.evaluate((node) => getComputedStyle(node).outlineColor);
  expect(color).not.toBe('rgba(0, 0, 0, 0)');
}
