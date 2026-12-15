import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';
const runtimePort = port !== 'web';

async function openFixture(page) {
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`/components/toolbar/${port}.html`);
  if (runtimePort) await expect.poll(() => page.locator('#bold').getAttribute('tabindex')).toBe('0');
  return errors;
}

test('Web surface preserves static toolbar semantics and shared styling', async ({ page }) => {
  test.skip(runtimePort, 'The Web package owns shared Toolbar CSS; framework ports own roving-focus runtime behavior.');
  const errors = await openFixture(page);
  await expectNoAxeViolations(page);
  await expect(page.locator('#toolbar')).toHaveAttribute('role', 'toolbar');
  await expect(page.locator('#toolbar')).toHaveAttribute('aria-label', 'Formatting');
  await expect(page.locator('#toolbar')).toHaveAttribute('aria-orientation', 'horizontal');
  await expect(page.locator('#vertical-toolbar')).toHaveAttribute('aria-orientation', 'vertical');
  await expect(page.locator('#toolbar')).toHaveCSS('display', 'flex');
  await page.locator('#bold').focus();
  await expect(page.locator('#bold')).toBeFocused();
  expect(errors).toEqual([]);
});

test('public Toolbar CSS resolves canonical spacing, control radius, and separator boundary in light, dark, and forced-colors modes', async ({
  page,
}) => {
  test.skip(runtimePort, 'Public CSS resolution evidence is owned by the Web lane.');
  await openFixture(page);
  const toolbar = page.locator('#toolbar');
  const item = page.locator('#bold');
  const separator = page.locator('[data-vf-toolbar-separator]').first();
  const borderByTheme = {
    light: 'rgb(196, 208, 223)',
    dark: 'rgb(52, 69, 91)',
  };
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((element, value) => element.setAttribute('data-vf-theme', value), theme);
    await expect(toolbar).toHaveCSS('gap', '4px');
    await expect(item).toHaveCSS('padding-left', '8px');
    await expect(item).toHaveCSS('padding-right', '8px');
    await expect(item).toHaveCSS('border-radius', '8px');
    await expect(separator).toHaveCSS('background-color', borderByTheme[theme]);
  }

  await page.emulateMedia({ forcedColors: 'active' });
  await expect(separator).toBeVisible();
  await expect(separator).toHaveCSS('width', '1px');
  await toolbar.evaluate((element) => element.setAttribute('data-vf-orientation', 'vertical'));
  await expect(separator).toHaveCSS('height', '1px');
});

test('toolbar exposes one roving tab stop and preserves the last focused item', async ({ page }) => {
  test.skip(!runtimePort, 'Roving focus is owned by framework/Elements runtime surfaces, not @vyrnforge/web CSS.');
  const errors = await openFixture(page);
  await expectNoAxeViolations(page);
  await expect(page.locator('#toolbar')).toHaveAttribute('role', 'toolbar');
  await expect(page.locator('#toolbar')).toHaveAttribute('aria-orientation', 'horizontal');
  await expect(page.locator('#italic')).toHaveAttribute('tabindex', '-1');
  await expect(page.locator('#link')).toHaveAttribute('tabindex', '-1');
  await expect(page.locator('#disabled')).toHaveAttribute('tabindex', '-1');

  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#bold')).toBeFocused();
  const bold = page.locator('#bold');
  for (const key of ['ArrowLeft', 'End']) {
    const notCanceled = await bold.evaluate((node, key) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, isComposing: true });
      return node.dispatchEvent(event);
    }, key);
    expect(notCanceled).toBe(true);
    await expect(bold).toBeFocused();
    await expect(bold).toHaveAttribute('tabindex', '0');
  }

  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#italic')).toBeFocused();
  await expect(page.locator('#bold')).toHaveAttribute('tabindex', '-1');
  await expect(page.locator('#italic')).toHaveAttribute('tabindex', '0');

  await page.keyboard.press('End');
  await expect(page.locator('#link')).toBeFocused();
  await expect(page.locator('#link')).toHaveAttribute('tabindex', '0');
  await page.keyboard.press('Tab');
  await expect(page.locator('#after')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#link')).toBeFocused();
  expect(errors).toEqual([]);
});

test('vertical toolbar uses Up/Down and skips disabled controls', async ({ page }) => {
  test.skip(!runtimePort, 'Directional runtime behavior is not owned by @vyrnforge/web CSS.');
  await openFixture(page);
  await expect(page.locator('#vertical-toolbar')).toHaveAttribute('aria-orientation', 'vertical');
  await page.locator('#vertical-one').focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#vertical-three')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#vertical-one')).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.locator('#vertical-three')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(page.locator('#vertical-one')).toBeFocused();
});

test('toolbar updates the roving stop when availability changes', async ({ page }) => {
  test.skip(!runtimePort, 'Dynamic roving state is not owned by @vyrnforge/web CSS.');
  await openFixture(page);
  await page.locator('#italic').focus();
  await expect(page.locator('#italic')).toHaveAttribute('tabindex', '0');
  await page.locator('#italic').evaluate((element) => element.setAttribute('disabled', ''));
  await expect.poll(() => page.locator('#bold').getAttribute('tabindex')).toBe('0');
  await expect(page.locator('#italic')).toHaveAttribute('tabindex', '-1');
});

test('toolbar does not consume canceled navigation or keys from unowned controls', async ({ page }) => {
  test.skip(!runtimePort, 'Runtime focus ownership.');
  await openFixture(page);
  const bold = page.locator('#bold');
  await bold.focus();
  await bold.evaluate((element) => {
    element.addEventListener('keydown', (event) => event.preventDefault(), { once: true });
  });
  await page.keyboard.press('ArrowLeft');
  await expect(bold).toBeFocused();
  await page.locator('#vertical-toolbar').evaluate((root) => {
    const input = document.createElement('input');
    input.id = 'unowned-input';
    input.setAttribute('aria-label', 'Custom value');
    root.append(input);
  });
  await page.locator('#unowned-input').focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#unowned-input')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(page.locator('#unowned-input')).toBeFocused();
});

test('toolbar leaves independently owned descendant toolbar controls alone', async ({ page }) => {
  test.skip(!runtimePort, 'Runtime focus ownership.');
  await openFixture(page);
  await page.locator('#vertical-toolbar').evaluate((root) => {
    const nested = document.createElement('div');
    nested.setAttribute('data-vf-toolbar-root', '');
    nested.setAttribute('role', 'toolbar');
    nested.setAttribute('aria-label', 'Independent tools');
    nested.innerHTML =
      '<button id="nested-one" data-vf-toolbar-item tabindex="0">One</button><button id="nested-two" data-vf-toolbar-item tabindex="-1">Two</button>';
    root.append(nested);
  });
  await expect(page.locator('#nested-one')).toHaveAttribute('tabindex', '0');
  await page.locator('#nested-one').focus();
  await page.keyboard.press('End');
  await expect(page.locator('#nested-one')).toBeFocused();
  await expect(page.locator('#vertical-one')).toHaveAttribute('tabindex', '0');
  await page.locator('#vertical-one').focus();
  await page.keyboard.press('End');
  await expect(page.locator('#vertical-three')).toBeFocused();
  await expect(page.locator('#nested-one')).toHaveAttribute('tabindex', '0');
});

test('Toolbar uses inherited density and a standalone comfortable fallback', async ({ page }) => {
  await openFixture(page);
  const items = [page.locator('#bold'), page.locator('#link'), page.locator('#vertical-one')];
  const assertGeometry = async (height) => {
    for (const item of items) {
      await expect(item).toHaveCSS('min-height', height + 'px');
      await expect(item).toHaveCSS('font-size', '15px');
      await expect(item).toHaveCSS('font-weight', '600');
      const bounds = await item.boundingBox();
      expect(bounds.height).toBeCloseTo(height, 0);
      expect(bounds.width).toBeGreaterThanOrEqual(24);
    }
  };

  // Granular component CSS falls back to comfortable geometry.
  await assertGeometry(40);
  await page.addStyleTag({ url: '/components/toolbar/toolbar-foundation.css' });
  for (const density of ['compact', 'comfortable']) {
    await page.locator('html').evaluate((element, value) => {
      element.dataset.vfDensity = value;
    }, density);
    await assertGeometry(density === 'compact' ? 32 : 40);
  }

  await page.locator('html').evaluate((element) => {
    element.dataset.vfDensity = 'compact';
  });
  await page.locator('#vertical-toolbar').evaluate((element) => {
    element.dataset.vfDensity = 'comfortable';
  });
  await expect(page.locator('#vertical-one')).toHaveCSS('min-height', '40px');
  await expect(page.locator('#bold')).toHaveCSS('min-height', '32px');
});
