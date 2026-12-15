import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';
async function load(page) {
  await page.goto(`/components/segmented-control/${port}.html`);
  if (port !== 'web') await expect(page.locator('body')).toHaveAttribute('data-segmented-ready', 'true');
}
test('SegmentedControl uses native radios, one Tab entry, disabled skip, independent groups and form submission', async ({
  page,
}) => {
  await load(page);
  const group = page.getByRole('radiogroup', { name: 'View', exact: true }),
    other = page.getByRole('radiogroup', { name: 'Other view' }),
    empty = page.getByRole('radiogroup', { name: 'Empty view' });
  const list = group.getByRole('radio', { name: 'List' }),
    grid = group.getByRole('radio', { name: 'Grid' }),
    details = group.getByRole('radio', { name: 'Details' });
  await expect(list).toBeChecked();
  await expect(group.getByRole('radio', { name: 'Disabled' })).toBeDisabled();
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  await expect(list).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(grid).toBeFocused();
  await expect(grid).toBeChecked();
  await page.keyboard.press('ArrowRight');
  await expect(details).toBeChecked();
  // Native radio boundary and RTL behavior can differ by engine. Prove parity
  // with an independent, unstyled HTML radio group rather than forcing wrap.
  await page.evaluate(() => {
    const form = document.createElement('form');
    form.id = 'native-reference';
    for (const value of ['list', 'disabled', 'grid', 'details']) {
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'reference';
      input.value = value;
      input.disabled = value === 'disabled';
      input.checked = value === 'details';
      form.append(input);
    }
    document.body.append(form);
  });
  const reference = page.locator('#native-reference');
  await reference.locator('[value="details"]').focus();
  await page.keyboard.press('ArrowRight');
  const boundaryValue = await reference.locator(':checked').inputValue();
  await details.focus();
  await page.keyboard.press('ArrowRight');
  await expect(group.locator('input:checked')).toHaveValue(boundaryValue);

  await reference.evaluate((element) => element.setAttribute('dir', 'rtl'));
  await reference.locator('[value="grid"]').focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  const rtlValue = await reference.locator(':checked').inputValue();
  await group.evaluate((element) => element.setAttribute('dir', 'rtl'));
  await grid.focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  await expect(group.locator('input:checked')).toHaveValue(rtlValue);
  await expect(group.locator('input:checked')).toBeFocused();
  await reference.evaluate((element) => element.remove());
  await expect(other.getByRole('radio', { name: 'Grid' })).toBeChecked();
  expect(await page.locator('#form').evaluate((form) => new FormData(form).get('view'))).toBe(rtlValue);
  await page.keyboard.press('Tab');
  await expect(other.getByRole('radio', { name: 'Grid' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(empty.getByRole('radio', { name: 'List' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(empty.getByRole('radio', { name: 'List' })).toBeChecked();
  await expectNoAxeViolations(page);
});
test('controlled rejection restores committed native checked value', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Native authored groups do not own controlled state.');
  await load(page);
  const group = page.getByRole('radiogroup', { name: 'Controlled view' });
  await group.getByRole('radio', { name: 'List' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('body')).toHaveAttribute('data-requested', 'grid');
  await expect(group.getByRole('radio', { name: 'List' })).toBeChecked();
  await expect(group.getByRole('radio', { name: 'Grid' })).not.toBeChecked();
});
test('native input names and authored labels exist before activation', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(`/components/segmented-control/${port}.html`);
    const group = page.getByRole('radiogroup', { name: 'View', exact: true });
    await expect(group.getByRole('radio', { name: 'List' })).toHaveAttribute('type', 'radio');
    await expect(group.getByRole('radio', { name: 'List' })).toHaveAttribute('name', 'view');
  } finally {
    await context.close();
  }
});
test('Web CSS reflects native checked and focus state', async ({ page }) => {
  test.skip(port !== 'web', 'Web owns standalone CSS evidence.');
  await load(page);
  const group = page.getByRole('radiogroup', { name: 'View', exact: true });
  await expect(group).toHaveCSS('max-inline-size', '100%');
  const label = group.locator('label').first();
  await expect(label).toHaveCSS('font-weight', '600');
  await expect(label).toHaveCSS('background-color', 'rgb(237, 246, 255)');
  await expect(label).toHaveCSS('box-shadow', /inset/);
  await page.locator('html').evaluate((node) => node.setAttribute('data-vf-theme', 'dark'));
  await expect(label).toHaveCSS('background-color', 'rgb(16, 43, 66)');
  await page.locator('html').evaluate((node) => node.setAttribute('data-vf-theme', 'light'));
  await group.getByRole('radio', { name: 'List' }).focus();
  await expect(label).toHaveCSS('outline-style', 'solid');
  // The authored label and radio hooks must resolve identical shared geometry.
  const second = group.locator('label').nth(2);
  await label.evaluate((node) => node.setAttribute('data-vf-icon-only', ''));
  await second.locator('input').evaluate((node) => node.setAttribute('data-vf-icon-only', ''));
  // Real icon-only markup has no visible text; accessible names remain on radios.
  for (const item of [label, second]) {
    await item.evaluate((node) => {
      const input = node.querySelector('input');
      input.setAttribute('aria-label', node.textContent.trim());
      for (const child of Array.from(node.childNodes)) if (child !== input) child.remove();
    });
    const dimensions = await item.evaluate((node) => {
      const rect = node.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    });
    expect(dimensions.width).toBeGreaterThanOrEqual(32);
    expect(dimensions.width).toBe(dimensions.height);
  }
  await second.click();
  await expect(second.locator('input')).toBeChecked();
  await expect(second).toHaveCSS('box-shadow', /inset/);
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(second).toHaveCSS('outline-style', 'solid');
});

test('native radio reset restores independent defaults, empty selection and committed controlled state', async ({
  page,
}) => {
  await load(page);
  const group = page.getByRole('radiogroup', { name: 'View', exact: true });
  const other = page.getByRole('radiogroup', { name: 'Other view', exact: true });
  const empty = page.getByRole('radiogroup', { name: 'Empty view', exact: true });
  const form = page.locator('#form');
  const managed = port !== 'web' && port !== 'elements';
  const initial = group.getByRole('radio', { name: 'List' });
  const changed = group.getByRole('radio', { name: 'Grid' });
  const name = await changed.getAttribute('name');
  await changed.press('Space');
  await empty.getByRole('radio', { name: 'List' }).press('Space');
  await expect(changed).toBeChecked();
  await expect(empty.locator('input:checked')).toHaveCount(1);
  if (managed) {
    await page.locator('#set-controlled').click();
    await expect(
      page.getByRole('radiogroup', { name: 'Controlled view' }).getByRole('radio', { name: 'Details' }),
    ).toBeChecked();
    await expect(page.locator('body')).toHaveAttribute('data-view-requests', '1');
  }
  await form.evaluate(async (element) => {
    element.addEventListener('reset', (event) => event.preventDefault(), { once: true });
    element.reset();
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  });
  await expect(changed).toBeChecked();
  await form.evaluate((element) => {
    element.addEventListener('change', () => {
      document.body.dataset.resetChange = 'unexpected';
    });
    const button = document.createElement('button');
    button.type = 'reset';
    button.textContent = 'Reset choices';
    element.append(button);
  });
  await page.getByRole('button', { name: 'Reset choices' }).click();
  await expect(initial).toBeChecked();
  await expect(other.getByRole('radio', { name: 'Grid' })).toBeChecked();
  await expect(empty.locator('input:checked')).toHaveCount(0);
  expect(await form.evaluate((element, name) => new FormData(element).get(name), name)).toBe('list');
  await expect(page.locator('body')).not.toHaveAttribute('data-reset-change', 'unexpected');
  if (managed) {
    await expect(
      page.getByRole('radiogroup', { name: 'Controlled view' }).getByRole('radio', { name: 'Details' }),
    ).toBeChecked();
    await expect(page.locator('body')).toHaveAttribute('data-view-requests', '1');
    await expect(page.locator('body')).not.toHaveAttribute('data-requested', /.+/);
  }
  await changed.press('Space');
  await expect(changed).toBeChecked();
  expect(await form.evaluate((element, name) => new FormData(element).get(name), name)).toBe('grid');
  if (managed) await expect(page.locator('body')).toHaveAttribute('data-view-requests', '2');
});

test('SegmentedControl scopes item sizing while preserving native radios', async ({ page }, testInfo) => {
  await load(page);
  const group = page.getByRole('radiogroup', { name: 'View', exact: true });
  const other = page.getByRole('radiogroup', { name: 'Other view', exact: true });
  const label = group.locator('[data-vf-segmented-control-item]').first();
  const otherLabel = other.locator('[data-vf-segmented-control-item]').first();
  const radio = group.getByRole('radio', { name: 'List', exact: true });
  await expect(label).toHaveCSS('min-height', '40px');
  await page.locator('html').evaluate((el) => el.setAttribute('data-vf-density', 'compact'));
  await expect(label).toHaveCSS('min-height', '32px');
  await page.locator('html').evaluate((el) => el.setAttribute('data-vf-control-size', 'lg'));
  await expect(label).toHaveCSS('min-height', '48px');
  await group.evaluate((el) => el.setAttribute('data-vf-control-size', 'sm'));
  await expect(label).toHaveCSS('min-height', '32px');
  await expect(otherLabel).toHaveCSS('min-height', '48px');
  await label.evaluate((el) => el.setAttribute('data-vf-size', 'md'));
  await expect(label).toHaveCSS('min-height', '40px');
  await expect(radio).toBeChecked();
  await expect(radio).toHaveCSS('width', '1px');
  await expect(radio).toHaveCSS('height', '1px');
  if (port === 'web') await group.screenshot({ path: testInfo.outputPath('segmented-control-scoped-size.png') });
  await group.getByRole('radio', { name: 'Grid', exact: true }).press('Space');
  await expect(group.getByRole('radio', { name: 'Grid', exact: true })).toBeChecked();
});
