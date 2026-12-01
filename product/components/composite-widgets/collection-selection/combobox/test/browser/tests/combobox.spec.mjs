import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'web';

async function load(page) {
  await page.goto(`/components/combobox/${port}.html`);
  if (port !== 'web') await page.waitForFunction(() => document.body.dataset.comboReady === 'true');
}

test('combobox exposes the editable input/listbox relationship', async ({ page }) => {
  await load(page);
  const input = page.getByRole('combobox', { name: 'Framework', exact: true });
  await expect(input).toBeVisible();
  await expect(input).toHaveAttribute('aria-autocomplete', 'list');
  await input.focus();
  if (port === 'web')
    await page
      .locator('#web-listbox')
      .evaluate((node) => node.showPopover({ source: document.querySelector('#web-input') }));
  const controls = await input.getAttribute('aria-controls');
  expect(controls).toBeTruthy();
  await expect(page.locator(`#${controls}`)).toHaveAttribute('role', 'listbox');
  await expect(page.locator(`#${controls}`)).toBeVisible();
  if (port === 'react') {
    const motionSurface = page.locator(`#${controls}`);
    await expect(motionSurface).not.toHaveCSS('animation-name', 'none');
  }
  expect(
    await page.locator(`#${controls}`).evaluate((node) => node.matches(':popover-open') && !!node.closest('main')),
  ).toBe(true);
  await expect(page.locator(`#${port}-angular`)).toHaveAttribute('aria-disabled', 'true');
  await expectNoAxeViolations(page);

  // Native Web owns the shared styling baseline; reuse the open fixture.
  if (port === 'web') {
    for (const theme of ['light', 'dark']) {
      await page.locator('html').evaluate((element, value) => element.setAttribute('data-vf-theme', value), theme);
      await expect(input).toHaveCSS('border-radius', '6px');
    }
  }
});

test.describe('enhanced combobox interaction', () => {
  test.skip(
    port === 'web',
    'Native Web owns semantic/style baseline; framework ports own enhanced combobox interaction.',
  );

  test('keeps DOM focus on the input and navigates options with aria-activedescendant', async ({ page }) => {
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await load(page);

    const input = page.getByRole('combobox', { name: 'Framework', exact: true });
    const first = page.locator(`#${port}-react`);
    const disabled = page.locator(`#${port}-angular`);
    const next = page.locator(`#${port}-vue`);

    await input.focus();
    await expect(first).toHaveAttribute('tabindex', '-1');
    await expect(disabled).toHaveAttribute('tabindex', '-1');
    await expect(next).toHaveAttribute('tabindex', '-1');

    await page.keyboard.press('ArrowDown');
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute('aria-activedescendant', `${port}-react`);
    await expect(first).toHaveAttribute('aria-selected', 'true');

    await page.keyboard.press('ArrowDown');
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute('aria-activedescendant', `${port}-vue`);
    await expect(disabled).toHaveAttribute('aria-selected', 'false');
    await expect(next).toHaveAttribute('aria-selected', 'true');

    await page.keyboard.press('Enter');
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('Vue');
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(input).not.toHaveAttribute('aria-activedescendant', /.+/);
    expect(errors.filter((error) => /hydration|mismatch|uncaught|error/i.test(error))).toEqual([]);
  });

  test('filters authored options, starts Up Arrow at the last enabled match, and dismisses with Escape', async ({
    page,
  }) => {
    await load(page);
    const input = page.getByRole('combobox', { name: 'Framework', exact: true });
    const react = page.locator(`#${port}-react`);
    const vue = page.locator(`#${port}-vue`);

    await input.fill('rea');
    await expect(react).toBeVisible();
    await expect(vue).toBeHidden();
    await expect(input).not.toHaveAttribute('aria-activedescendant', /.+/);
    await page.keyboard.press('ArrowDown');
    await expect(input).toHaveAttribute('aria-activedescendant', `${port}-react`);

    await input.fill('');
    await page.keyboard.press('ArrowUp');
    await expect(input).toHaveAttribute('aria-activedescendant', `${port}-svelte`);
    await expect(input).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(input).not.toHaveAttribute('aria-activedescendant', /.+/);
    await expect(input).toBeFocused();
  });

  test('uses the declared locale for case-sensitive language rules', async ({ page }) => {
    await load(page);
    const input = page.getByRole('combobox', { name: 'Turkish city' });
    const istanbul = page.locator(`#${port}-locale-istanbul`);
    const isparta = page.locator(`#${port}-locale-isparta`);

    await input.fill('i');
    await expect(istanbul).toBeVisible();
    await expect(isparta).toBeHidden();
  });

  test('does not run navigation, selection, or dismissal commands during composition', async ({ page }) => {
    await load(page);
    const input = page.getByRole('combobox', { name: 'Framework', exact: true });
    const vue = page.locator(`#${port}-vue`);

    await input.focus();
    await input.evaluate((node) => {
      node.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, composed: true, data: 'V' }));
    });
    await input.fill('Vue');
    await expect(vue).toBeVisible();
    await expect(input).not.toHaveAttribute('aria-activedescendant', /.+/);

    for (const key of ['ArrowDown', 'Enter', 'Escape']) {
      await input.evaluate((node, value) => {
        node.dispatchEvent(
          new KeyboardEvent('keydown', { bubbles: true, composed: true, isComposing: true, key: value, code: value }),
        );
      }, key);
    }

    await expect(input).toHaveAttribute('aria-expanded', 'true');
    await expect(input).not.toHaveAttribute('aria-activedescendant', /.+/);
    await expect(input).toHaveValue('Vue');

    await input.evaluate((node) => {
      node.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, composed: true, data: 'Vue' }));
    });
    await page.keyboard.press('ArrowDown');
    await expect(input).toHaveAttribute('aria-activedescendant', `${port}-vue`);
    await page.keyboard.press('Enter');
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(input).toHaveValue('Vue');
  });

  test('keeps popup options out of the page Tab sequence', async ({ page }) => {
    await load(page);
    const before = page.locator('#before');
    const input = page.getByRole('combobox', { name: 'Framework', exact: true });
    const localeInput = page.getByRole('combobox', { name: 'Turkish city' });
    const after = page.locator('#after');

    await before.focus();
    await page.keyboard.press('Tab');
    await expect(input).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(localeInput).toBeFocused();
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Tab');
    await expect(after).toBeFocused();
    await expect(localeInput).toHaveAttribute('aria-expanded', 'false');
  });
});

test('native light dismissal clears active descendant without committing the query or stealing outside focus', async ({
  page,
}) => {
  test.skip(port === 'web', 'Managed runtime evidence.');
  await load(page);
  const input = page.getByRole('combobox', { name: 'Framework', exact: true });
  await input.fill('re');
  await input.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant', `${port}-react`);
  const controls = await input.getAttribute('aria-controls');
  const popup = page.locator(`#${controls}`);
  await expect(popup).toBeVisible();
  await page.locator('#after').click();
  await expect(popup).toBeHidden();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(input).not.toHaveAttribute('aria-activedescendant', /.+/);
  await expect(input).toHaveValue('re');
  await expect(page.locator('#after')).toBeFocused();
  await expect(page.locator('body')).not.toHaveAttribute('data-combo-value', /.+/);
});

test('pointer selection keeps the editable input focused and commits once without reopening', async ({ page }) => {
  test.skip(port === 'web', 'Managed runtime evidence.');
  await load(page);
  const input = page.getByRole('combobox', { name: 'Framework', exact: true });
  await input.focus();
  const option = page.locator(`#${port}-vue`);
  await expect(option).toBeVisible();
  const box = await option.boundingBox();
  if (!box) throw new Error('Missing option.');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(input).toBeFocused();
  await page.mouse.up();
  await expect(input).toHaveValue('Vue');
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  if (port === 'elements') await expect(page.locator('vf-combobox').first()).toHaveAttribute('value', 'Vue');
  else await expect(page.locator('body')).toHaveAttribute('data-combo-value', 'Vue');
});

test('root-owned Combobox relationships stay coherent with an explicit identity', async ({ page }) => {
  test.skip(port === 'web', 'Web authors the input and popup relationships directly.');
  await load(page);
  const prefix = `${port}-locale-root`;
  const input = page.getByRole('combobox', { name: 'Turkish city' });
  const content = page.locator(`#${prefix}-listbox`);
  await expect(input).toHaveAttribute('id', `${prefix}-input`);
  await expect(input).toHaveAttribute('aria-controls', `${prefix}-listbox`);
  await expect(content).toHaveAttribute('aria-labelledby', `${prefix}-input`);
  await expect(page.locator(`#${port}-locale-obsolete-input, #${port}-locale-obsolete-listbox`)).toHaveCount(0);
  await input.focus();
  await expect(content).toBeVisible();
  await input.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant', `${port}-locale-istanbul`);
  await expect(content.locator(`#${port}-locale-istanbul`)).toHaveAttribute('aria-selected', 'true');
  await expect(input).toBeFocused();
});

test('native read-only and disabled fieldset prevent Combobox requests and preserve native keys', async ({ page }) => {
  test.skip(port === 'web', 'Managed runtime evidence.');
  await load(page);
  const input = page.getByRole('combobox', { name: 'Framework', exact: true });
  const controls = await input.getAttribute('aria-controls');
  const popup = page.locator(`#${controls}`);
  const fieldset = page.locator('#combo-fieldset');
  await input.evaluate((node) => (node.readOnly = true));
  await input.focus();
  await expect(input).toBeFocused();
  await input.press('ArrowDown');
  await expect(popup).toBeHidden();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(input).not.toHaveAttribute('aria-activedescendant', /.+/);
  await input.evaluate((node) => (node.readOnly = false));
  await input.fill('re');
  await expect(popup).toBeVisible();
  await input.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant', `${port}-react`);
  await input.evaluate((node) => (node.readOnly = true));
  await input.press('Enter');
  await expect(popup).toBeHidden();
  await expect(input).toHaveValue('re');
  await expect(input).not.toHaveAttribute('aria-activedescendant', /.+/);
  await expect(page.locator('body')).not.toHaveAttribute('data-combo-value', /.+/);
  await input.evaluate((node) => (node.readOnly = false));
  await input.fill('');
  await input.press('Escape');
  await fieldset.evaluate((node) => (node.disabled = true));
  await expect(input).toBeDisabled();
  const prevented = await input.evaluate((node) => {
    node.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
    const key = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
    node.dispatchEvent(key);
    return key.defaultPrevented;
  });
  expect(prevented).toBe(false);
  await expect(popup).toBeHidden();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await fieldset.evaluate((node) => (node.disabled = false));
  await input.focus();
  await input.press('ArrowDown');
  await expect(popup).toBeVisible();
  await expect(input).toHaveAttribute('aria-activedescendant', `${port}-react`);
});

test('Combobox commits authored text while retaining the distinct semantic option key', async ({ page }) => {
  test.skip(port === 'web', 'Managed runtime evidence.');
  await load(page);
  const input = page.getByRole('combobox', { name: 'Turkish city' });
  await input.fill('i');
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(input).toHaveValue('İstanbul');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  if (port === 'elements') await expect(page.locator('vf-combobox').nth(1)).toHaveAttribute('value', 'city-istanbul');
  else await expect(page.locator('body')).toHaveAttribute('data-combo-value', 'city-istanbul');
});

test('Combobox controlled selection and query preserve owner rejection and distinct display text', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Framework-controlled state evidence.');
  await load(page);
  const input = page.getByRole('combobox', { name: 'Controlled framework' });
  const body = page.locator('body');
  const react = page.locator('#controlled-react');
  const vue = page.locator('#controlled-vue');
  await expect(input).toHaveValue('React');
  await expect(react).toHaveAttribute('aria-selected', 'true');
  await expect(body).not.toHaveAttribute('data-controlled-value', /.+/);
  await expect(body).not.toHaveAttribute('data-controlled-query', /.+/);
  await input.fill('');
  // Navigation must observe the owner-committed query, not speculative native input.
  await expect(input).toHaveValue('');
  await expect(vue).toBeVisible();
  await input.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant', 'controlled-react');
  await input.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant', 'controlled-vue');
  await input.press('Enter');
  await expect(body).toHaveAttribute('data-controlled-value', 'vue-key');
  await expect(input).toHaveValue('');
  await expect(react).toHaveAttribute('aria-selected', 'true');
  await expect(vue).toHaveAttribute('aria-selected', 'false');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await page.locator('#accept-selection').click();
  await input.fill('v');
  await expect(input).toHaveValue('v');
  await expect(react).toBeHidden();
  await expect(vue).toBeVisible();
  await input.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant', 'controlled-vue');
  await input.press('Enter');
  await expect(input).toHaveValue('Vue');
  await expect(body).toHaveAttribute('data-controlled-query', 'Vue');
  await expect(vue).toHaveAttribute('aria-selected', 'true');
  await expect(input).toBeFocused();
  await page.locator('#external-selection').click();
  await expect(react).toHaveAttribute('aria-selected', 'true');
  await expect(input).toHaveValue('Vue');
  await expect(body).toHaveAttribute('data-controlled-query', 'Vue');
  await input.fill('blocked');
  await expect(body).toHaveAttribute('data-controlled-query', 'blocked');
  await expect(input).toHaveValue('Vue');
  await expect(vue).toBeVisible();
  await expect(react).toBeHidden();
});

test('options-based React autocomplete keeps editable focus, real label, committed form key and native popup', async ({
  page,
}, testInfo) => {
  test.skip(port !== 'react', 'React convenience API.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await load(page);
  const input = page.getByRole('combobox', { name: 'Country autocomplete', exact: true });
  const form = page.locator('#autocomplete-form');
  await page.getByRole('button', { name: 'Submit autocomplete' }).click();
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await input.fill('sing');
  await expect(page.getByRole('option', { name: 'Singapore', exact: true })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Indonesia', exact: true })).toBeHidden();
  await input.press('ArrowDown');
  await expect(input).toBeFocused();
  await input.press('Enter');
  await expect(input).toHaveValue('Singapore');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect.poll(() => form.evaluate((element) => new FormData(element).get('country'))).toBe('sg');
  await expect(input).not.toHaveAttribute('aria-invalid', 'true');
  await input.fill('Ind');
  await expect.poll(() => form.evaluate((element) => new FormData(element).get('country'))).toBe('sg');
  await page.getByRole('button', { name: 'After', exact: true }).focus();
  await expect(input).toHaveValue('Singapore');
  await page.getByRole('button', { name: 'Show countries' }).click();
  const popup = page.locator('#country-auto-popup');
  await expect(popup).toBeVisible();
  await expect(popup).toHaveCSS('opacity', '1');
  const width = await popup.evaluate((element) => element.getBoundingClientRect().width);
  const editorWidth = await input.evaluate(
    (element) => element.closest('[data-vf-text-field-control]').getBoundingClientRect().width,
  );
  expect(Math.abs(width - editorWidth)).toBeLessThan(3);
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((node, value) => node.setAttribute('data-vf-theme', value), theme);
    await page.screenshot({ path: testInfo.outputPath('autocomplete-single-' + theme + '.png') });
  }
  await input.press('Escape');
  await page.getByRole('button', { name: 'Reset autocomplete' }).click();
  await expect(input).toHaveValue('');
  await expect.poll(() => form.evaluate((element) => new FormData(element).get('country'))).toBe('');
});

test('multiple React autocomplete commits independent tags and submits repeated values', async ({ page }, testInfo) => {
  test.skip(port !== 'react', 'React convenience API.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await load(page);
  const input = page.getByRole('combobox', { name: 'Technology autocomplete', exact: true });
  await input.fill('Vue');
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(input).toHaveValue('');
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  const form = page.locator('#autocomplete-form');
  await expect
    .poll(() => form.evaluate((element) => new FormData(element).getAll('technology')))
    .toEqual(['React', 'Vue']);
  await expect(page.getByRole('button', { name: 'Remove Vue', exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('autocomplete-multiple.png') });
  await page.getByRole('button', { name: 'Remove React', exact: true }).click();
  await expect.poll(() => form.evaluate((element) => new FormData(element).getAll('technology'))).toEqual(['Vue']);
  await expect(page.getByRole('button', { name: 'Remove React', exact: true })).toHaveCount(0);
});

test('free text requires explicit commitment and serializes tagged values', async ({ page }) => {
  test.skip(port !== 'react', 'React convenience API.');
  await load(page);
  const input = page.getByRole('combobox', { name: 'Custom autocomplete', exact: true });
  await input.fill('custom value');
  await input.press('Enter');
  const form = page.locator('#autocomplete-form');
  await expect
    .poll(() => form.evaluate((element) => new FormData(element).get('custom')))
    .toBe(JSON.stringify({ kind: 'custom', text: 'custom value' }));
  await input.fill('not committed');
  await input.press('Tab');
  await expect(input).toHaveValue('custom value');
});

test('React Autocomplete opens on the first editor click and reopens while focus remains', async ({ page }) => {
  test.skip(port !== 'react', 'React convenience API.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await load(page);
  const input = page.getByRole('combobox', { name: 'Country autocomplete', exact: true });
  const arrow = page.getByRole('button', { name: 'Show countries', exact: true });
  const popup = page.locator('#country-auto-popup');
  await input.click();
  await expect(popup).toBeVisible();
  await expect(input).toBeFocused();
  await input.press('Escape');
  await expect(popup).toBeHidden();
  await input.click();
  await expect(popup).toBeVisible();
  await input.click();
  await expect(popup).toBeVisible();
  await arrow.click();
  await expect(popup).toBeHidden();
  await arrow.click();
  await expect(popup).toBeVisible();
  await expect(input).toBeFocused();
  await popup.getByRole('option', { name: 'Singapore' }).click();
  await expect(input).toHaveValue('Singapore');
  await expect(popup).toBeHidden();
  await input.click();
  await expect(popup).toBeVisible();
  await page.getByRole('button', { name: 'After', exact: true }).click();
  await expect(popup).toBeHidden();
  await arrow.click();
  await expect(popup).toBeVisible();
});

test.describe('React Autocomplete touch activation', () => {
  test.use({ hasTouch: true });
  test('a single tap opens either the editor or dropdown arrow', async ({ page }) => {
    test.skip(port !== 'react', 'React convenience API.');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await load(page);
    const input = page.getByRole('combobox', { name: 'Country autocomplete', exact: true });
    const arrow = page.getByRole('button', { name: 'Show countries', exact: true });
    const popup = page.locator('#country-auto-popup');
    await arrow.tap();
    await expect(popup).toBeVisible();
    await arrow.tap();
    await expect(popup).toBeHidden();
    await input.tap();
    await expect(popup).toBeVisible();
    await popup.getByRole('option', { name: 'Singapore' }).tap();
    await expect(input).toHaveValue('Singapore');
    await expect(popup).toBeHidden();
    await input.tap();
    await expect(popup).toBeVisible();
  });
});

test('advanced Autocomplete limits mounted custom options and exposes state, groups and footer', async ({ page }) => {
  test.skip(port !== 'react', 'React convenience API.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await load(page);
  const input = page.getByRole('combobox', { name: 'Advanced autocomplete' });
  const listbox = page.locator('#advanced-auto-listbox');
  const popup = page.locator('#advanced-auto-popup');
  await input.click();
  await expect(listbox.getByRole('option')).toHaveCount(2);
  await expect(listbox.getByRole('option').first()).toHaveText('Alpha');
  await expect(listbox.getByRole('option').last()).toHaveText('Beta');
  await expect(listbox.locator('[data-custom-heading]')).toHaveCount(2);
  await expect(popup).toHaveCSS('border-radius', '12px');
  await expect(listbox.locator('.advanced-row')).toHaveCount(2);
  await expect(popup.getByRole('status')).toHaveText('Showing 2 of 5');
  await input.press('ArrowDown');
  await expect(listbox.locator('[data-highlighted="true"]')).toHaveText('Alpha');
  await input.press('Tab');
  await expect(popup.getByRole('button', { name: 'Load additional options' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-more-requested', 'true');
  await expect(popup.getByRole('button', { name: 'Load additional options' })).toHaveCount(0);
});

test('creation is a request; only accepted application records become selection', async ({ page }) => {
  test.skip(port !== 'react', 'React convenience API.');
  await load(page);
  const input = page.getByRole('combobox', { name: 'Advanced autocomplete' });
  await input.fill('Nova');
  const create = page.getByRole('option', { name: 'Create "Nova"' });
  await expect(create).toBeVisible();
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(page.locator('#create-draft')).toHaveText('Nova');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', { name: 'Reject new value' }).click();
  await expect(input).toHaveValue('');
  await input.fill('Nova');
  await create.click();
  await page.getByRole('button', { name: 'Approve new value' }).click();
  await expect(input).toHaveValue('Nova');
  await input.click();
  await expect(create).toHaveCount(0);
});

test('start and end align logical edges of a wider popup in LTR and RTL', async ({ page }, testInfo) => {
  test.skip(port !== 'react', 'React convenience API.');
  await page.setViewportSize({ width: 1440, height: 1400 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await load(page);
  const input = page.getByRole('combobox', { name: 'Advanced autocomplete' });
  const popup = page.locator('#advanced-auto-popup');
  async function aligned(edge, placement, direction, side = placement.split('-')[0]) {
    await input.click();
    await expect(popup).toBeVisible();
    await expect(popup).toHaveAttribute('data-vf-placement', placement);
    await expect(popup).toHaveCSS('direction', direction);
    let measured;
    try {
      await expect
        .poll(async () => {
          measured = await input.evaluate((node) => {
            const control = node.closest('[data-vf-text-field-control]');
            const surface = document.getElementById('advanced-auto-popup');
            const editor = control.getBoundingClientRect();
            const popup = surface.getBoundingClientRect();
            const css = getComputedStyle(surface);
            return {
              left: Math.abs(editor.left - popup.left),
              right: Math.abs(editor.right - popup.right),
              top: Math.abs(editor.top - popup.bottom),
              bottom: Math.abs(editor.bottom - popup.top),
              fitsViewport:
                popup.left >= 0 && popup.right <= innerWidth && popup.top >= 0 && popup.bottom <= innerHeight,
              wider: popup.width > editor.width,
              editor: editor.toJSON(),
              popup: popup.toJSON(),
              anchorName: getComputedStyle(control).getPropertyValue('anchor-name'),
              positionAnchor: css.getPropertyValue('position-anchor'),
              positionArea: css.getPropertyValue('position-area'),
              direction: css.direction,
              justifySelf: css.justifySelf,
              matchesRtl: surface.matches(':dir(rtl)'),
            };
          });
          return measured.wider && measured.fitsViewport ? Math.max(measured[edge], measured[side]) : Infinity;
        })
        .toBeLessThan(3);
    } catch (error) {
      await testInfo.attach('combobox-placement-diagnostic', {
        body: JSON.stringify({ edge, placement, direction, side, measured }, null, 2),
        contentType: 'application/json',
      });
      console.error('Combobox placement diagnostic:', JSON.stringify({ edge, placement, direction, side, measured }));
      throw error;
    }
    await input.press('Escape');
  }
  await aligned('left', 'bottom-start', 'ltr');
  await page.getByRole('button', { name: 'Align end' }).click();
  await aligned('right', 'bottom-end', 'ltr');
  await page.getByRole('button', { name: 'Align top start' }).click();
  await aligned('left', 'top-start', 'ltr');
  await page.getByRole('button', { name: 'Align top end' }).click();
  await aligned('right', 'top-end', 'ltr');
  await page.getByRole('button', { name: 'Direction RTL' }).click();
  await aligned('left', 'top-end', 'rtl');
  await page.getByRole('button', { name: 'Align top start' }).click();
  await aligned('right', 'top-start', 'rtl');
  await page.getByRole('button', { name: 'Align start' }).click();
  await aligned('right', 'bottom-start', 'rtl');
  await page.getByRole('button', { name: 'Align end' }).click();
  await aligned('left', 'bottom-end', 'rtl');

  // With insufficient room on both axes, the native collision policy must
  // flip above and align the opposite edge, without changing the requested placement.
  await page.locator('#advanced-auto-fixture').evaluate((element) => {
    Object.assign(element.style, {
      position: 'fixed',
      margin: '0',
      left: 'calc(100vw - 230px)',
      top: 'calc(100vh - 90px)',
    });
  });
  await aligned('right', 'bottom-end', 'rtl', 'top');
});
