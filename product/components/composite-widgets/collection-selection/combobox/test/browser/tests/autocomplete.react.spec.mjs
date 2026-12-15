import { test, expect } from '@playwright/test';

async function load(page) {
  await page.goto('/components/combobox/react.html');
  await page.waitForFunction(() => document.body.dataset.comboReady === 'true');
}

test('options-based React autocomplete keeps editable focus, real label, committed form key and native popup', async ({
  page,
}, testInfo) => {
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
  const highlighted = page.getByRole('option', { name: 'Singapore', exact: true });
  await expect(highlighted).toHaveAttribute('data-vf-combobox-active', '');
  await expect(highlighted).toHaveCSS('outline-width', '2px');
  await expect(highlighted).toHaveCSS('outline-style', 'solid');
  await expect(highlighted).not.toHaveAttribute('data-vf-combobox-committed', '');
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
  await expect(highlighted).toHaveAttribute('data-vf-combobox-committed', '');
  await expect(highlighted).toHaveCSS('box-shadow', /inset/);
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
  await expect(listbox.locator('[data-vf-combobox-active]')).toHaveCSS('outline-style', 'solid');
  await input.press('Tab');
  await expect(popup.getByRole('button', { name: 'Load additional options' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-more-requested', 'true');
  await expect(popup.getByRole('button', { name: 'Load additional options' })).toHaveCount(0);
});

test('creation is a request; only accepted application records become selection', async ({ page }) => {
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
