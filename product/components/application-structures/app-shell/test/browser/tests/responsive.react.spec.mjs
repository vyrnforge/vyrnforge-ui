import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';
import { expectNoPageInlineOverflow, attachViewportScreenshot } from '../../../../../../../tooling/testing/responsive-evidence.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';

test('STD-21 data-list task preserves selection, required actions, focus, and reflow across wide, zoom-equivalent, and 320 CSS pixel layouts', async ({ page }, testInfo) => {
  test.skip(port !== 'react', 'STD-21 representative responsive application evidence is intentionally verified through the React public entrypoints.');

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/components/app-shell/item-management-react.html');

  const atlas = page.getByRole('checkbox', { name: 'Select Atlas', exact: true });
  const beacon = page.getByRole('checkbox', { name: 'Select Beacon', exact: true });
  const archiveSelected = page.getByRole('button', { name: 'Archive selected', exact: true });
  const clearSelection = page.getByRole('button', { name: 'Clear selection', exact: true });

  await atlas.check();
  await beacon.check();
  await archiveSelected.focus();
  await expect(atlas).toBeChecked();
  await expect(beacon).toBeChecked();
  await expect(page.getByText('2 selected. Selection applies only to the explicitly checked active items.', { exact: true })).toBeVisible();
  await expect(archiveSelected).toBeFocused();
  await expectNoPageInlineOverflow(page);
  await attachViewportScreenshot(page, testInfo, 'data-list-wide-1280');

  await page.setViewportSize({ width: 640, height: 900 });
  await expect(atlas).toBeChecked();
  await expect(beacon).toBeChecked();
  await expect(archiveSelected).toBeVisible();
  await expect(clearSelection).toBeVisible();
  await expect(archiveSelected).toBeFocused();
  await expectNoPageInlineOverflow(page);
  await attachViewportScreenshot(page, testInfo, 'data-list-zoom-equivalent-640');

  await page.setViewportSize({ width: 320, height: 900 });
  await expect(atlas).toBeChecked();
  await expect(beacon).toBeChecked();
  await expect(page.getByText('2 selected. Selection applies only to the explicitly checked active items.', { exact: true })).toBeVisible();
  await expect(archiveSelected).toBeVisible();
  await expect(clearSelection).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit Atlas', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Archive Beacon', exact: true })).toBeVisible();
  await expect(archiveSelected).toBeFocused();
  await expectNoPageInlineOverflow(page);
  await attachViewportScreenshot(page, testInfo, 'data-list-reflow-320');

  await archiveSelected.press('Tab');
  await expect(clearSelection).toBeFocused();

  
  await expectNoAxeViolations(page);
});
