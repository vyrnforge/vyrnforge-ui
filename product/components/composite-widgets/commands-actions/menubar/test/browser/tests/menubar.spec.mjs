import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';

async function assertMenubarSemantics(page) {
  await expect(page.getByRole('menubar', { name: 'Application commands' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'File' })).toHaveAttribute('aria-haspopup', 'menu');
  await expectNoAxeViolations(page);
}

test('runtime menubar manages one tab stop, logical arrows, edges and disabled triggers', async ({ page }) => {
  test.skip(port === 'web', 'Web owns the authored semantic and styling baseline.');
  await page.goto(`/components/menubar/${port}.html`);
  const bar = page.locator('#bar');
  const file = page.locator('#file');
  const edit = page.locator('#edit');
  const view = page.locator('#view');
  await assertMenubarSemantics(page);
  await expect(edit).toHaveAttribute('tabindex', '-1');
  await expect(file).toHaveAttribute('tabindex', '0');
  await expect(page.locator('#unavailable')).toHaveAttribute('tabindex', '-1');
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  await expect(file).toBeFocused();
  for (const key of ['ArrowRight', 'End', 'Enter']) {
    const notCanceled = await file.evaluate((node, key) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, isComposing: true });
      return node.dispatchEvent(event);
    }, key);
    expect(notCanceled).toBe(true);
    await expect(file).toBeFocused();
    await expect(file).toHaveAttribute('tabindex', '0');
    await expect(page.locator('#file-menu')).toBeHidden();
  }
  await page.keyboard.press('ArrowRight');
  await expect(edit).toBeFocused();
  await expect(file).toHaveAttribute('tabindex', '-1');
  await expect(edit).toHaveAttribute('tabindex', '0');
  await page.keyboard.press('End');
  await expect(view).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(file).toBeFocused();
  await bar.evaluate((element) => element.setAttribute('dir', 'rtl'));
  await page.keyboard.press('ArrowRight');
  await expect(view).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(file).toBeFocused();
  await page.keyboard.press('End');
  await expect(view).toBeFocused();
  await page.keyboard.press('Home');
  await expect(file).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(edit).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#after')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(edit).toBeFocused();
  await edit.evaluate((element) => element.setAttribute('disabled', ''));
  await expect(edit).toHaveAttribute('tabindex', '-1');
  await expect(file).toHaveAttribute('tabindex', '0');
  await file.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(view).toBeFocused();
});

test('public Menubar CSS resolves canonical surface, border, spacing, and geometry in light, dark, and forced-colors modes', async ({
  page,
}) => {
  test.skip(port !== 'web', 'Public CSS resolution evidence is owned by the Web lane.');
  await page.goto('/components/menubar/web.html');
  await assertMenubarSemantics(page);
  const bar = page.locator('#bar');
  const file = page.locator('#file');
  const colorsByTheme = {
    light: { surface: 'rgb(255, 255, 255)', border: 'rgb(196, 208, 223)' },
    dark: { surface: 'rgb(21, 30, 43)', border: 'rgb(52, 69, 91)' },
  };

  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((element, value) => element.setAttribute('data-vf-theme', value), theme);
    await expect(bar).toHaveCSS('background-color', colorsByTheme[theme].surface);
    await expect(bar).toHaveCSS('border-top-color', colorsByTheme[theme].border);
    await expect(bar).toHaveCSS('gap', '4px');
    await expect(bar).toHaveCSS('padding-top', '4px');
    await expect(bar).toHaveCSS('padding-left', '4px');
    await expect(bar).toHaveCSS('border-radius', '12px');
    await expect(file).toHaveCSS('padding-left', '8px');
    await expect(file).toHaveCSS('padding-right', '8px');
    await expect(file).toHaveCSS('border-radius', '8px');
  }

  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  await expect(file).toBeFocused();
  await expect(file).toHaveCSS('outline-style', 'solid');
  await expect(file).toHaveCSS('outline-width', '2px');
  await expect(file).toHaveCSS('outline-color', 'rgb(237, 243, 252)');
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(bar).toHaveCSS('border-top-width', '1px');
  await expect(file).toHaveCSS('outline-style', 'solid');
  await expect(file).toHaveCSS('outline-width', '2px');
});

test('open menubar switches to adjacent menu in logical direction and restores its trigger on Escape', async ({
  page,
}) => {
  test.skip(port === 'web', 'Managed Menu composition evidence.');
  await page.goto(`/components/menubar/${port}.html`);
  const file = page.locator('#file');
  const edit = page.locator('#edit');
  const view = page.locator('#view');
  await expect(file).toHaveAttribute('tabindex', '0');
  await file.press('ArrowDown');
  await expect(page.locator('#file-command')).toBeFocused();
  const fileCommand = page.locator('#file-command');
  for (const key of ['ArrowRight', 'Escape']) {
    const notCanceled = await fileCommand.evaluate((node, key) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, isComposing: true });
      return node.dispatchEvent(event);
    }, key);
    expect(notCanceled).toBe(true);
    await expect(fileCommand).toBeFocused();
    await expect(page.locator('#file-menu')).toBeVisible();
    await expect(page.locator('#edit-menu')).toBeHidden();
  }
  if (port === 'react') {
    const motionSurface = page.locator('[data-vf-menu-content]:popover-open');
    await expect(motionSurface).toHaveCSS('animation-name', 'vf-motion-enter-reveal');
  }
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#file-menu')).toBeHidden();
  await expect(page.locator('#edit-menu')).toBeVisible();
  await expect(page.locator('#edit-command')).toBeFocused();
  await expect(edit).toHaveAttribute('tabindex', '0');
  await page.locator('#bar').evaluate((element) => element.setAttribute('dir', 'rtl'));
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#edit-menu')).toBeHidden();
  await expect(page.locator('#view-command')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#view-menu')).toBeHidden();
  await expect(view).toBeFocused();
  await expect(view).toHaveAttribute('tabindex', '0');
  await page.keyboard.press('Tab');
  await expect(page.locator('#after')).toBeFocused();
});

test('nested submenu is part of the parent navigation and closes one level on logical back or Escape', async ({
  page,
}) => {
  test.skip(port === 'web', 'Managed nested menu composition.');
  await page.goto(`/components/menubar/${port}.html`);
  const file = page.locator('#file');
  const parent = page.locator('#file-menu');
  const trigger = page.locator('#submenu-trigger');
  const child = page.locator('#submenu');
  await expect(file).toHaveAttribute('tabindex', '0');
  await file.press('ArrowDown');
  await expect(page.locator('#file-command')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('role', 'menuitem');
  await page.keyboard.press('ArrowRight');
  await expect(child).toBeVisible();
  await expect(parent).toBeVisible();
  await expect(page.locator('#submenu-command')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(child).toBeHidden();
  await expect(parent).toBeVisible();
  await expect(trigger).toBeFocused();
  await page.locator('#bar').evaluate((node) => node.setAttribute('dir', 'rtl'));
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#submenu-command')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(child).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(parent).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(parent).toBeHidden();
  await expect(file).toBeFocused();
});

test('nested command activation and Tab exit close the whole menu chain', async ({ page }) => {
  test.skip(port === 'web', 'Managed nested menu composition.');
  await page.goto(`/components/menubar/${port}.html`);
  const file = page.locator('#file');
  const parent = page.locator('#file-menu');
  const child = page.locator('#submenu');
  const command = page.locator('#submenu-command');
  await expect(file).toHaveAttribute('tabindex', '0');
  async function openNested() {
    await file.press('ArrowDown');
    await expect(page.locator('#file-command')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#submenu-trigger')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(command).toBeFocused();
  }
  await openNested();
  await page.keyboard.press('Enter');
  await expect(child).toBeHidden();
  await expect(parent).toBeHidden();
  await expect(file).toBeFocused();
  await openNested();
  await page.keyboard.press('Tab');
  await expect(child).toBeHidden();
  await expect(parent).toBeHidden();
  await expect(page.locator('#after')).toBeFocused();
});
