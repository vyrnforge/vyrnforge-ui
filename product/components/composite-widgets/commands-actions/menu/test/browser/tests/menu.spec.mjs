import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'web';
async function load(page) {
  await page.goto(`/components/menu/${port}.html`);
  if (port !== 'web') await page.waitForFunction(() => document.body.dataset.menuReady === 'true');
}

test.describe('enhanced menu interaction', () => {
  test.skip(port === 'web', 'Native Web owns semantic/style baseline; framework ports own enhanced menu behavior.');

  test('opens from keyboard, includes disabled items in focus navigation, and suppresses disabled activation', async ({
    page,
  }) => {
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await load(page);

    const trigger = page.locator(`#${port}-trigger`);
    const menu = page.locator(`#${port}-menu`);
    const edit = page.locator(`#${port}-edit`);
    const locked = page.locator(`#${port}-locked`);
    const duplicate = page.locator(`#${port}-duplicate`);
    const archive = page.locator(`#${port}-archive`);

    await expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(menu).toBeHidden();
    await expectNoAxeViolations(page);
    await trigger.focus();
    for (const key of ['ArrowDown', 'Enter', ' ']) {
      const notCanceled = await trigger.evaluate((node, key) => {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, isComposing: true });
        return node.dispatchEvent(event);
      }, key);
      expect(notCanceled).toBe(true);
      await expect(trigger).toBeFocused();
      await expect(menu).toBeHidden();
    }
    await page.keyboard.press('Enter');
    await expect(menu).toBeVisible();
    if (port === 'react') await expect(menu).toHaveCSS('animation-name', 'vf-motion-enter-reveal');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(edit).toBeFocused();
    for (const item of [edit, locked, duplicate, archive]) await expect(item).toHaveAttribute('tabindex', '-1');
    await expect(locked).toHaveAttribute('aria-disabled', 'true');
    for (const key of ['ArrowDown', 'End', 'Escape', 'd', 'Enter', ' ']) {
      const notCanceled = await edit.evaluate((node, key) => {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, isComposing: true });
        return node.dispatchEvent(event);
      }, key);
      expect(notCanceled).toBe(true);
      await expect(edit).toBeFocused();
      await expect(menu).toBeVisible();
      await expect(page.locator('body')).not.toHaveAttribute('data-selected', /.+/);
    }

    await page.keyboard.press('ArrowDown');
    await expect(locked).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(menu).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('body')).not.toHaveAttribute('data-selected', /.+/);
    if (port === 'react' || port === 'vue')
      await expect(page.locator('body')).not.toHaveAttribute('data-disabled-clicked', /.+/);

    await page.keyboard.press('ArrowDown');
    await expect(duplicate).toBeFocused();
    await page.keyboard.press('Home');
    await expect(edit).toBeFocused();
    await page.keyboard.press('End');
    await expect(archive).toBeFocused();
    await page.keyboard.press('d');
    await expect(duplicate).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(menu).toBeHidden();

    await page.keyboard.press('ArrowUp');
    await expect(archive).toBeFocused();
    expect(errors.filter((error) => /hydration|mismatch|uncaught|error/i.test(error))).toEqual([]);
  });

  test('activates enabled items, restores focus, and Tab exits instead of traversing menu items', async ({ page }) => {
    await load(page);
    const before = page.locator('#before');
    const after = page.locator('#after');
    // The controlled fixture is a separate example; remove it from sequential navigation for this assertion.
    await page
      .locator('#controlled-trigger')
      .evaluateAll((nodes) => nodes.forEach((node) => node.setAttribute('tabindex', '-1')));
    const trigger = page.locator(`#${port}-trigger`);
    const menu = page.locator(`#${port}-menu`);
    const edit = page.locator(`#${port}-edit`);

    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(edit).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('body')).toHaveAttribute('data-selected', `${port}-edit`);
    await expect(trigger).toBeFocused();
    await expect(menu).toBeHidden();

    await page.keyboard.press('Enter');
    await expect(edit).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(after).toBeFocused();
    await expect(menu).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(edit).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(before).toBeFocused();
    await expect(menu).toBeHidden();
  });
});

test('native Menu surface stays in its authored DOM and light-dismisses without stealing outside focus', async ({
  page,
}) => {
  await load(page);
  const trigger = page.locator(`#${port}-trigger`);
  const menu = page.locator(`#${port}-menu`);
  if (port === 'web') {
    await expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    await expect(trigger).toHaveAttribute('popovertarget', 'web-menu');
    await expect(menu).toBeHidden();
  }
  await trigger.click();
  await expect(menu).toBeVisible();
  if (port === 'web') await expect(page.getByRole('menu', { name: 'Actions' })).toBeVisible();
  expect(await menu.evaluate((node) => node.matches(':popover-open') && !!node.closest('main'))).toBe(true);
  await expectNoAxeViolations(page);
  const anchor = await trigger.boundingBox();
  const surface = await menu.boundingBox();
  expect(anchor).not.toBeNull();
  expect(surface).not.toBeNull();
  expect(surface.y).toBeGreaterThanOrEqual(anchor.y + anchor.height - 1);
  await page.locator('#after').click();
  await expect(menu).toBeHidden();
  await expect(page.locator('#after')).toBeFocused();
  if (port !== 'web') await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('controlled framework Menu rejects native light dismissal without changing committed state', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Controlled framework contract.');
  await load(page);
  await page.locator('#controlled-trigger').press('Enter');
  const surface = page.locator('#controlled-menu');
  await expect(surface).toBeVisible();
  await expect(page.locator('#controlled-item')).toBeFocused();
  await page.locator('#after').click();
  await expect(page.locator('body')).toHaveAttribute('data-menu-request', 'false');
  await expect(surface).toBeVisible();
  await expect(page.locator('#controlled-trigger')).toHaveAttribute('aria-expanded', 'true');
  expect(await surface.evaluate((node) => node.matches(':popover-open'))).toBe(true);
});

test('disabled command rows use shared disabled paint without enabled hover', async ({ page }) => {
  test.skip(port !== 'web', 'Shared Web CSS presentation evidence.');
  await load(page);
  await page.locator('#web-trigger').click();
  const locked = page.locator('#web-locked');
  const enabled = page.locator('#web-edit');
  await locked.evaluate((node) => {
    node.setAttribute('data-vf-menu-tone', 'danger');
    node.innerHTML =
      '<span data-vf-menu-leading aria-hidden="true">+</span><span data-vf-menu-label>Locked<span data-vf-menu-description>Unavailable</span></span><span data-vf-menu-trailing>Ctrl+L</span>';
  });
  for (const [theme, foreground] of [
    ['light', 'rgb(164, 180, 201)'],
    ['dark', 'rgb(86, 103, 123)'],
  ]) {
    await page.locator('html').evaluate((node, value) => node.setAttribute('data-vf-theme', value), theme);
    await locked.hover();
    await expect(locked).toHaveCSS('color', foreground);
    await expect(locked).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(locked).toHaveCSS('cursor', 'not-allowed');
    for (const hook of ['leading', 'label', 'description', 'trailing']) {
      await expect(locked.locator('[data-vf-menu-' + hook + ']')).toHaveCSS('color', foreground);
    }
    await enabled.hover();
    await expect(enabled).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    // Establish keyboard modality through an actual sequential focus move before testing a roving item.
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#web-trigger')).toBeFocused();
    await locked.focus();
    await expect(locked).toBeFocused();
    await expect.poll(() => locked.evaluate((node) => node.matches(':focus-visible'))).toBe(true);
    await expect(locked).toHaveCSS('outline-width', '2px');
    await expect(locked).toHaveCSS('outline-style', 'solid');
    await expect(locked).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }
  await page.emulateMedia({ forcedColors: 'active' });
  const gray = await locked.evaluate((node) => {
    const probe = document.createElement('span');
    probe.style.color = 'GrayText';
    node.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await expect(locked).toHaveCSS('color', gray);
  await expect(locked).toHaveCSS('outline-style', 'solid');
});

for (const [theme, hoverPaint, pressedPaint] of [
  ['light', 'rgb(237, 242, 248)', 'rgb(225, 232, 241)'],
  ['dark', 'rgb(32, 44, 60)', 'rgb(52, 69, 91)'],
]) {
  test(`Menu enabled press differs from hover and disabled paint in ${theme}`, async ({ page }, testInfo) => {
    test.skip(port !== 'web', 'Shared authored Web presentation contract.');
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await load(page);
    await page.locator('html').evaluate((node, value) => node.setAttribute('data-vf-theme', value), theme);
    await page.locator('#web-trigger').click();
    const enabled = page.locator('#web-edit');
    const disabled = page.locator('#web-locked');
    await enabled.hover();
    await expect(enabled).toHaveCSS('background-color', hoverPaint);
    await page.mouse.down();
    await expect.poll(() => enabled.evaluate((node) => node.matches(':active'))).toBe(true);
    await expect(enabled).toHaveCSS('background-color', pressedPaint);
    await page.locator('#web-menu').screenshot({ path: testInfo.outputPath(`menu-pressed-${theme}.png`) });
    await page.mouse.up();
    await expect(enabled).toHaveCSS('background-color', hoverPaint);
    await disabled.hover();
    await page.mouse.down();
    await expect(disabled).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(disabled).toHaveAttribute('aria-disabled', 'true');
    await expect(disabled).toHaveCSS('cursor', 'not-allowed');
    await page.mouse.up();
  });
}

// Core covers the locale algorithm. Keep inherited Turkish and explicit
// English overriding Turkish, plus this owner's focus/selection policy.
for (const [language, inherited] of [
  ['tr', true],
  ['en', false],
]) {
  test(`typeahead language ${language} inherited=${inherited} preserves command policy`, async ({ page }) => {
    test.skip(port === 'web', 'Runtime typeahead is owned by the enhanced ports.');
    await load(page);
    const trigger = page.locator(`#${port}-trigger`);
    const surface = page.locator(`#${port}-menu`);
    await trigger.press('Enter');
    await expect(surface).toBeVisible();
    const first = page.locator(`#${port}-edit`);
    const second = page.locator(`#${port}-duplicate`);
    const disabled = page.locator(`#${port}-locked`);
    const last = page.locator(`#${port}-archive`);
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

test('Angular Menu snapshots default open state before user interaction', async ({ page }) => {
  test.skip(port !== 'angular', 'Angular default-input ownership regression.');
  await load(page);
  await page.locator('#mount-default-probe').evaluate((node) => node.click());
  const change = page.locator('#change-default-probe');
  const trigger = page.locator('#probe-trigger');
  const menu = page.locator('#probe-menu');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(menu).toBeVisible();
  await expect(change).toHaveAttribute('data-requests', '0');
  await change.evaluate((node) => node.click());
  await expect(change).toHaveAttribute('data-default', 'false');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(menu).toBeVisible();
  await expect(change).toHaveAttribute('data-requests', '0');
  await page.locator('#probe-item').press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeHidden();
  await expect(change).toHaveAttribute('data-requests', '1');
});
