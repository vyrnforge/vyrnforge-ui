import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';

const port = process.env.VF_COMPONENT_PORT || 'react';

test.describe('STD-09 native table management', () => {
  test.skip(port !== 'react', 'Representative STD-09 evidence is intentionally bounded to the React public-entrypoint consumer.');

  test('preserves native semantics, sort state, page selection scope, and focus', async ({ page }) => {
    await page.goto('/components/app-shell/data-table-management-react.html');

    const table = page.getByRole('table', { name: 'Records available for review' });
    await expect(table).toBeVisible();
    const nameHeader = table.getByRole('columnheader').nth(1);
    const nameSort = nameHeader.getByRole('button');
    await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
    await expect(nameSort).toHaveAccessibleName(/Name, ascending/);
    const rows = table.getByRole('rowheader');
    await expect(rows).toHaveText(['Atlas', 'Beacon', 'Cedar', 'Delta', 'Ember'], { useInnerText: true });
    await expectNoAxeViolations(page);
    const contextTrigger = table.getByRole('group', { name: 'Atlas context commands' });
    await contextTrigger.focus();
    await page.keyboard.press('Shift+F10');
    await expect(page.getByRole('menu', { name: 'Atlas context menu' }).getByRole('menuitem', { name: 'Archive' })).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('Escape');
    await expect(contextTrigger).toBeFocused();

    await nameSort.click();
    await expect(nameHeader).toHaveAttribute('aria-sort', 'descending');
    await expect(nameSort).toHaveAccessibleName(/Name, descending/);
    await expect(nameSort).toBeFocused();
    await expect(rows).toHaveText(['Lumen', 'Keystone', 'Juniper', 'Indigo', 'Harbor'], { useInnerText: true });

    await page.getByRole('checkbox', { name: 'Select Lumen' }).check();
    const pageSelector = page.getByRole('checkbox', { name: 'Select all rows on this page' });
    await expect(pageSelector).toHaveJSProperty('indeterminate', true);
    await expect(page.getByRole('status').filter({ hasText: 'selected on this page' })).toContainText('1 selected on this page');
    await expect(page.getByRole('status').filter({ hasText: 'selected on this page' })).toContainText('Off-page results are not selected');

    await pageSelector.check();
    await expect(pageSelector).toBeChecked();
    for (const name of ['Lumen', 'Keystone', 'Juniper', 'Indigo', 'Harbor']) {
      await expect(table.getByRole('checkbox', { name: `Select ${name}`, exact: true })).toBeChecked();
    }
    await expect(page.getByRole('status').filter({ hasText: 'selected on this page' })).toContainText('5 selected on this page');

    const bulk = page.getByRole('button', { name: 'Mark selected on this page reviewed' });
    await bulk.click();
    await expect(bulk).toBeFocused();
    await expect(page.getByRole('status').filter({ hasText: 'marked reviewed' })).toContainText('5 selected rows on this page marked reviewed');

    const next = page.getByRole('link', { name: 'Next page' });
    await next.click();
    await expect(next).toBeFocused();
    await expect(page.getByText(/Page 2 of 3/)).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'selected on this page' })).toContainText('0 selected on this page');
    await expect(rows).toHaveText(['Grove', 'Fjord', 'Ember', 'Delta', 'Cedar'], { useInnerText: true });
    await expect(pageSelector).not.toBeChecked();
    await expect(table.locator('tbody').getByRole('checkbox', { checked: true })).toHaveCount(0);
    await expect(bulk).toBeDisabled();
    await page.getByRole('link', { name: 'Previous page' }).click();
    await expect(rows).toHaveText(['Lumen', 'Keystone', 'Juniper', 'Indigo', 'Harbor'], { useInnerText: true });
    await expect(pageSelector).toBeChecked();
    await expect(table.locator('tbody').getByRole('checkbox', { checked: true })).toHaveCount(5);
  });

  test('keeps the task accessible at 320 CSS pixels without page-level horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/components/app-shell/data-table-management-react.html');

    const metrics = await page.evaluate(() => ({ documentWidth: document.documentElement.scrollWidth, viewportWidth: window.innerWidth }));
    expect(metrics.documentWidth).toBeLessThanOrEqual(metrics.viewportWidth);
    await expect(page.getByRole('button', { name: /Name, ascending/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Mark selected on this page reviewed' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Record pages' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Record table' })).toBeVisible();
  });
});
