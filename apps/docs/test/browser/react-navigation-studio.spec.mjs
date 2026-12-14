import { test, expect } from '@playwright/test';
const studioFor = (page, id) => page.locator('[data-vf-docs-react-' + id + '] [data-vf-docs-component-studio]');
const previewFor = studio => studio.locator('.vf-docs-component-playground-preview');
const sourceFor = studio => studio.getByRole('region', { name: 'Generated React usage' });

test('React Pagination Studio uses one inline editor for any destination and adapts without a popup', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/next/react/components/pagination/');
  const studio = studioFor(page, 'pagination');
  const preview = previewFor(studio);
  const nav = preview.getByRole('navigation', { name: 'Result pages' });
  const selected = nav.getByRole('link', { name: /^Page / }).and(nav.locator('[aria-current="page"]'));
  const before = nav.getByRole('button', { name: 'Jump to any page, before current page', exact: true });
  const after = nav.getByRole('button', { name: 'Jump to any page, after current page', exact: true });
  const input = nav.getByRole('textbox', { name: 'Go to page' });
  const status = preview.getByRole('status');
  await studio.getByRole('radiogroup', { name: 'Quick preview width' }).getByRole('radio', { name: '1024 px', exact: true }).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
  await expect(selected).toHaveAccessibleName('Page 50');
  await expect(status).toHaveText('Page 50 of 120');
  await expect(before).toBeVisible();
  await expect(after).toBeVisible();
  await before.focus();
  await page.keyboard.press('Enter');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('50');
  expect(await input.evaluate(el => [el.selectionStart, el.selectionEnd])).toEqual([0, 2]);
  await expect(input).toHaveAccessibleDescription('Enter to jump');
  await expect(selected).toHaveCount(0);
  await expect(nav.getByRole('dialog')).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Previous', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Next', exact: true })).toBeVisible();
  await expect(status).toHaveText('Page 50 of 120');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await preview.screenshot({ path: testInfo.outputPath('react-pagination-inline-editor.png'), animations: 'disabled' });
  for (const invalid of ['121', '']) {
    await input.fill('50');
    await input.fill(invalid);
    await expect(input).toHaveValue(invalid === '' ? '' : '50');
    await input.press('Enter');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(nav.getByRole('alert')).toHaveText('Enter a whole page number from 1 to 120.');
    await expect(status).toHaveText('Page 50 of 120');
    await expect(input).toBeFocused();
  }
  await page.keyboard.press('Escape');
  await expect(before).toBeFocused();
  await expect(selected).toHaveAccessibleName('Page 50');
  await before.click();
  expect(await input.evaluate(el => [el.selectionStart, el.selectionEnd])).toEqual([2, 2]);
  await input.fill('85');
  await input.press('Enter');
  await expect(selected).toHaveAccessibleName('Page 85');
  await expect(selected).toBeFocused();
  await studio.getByRole('radiogroup', { name: 'Quick preview width' }).getByRole('radio', { name: '320 px', exact: true }).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
  // Adaptive presentation may expose links or the inline editor. The
  // committed page must survive a documentation-only preview width change.
  await expect(status).toHaveText('Page 85 of 120');
  await expect(nav).toBeVisible();
  expect(await nav.evaluate(node => node.scrollWidth <= node.clientWidth + 2)).toBe(true);
  await expect(sourceFor(studio)).toContainText('120');
  expect(errors).toEqual([]);
});
