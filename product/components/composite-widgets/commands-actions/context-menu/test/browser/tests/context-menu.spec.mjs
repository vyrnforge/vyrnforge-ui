import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';

const port = process.env.VF_COMPONENT_PORT || 'react';
const item = (name) => `#${port}-${name}`;

async function openContextMenu(page) {
  await page.locator('#target').click({ button: 'right' });
  await expect(page.locator('#menu')).toBeVisible();
  if (port === 'react') await expect(page.locator('#menu')).toHaveCSS('animation-name', 'vf-motion-enter-reveal');
  await expect(page.locator(item('open'))).toBeFocused();
}

async function load(page) {
  await page.goto(`/components/context-menu/${port}.html`);
  if (port !== 'web') await page.waitForFunction(() => document.body.dataset.contextReady === 'true');
}

test('native Web authored surface uses browser top layer and light dismissal', async ({ page }) => {
  test.skip(port !== 'web', 'Web native markup baseline; no simulated managed menu.');
  await load(page);
  const menu = page.locator('#menu');
  await expect(menu).toBeHidden();
  await menu.evaluate((node) => node.showPopover({ source: document.querySelector('#target') }));
  await expect(menu).toBeVisible();
  expect(await menu.evaluate((node) => node.matches(':popover-open'))).toBe(true);
  await expect(menu).toHaveCSS('position', 'fixed');
  await expect(menu).toHaveCSS('position-try-fallbacks', 'flip-block, flip-inline, flip-block flip-inline');
  await expect(menu).toHaveCSS('overflow-x', 'auto');
  const area = () => menu.evaluate((node) => getComputedStyle(node).positionArea.split(/\s+/).sort().join(' '));
  expect(await area()).toBe('bottom span-right');
  await menu.evaluate((node) => {
    node.dir = 'rtl';
    node.setAttribute('data-vf-placement', 'top');
  });
  expect(await area()).toBe('bottom span-left');
  await menu.evaluate((node) => {
    node.removeAttribute('dir');
    node.removeAttribute('data-vf-placement');
  });
  expect(await area()).toBe('bottom span-right');
  await expectNoAxeViolations(page);
  await page.locator('#after').click();
  await expect(menu).toBeHidden();
});

test('context invocation navigates focusable disabled commands without activation', async ({ page }) => {
  test.skip(port === 'web', 'Managed runtime evidence.');
  await load(page);
  const target = page.locator('#target');
  await target.focus();
  for (const key of ['ContextMenu', 'F10']) {
    const notCanceled = await target.evaluate((node, key) => {
      const event = new KeyboardEvent('keydown', {
        key,
        shiftKey: key === 'F10',
        bubbles: true,
        cancelable: true,
        isComposing: true,
      });
      return node.dispatchEvent(event);
    }, key);
    expect(notCanceled).toBe(true);
    await expect(target).toBeFocused();
    await expect(page.locator('#menu')).toBeHidden();
  }
  await openContextMenu(page);
  const first = page.locator(item('open'));
  for (const key of ['ArrowDown', 'End', 'Escape', 'b', 'Enter', ' ']) {
    const notCanceled = await first.evaluate((node, key) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, isComposing: true });
      return node.dispatchEvent(event);
    }, key);
    expect(notCanceled).toBe(true);
    await expect(first).toBeFocused();
    await expect(page.locator('#menu')).toBeVisible();
    await expect(page.locator('body')).not.toHaveAttribute('data-selected', /.+/);
  }
  await expect(page.locator(item('disabled'))).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator(item('disabled'))).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('body')).not.toHaveAttribute('data-selected', /.+/);
  await page.keyboard.press('ArrowDown');
  await expect(page.locator(item('rename'))).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.locator(item('banana'))).toBeFocused();
  await page.keyboard.press('Home');
  await expect(page.locator(item('open'))).toBeFocused();
  await page.keyboard.press('b');
  await expect(page.locator(item('disabled'))).toBeFocused();
  expect(await page.locator('#menu').evaluate((node) => node.matches(':popover-open') && !!node.closest('main'))).toBe(
    true,
  );
  await expectNoAxeViolations(page);
});

test('Escape and keyboard invocation restore the invoking context', async ({ page }) => {
  test.skip(port === 'web', 'Managed runtime evidence.');
  await load(page);
  await page.locator('#target').press('Shift+F10');
  await expect(page.locator(item('open'))).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#target')).toBeFocused();
  await page.locator('#target').press('ContextMenu');
  await expect(page.locator(item('open'))).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#after')).toBeFocused();
});

test('enabled selection dismisses and restores focus', async ({ page }) => {
  test.skip(port === 'web', 'Managed runtime evidence.');
  await load(page);
  await openContextMenu(page);
  await page.locator(item('rename')).click();
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#target')).toBeFocused();
  await expect(page.locator('body')).toHaveAttribute('data-selected', `${port}-rename`);
});

test('native light dismissal preserves outside focus', async ({ page }) => {
  test.skip(port === 'web', 'Managed runtime evidence.');
  await load(page);
  await openContextMenu(page);
  await page.locator('#after').click();
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#after')).toBeFocused();
});

test('controlled framework ContextMenu reconciles rejected light dismissal', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Controlled framework contract.');
  await load(page);
  await page.locator('#controlled-target').press('Shift+F10');
  await expect(page.locator('#controlled-item')).toBeFocused();
  await page.locator('#after').click();
  await expect(page.locator('body')).toHaveAttribute('data-context-request', 'false');
  await expect(page.locator('#controlled-menu')).toBeVisible();
  expect(await page.locator('#controlled-menu').evaluate((node) => node.matches(':popover-open'))).toBe(true);
});

test('secondary-button gesture opens after release without self-dismissal', async ({ page }) => {
  test.skip(port === 'web', 'Managed runtime evidence.');
  await load(page);
  const target = page.locator('#target');
  const box = await target.boundingBox();
  if (!box) throw new Error('Missing context target.');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down({ button: 'right' });
  await expect(page.locator('#menu')).toBeHidden();
  await page.mouse.up({ button: 'right' });
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator(item('open'))).toBeFocused();
});

test('context trigger has visible neutral focus and preserves forced colors', async ({ page }) => {
  test.skip(port !== 'web', 'Shared public CSS evidence.');
  await load(page);
  const target = page.locator('#target');
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  await expect(target).toBeFocused();
  await expect(target).toHaveCSS('outline-style', 'solid');
  await expect(target).toHaveCSS('outline-width', '2px');
  await expect(target).toHaveCSS('outline-offset', '1px');
  await expect(target).toHaveCSS('outline-color', 'rgb(20, 35, 55)');
  await page.locator('html').evaluate((el) => el.setAttribute('data-vf-theme', 'dark'));
  await expect(target).toHaveCSS('outline-color', 'rgb(237, 243, 252)');
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(target).toHaveCSS('outline-style', 'solid');
  await expect(target).toHaveCSS('outline-width', '2px');
});

test('ContextMenu enabled press uses shared command feedback', async ({ page }, testInfo) => {
  test.skip(port !== 'web', 'Shared authored Web presentation contract.');
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await load(page);
  await page.locator('html').evaluate((node) => node.setAttribute('data-vf-theme', 'dark'));
  const menu = page.locator('#menu');
  await menu.evaluate((node) => node.showPopover({ source: document.querySelector('#target') }));
  const enabled = page.locator('#web-open');
  await enabled.hover();
  await expect(enabled).toHaveCSS('background-color', 'rgb(32, 44, 60)');
  await page.mouse.down();
  await expect.poll(() => enabled.evaluate((node) => node.matches(':active'))).toBe(true);
  await expect(enabled).toHaveCSS('background-color', 'rgb(52, 69, 91)');
  await menu.screenshot({ path: testInfo.outputPath('context-menu-pressed-dark.png') });
  await page.mouse.up();
});

// Core covers the locale algorithm. Keep inherited Turkish and explicit
// English overriding Turkish, plus this owner's focus/selection policy.
for (const [language, inherited] of [
  ['tr', true],
  ['en', false],
]) {
  test(`typeahead language ${language} inherited=${inherited} preserves command policy`, async ({ page }) => {
    test.skip(port === 'web', 'Runtime typeahead is owned by the enhanced ports.');
    await load(page);
    await page.locator('#target').press('Shift+F10');
    const surface = page.locator('#menu');
    await expect(surface).toBeVisible();
    const first = page.locator(`#${port}-open`);
    const second = page.locator(`#${port}-rename`);
    const disabled = page.locator(`#${port}-disabled`);
    const last = page.locator(`#${port}-banana`);
    await surface.evaluate(
      (node, { language, inherited }) => {
        node.ownerDocument.documentElement.lang = inherited ? language : 'tr';
        if (inherited) node.removeAttribute('lang');
        else node.setAttribute('lang', language);
      },
      { language, inherited },
    );
    await first.evaluate((node) => node.setAttribute('data-vf-text-value', 'Isparta'));
    await second.evaluate((node) => node.setAttribute('data-vf-text-value', 'İzmir'));
    await disabled.evaluate((node) => node.setAttribute('data-vf-text-value', 'İzmir disabled'));
    await last.focus();
    await page.keyboard.press('i');
    await expect(language === 'en' ? first : disabled).toBeFocused();
    await expect(surface).toBeVisible();
    await expect(page.locator('body')).not.toHaveAttribute('data-selected', /.+/);
  });
}

test('Angular ContextMenu snapshots default open state before context invocation', async ({ page }) => {
  test.skip(port !== 'angular', 'Angular default-input ownership regression.');
  await load(page);
  await page.locator('#mount-default-probe').evaluate((node) => node.click());
  const change = page.locator('#change-default-probe');
  const trigger = page.locator('#probe-trigger');
  const menu = page.locator('#probe-menu');
  // ContextMenu requires an invoking anchor before displaying its native popover.
  await expect(menu).toHaveAttribute('data-vf-open', '');
  await expect(change).toHaveAttribute('data-requests', '0');
  await change.evaluate((node) => node.click());
  await expect(change).toHaveAttribute('data-default', 'false');
  await expect(menu).toHaveAttribute('data-vf-open', '');
  await expect(change).toHaveAttribute('data-requests', '0');
  await trigger.press('Shift+F10');
  await expect(menu).toBeVisible();
  await expect(change).toHaveAttribute('data-requests', '0');
  await page.locator('#probe-item').press('Escape');
  await expect(menu).toBeHidden();
  await expect(menu).not.toHaveAttribute('data-vf-open');
  await expect(change).toHaveAttribute('data-requests', '1');
});
