import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';
const frameworkPorts = new Set(['react', 'angular', 'vue']);
async function openFixture(page) {
  await page.goto(`/components/otp-field/${port}.html`);
  if (port !== 'web') await expect(page.locator('body')).toHaveAttribute('data-otp-ready', 'true');
  return page.getByRole('textbox', { name: 'Code de vérification', exact: true });
}
test('one native labelled input preserves full-code editing and form value', async ({ page }) => {
  const input = await openFixture(page);
  await expect(input).toHaveCount(1);
  await expect(input).toHaveAttribute('type', 'text');
  await expect(input).toHaveAttribute('autocomplete', 'one-time-code');
  await expect(input).toHaveAttribute('inputmode', 'numeric');
  await expect(input).toHaveAttribute('maxlength', '4');
  await expect(input).toHaveAttribute('aria-describedby', 'otp-guide');
  await expect(page.locator('body')).not.toHaveAttribute('data-otp-value-count', /.+/);
  await input.fill('0472');
  await expect(input).toHaveValue('0472');
  await expect(input).toBeFocused();
  expect(await page.locator('#otp-form').evaluate((form) => new FormData(form).get('code'))).toBe('0472');
  await input.press('End');
  await input.press('Backspace');
  await expect(input).toHaveValue('047');
  await expect(input).toBeFocused();
  await input.fill('5931');
  await expect(input).toHaveValue('5931');
  if (port !== 'web') await expect(page.locator('body')).toHaveAttribute('data-otp-value', '5931');
  await expectNoAxeViolations(page);
  // Exercise the actual rendered port's shared CSS on the same fixture.
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((el, value) => el.setAttribute('data-vf-theme', value), theme);
    await expect(page.locator('#code-root')).toHaveCSS('gap', '8px');
    const slots = page.locator('#code-root > [data-vf-otp-field-presentation] > [data-vf-otp-field-slots]');
    await expect(slots).toBeVisible();
    await expect(slots.locator('[data-vf-otp-field-slot]')).toHaveCount(4);
  }
});
test('native clipboard paste enters the whole code without focus redistribution', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Clipboard permissions are exercised in Chromium.');
  const input = await openFixture(page);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => navigator.clipboard.writeText('5931'));
  await input.focus();
  await page.keyboard.press('Control+V');
  await expect(input).toHaveValue('5931');
  await expect(input).toBeFocused();
});
test('controlled owner rejects requests, external updates are silent, and native states are preserved', async ({
  page,
}) => {
  test.skip(!frameworkPorts.has(port), 'Framework controlled value contract.');
  await openFixture(page);
  const input = page.locator('#controlled');
  await expect(input).toHaveValue('1234');
  await expect(page.locator('body')).not.toHaveAttribute('data-otp-request-count', /.+/);
  await input.fill('9876');
  await expect(page.locator('body')).toHaveAttribute('data-otp-request', '9876');
  await expect(input).toHaveValue('1234');
  await expect(page.locator('body')).toHaveAttribute('data-otp-request-count', '1');
  await page.locator('#set-code').click();
  await expect(input).toHaveValue('7654');
  await expect(page.locator('body')).toHaveAttribute('data-otp-request-count', '1');
  await expect(page.locator('#disabled')).toBeDisabled();
  await expect(page.locator('#readonly')).toHaveAttribute('readonly', '');
  await expect(page.locator('#readonly')).toHaveValue('5678');
  await expect(page.locator('#alpha')).toHaveAttribute('inputmode', 'text');
  await page.locator('#alpha').fill('A2b4');
  await expect(page.locator('#alpha')).toHaveValue('A2b4');
});
test('Elements property updates and nested roots are isolated', async ({ page }) => {
  test.skip(port !== 'elements', 'Elements ownership contract.');
  const input = await openFixture(page);
  await page.locator('#code-root').evaluate((root) => {
    root.value = '1234';
  });
  await expect(input).toHaveValue('1234');
  await expect(page.locator('body')).not.toHaveAttribute('data-otp-value-count', /.+/);
  await page.locator('#nested').fill('5678');
  await expect(input).toHaveValue('1234');
  await expect(page.locator('body')).not.toHaveAttribute('data-otp-value-count', /.+/);
  await input.fill('9012');
  await expect(page.locator('body')).toHaveAttribute('data-otp-value-count', '1');
  await expect(page.locator('#nested')).toHaveValue('5678');
});

test('native OTPField reset restores initial text and preserves the latest controlled code', async ({ page }) => {
  const input = await openFixture(page);
  const body = page.locator('body');
  const form = page.locator('#otp-form');
  await input.fill('0472');
  if (frameworkPorts.has(port)) {
    await page.locator('#set-code').click();
    await expect(page.locator('#controlled')).toHaveValue('7654');
  }
  await form.evaluate(async (element) => {
    element.addEventListener('reset', (event) => event.preventDefault(), { once: true });
    element.reset();
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  });
  await expect(input).toHaveValue('0472');
  const values = await form.evaluate(async (element) => {
    element.reset();
    const immediate = Object.fromEntries(new FormData(element));
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
    return immediate;
  });
  expect(values.code).toBe('');
  await expect(input).toHaveValue('');
  if (frameworkPorts.has(port)) {
    expect(values.controlled).toBe('7654');
    expect(values.readonly).toBe('5678');
    expect(values.disabled).toBeUndefined();
    await expect(page.locator('#controlled')).toHaveValue('7654');
    await expect(page.locator('#readonly')).toHaveValue('5678');
    await expect(body).not.toHaveAttribute('data-otp-request-count', /.+/);
  }
  if (port !== 'web') await expect(body).toHaveAttribute('data-otp-value-count', '1');
  await input.fill('0472');
  await expect(input).toHaveValue('0472');
  if (port !== 'web') await expect(body).toHaveAttribute('data-otp-value-count', '2');
  expect(await form.evaluate((element) => new FormData(element).get('code'))).toBe('0472');
});

test('decorative slots preserve native selection, form value and responsive fallback', async ({ page }, testInfo) => {
  const input = await openFixture(page);
  const host = input.locator('..');
  const layer = host.locator('[data-vf-otp-field-slots]');
  const slots = layer.locator('[data-vf-otp-field-slot]');
  await expect(layer).toHaveAttribute('aria-hidden', 'true');
  await expect(slots).toHaveCount(4);
  await expect(slots.first()).toHaveCSS('border-top-left-radius', /[1-9]/);
  await expect(input).toHaveCSS('direction', 'ltr');
  await input.fill('04');
  await input.press('End');
  if (port !== 'web') {
    await expect(layer.locator('[data-vf-filled]')).toHaveCount(2);
    await expect(slots.nth(2)).toHaveAttribute('data-vf-active', '');
  }
  await input.fill('0472');
  await input.press('End');
  expect(await input.evaluate((element) => element.scrollLeft)).toBeLessThanOrEqual(1);
  await input.press('Home');
  await input.press('Shift+ArrowRight');
  expect(await input.evaluate((element) => [element.selectionStart, element.selectionEnd])).toEqual([0, 1]);
  if (port !== 'web') {
    await expect(slots.first()).toHaveAttribute('data-vf-selected', '');
    const expected = await slots.first().evaluate((element) => {
      const probe = document.createElement('span');
      probe.style.backgroundColor = 'var(--vf-color-accent-subtle)';
      element.append(probe);
      const paint = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return paint;
    });
    await expect(slots.first()).toHaveCSS('background-color', expected);
    await expect(slots.first()).not.toHaveCSS('box-shadow', 'none');
  }
  await expect(input).toHaveValue('0472');
  await page.locator('html').evaluate((element) => {
    element.dir = 'rtl';
  });
  await expect(input).toHaveCSS('direction', 'ltr');
  if (port !== 'web') {
    await input.evaluate((element) => {
      element.setAttribute('data-vf-otp-field-layout', 'grouped');
      element.setAttribute('data-vf-otp-field-groups', '1,3');
    });
    await expect(layer.locator('[data-vf-group-start]')).toHaveCount(2);
    await expect(slots.nth(1)).toHaveAttribute('data-vf-group-start', '');
    await expect(slots.nth(2)).not.toHaveAttribute('data-vf-group-start', '');
    await input.evaluate((element) => element.setAttribute('data-vf-otp-field-layout', 'connected'));
    await expect(layer.locator('[data-vf-group-start]')).toHaveCount(1);
    await input.evaluate((element) => {
      element.setAttribute('data-vf-otp-field-layout', 'split');
      element.removeAttribute('data-vf-otp-field-groups');
    });
    await expect(layer.locator('[data-vf-group-start]')).toHaveCount(2);
  }
  await host.screenshot({ path: testInfo.outputPath('otp-segmented-rtl.png'), animations: 'disabled' });
  await input.evaluate((element) => element.setAttribute('data-vf-editor-variant', 'underlined'));
  await expect(slots.first()).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
  await input.evaluate((element) => element.removeAttribute('data-vf-editor-variant'));
  await input.evaluate((element) => element.setAttribute('data-vf-otp-field-layout', 'continuous'));
  await expect(layer).toBeHidden();
  await input.evaluate((element) => {
    element.removeAttribute('data-vf-otp-field-layout');
    element.closest('[data-vf-otp-field-root]').style.inlineSize = '10rem';
  });
  await expect(layer).toBeHidden();
  await expect(input).toHaveValue('0472');
  expect(await page.locator('#otp-form').evaluate((form) => new FormData(form).get('code'))).toBe('0472');
  await input.evaluate((element) => {
    element.closest('[data-vf-otp-field-root]').style.inlineSize = '';
  });
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(layer).toBeHidden();
  await expect(input).toHaveValue('0472');
});
