import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';
test('permission-aware task preserves work across authoritative denial and mid-task access loss', async ({ page }) => {
  await page.goto('/components/app-shell/permission-access-react.html');

  const draft = page.getByLabel('Plan notes');
  const save = page.getByRole('button', { name: 'Save changes', exact: true });
  const impersonation = page.getByLabel('Impersonation context');

  await expect(impersonation).toContainText('Avery');
  await expect(impersonation).toContainText('Jordan');
  await expect(page.getByText('Illustrative organization role:')).toContainText('Editor');
  await expect(draft).not.toHaveAttribute('readonly');

  await draft.fill('Quarterly plan draft — unsaved change');
  await save.click();

  await expect(page.getByText('Your changes were not saved because edit access is no longer available. Your draft is preserved here.')).toBeVisible();
  await expect(draft).toHaveValue('Quarterly plan draft — unsaved change');
  await expect(draft).toHaveAttribute('readonly', '');
  await expect(save).toBeDisabled();
  await expect(page.getByText('Last committed value: “Quarterly plan draft”.')).toBeVisible();

  await draft.focus();
  await expect(draft).toBeFocused();

  const requestAccess = page.getByRole('button', { name: 'Request edit access', exact: true });
  await expect(requestAccess).toBeEnabled();
  await requestAccess.click();
  await expect(page.getByRole('button', { name: 'Request submitted', exact: true })).toBeDisabled();
  await expect(page.getByText('Edit access request submitted. Access has not been granted yet.')).toBeVisible();

  await page.getByRole('button', { name: 'Grant edit access for demo', exact: true }).click();
  await expect(draft).not.toHaveAttribute('readonly');
  await draft.fill('Second unsaved draft');
  await page.getByRole('button', { name: 'Revoke edit access for demo', exact: true }).click();
  await expect(draft).toHaveValue('Second unsaved draft');
  await expect(draft).toHaveAttribute('readonly', '');
  await expect(page.getByText('Edit access changed while you were working. Your unsaved draft is preserved in read-only mode.')).toBeVisible();

  await expect(impersonation).toBeVisible();
  await page.getByRole('button', { name: 'End impersonation', exact: true }).click();
  await expect(impersonation).toHaveCount(0);
  await expect(page.getByText('Avery is using their own identity.')).toBeVisible();

  
  await expectNoAxeViolations(page);
});

test('item management preserves transaction truth and retries only unresolved bulk results', async ({ page }) => {
  await page.goto('/components/app-shell/item-management-react.html');

  const createName = page.locator('#crud-create-name');
  await createName.fill('Delta');
  await page.getByRole('button', { name: 'Create item', exact: true }).click();
  await expect(page.getByText('Created Delta.', { exact: true })).toBeVisible();
  await expect(page.locator('[data-item-id="item-5"]')).toContainText('Delta');

  await page.getByRole('button', { name: 'Edit Atlas', exact: true }).click();
  const editName = page.locator('#crud-edit-name');
  await expect(editName).toHaveValue('Atlas');
  await editName.fill('Atlas revised');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.locator('[data-item-id="atlas"]')).toContainText('Atlas revised');

  await page.getByRole('button', { name: 'Archive Beacon', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Restore Beacon', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Restore Beacon', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Archive Beacon', exact: true })).toBeVisible();

  await page.getByRole('checkbox', { name: 'Select Atlas revised', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Select Beacon', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Select Cedar', exact: true }).check();
  await expect(page.getByText('3 selected. Selection applies only to the explicitly checked active items.', { exact: true })).toBeVisible();

  const archiveSelected = page.getByRole('button', { name: 'Archive selected', exact: true });
  await archiveSelected.focus();
  await archiveSelected.click();
  await expect(page.getByText('1 item archived. 1 needs attention. 1 outcome is unknown.', { exact: true })).toBeVisible();
  await expect(archiveSelected).toBeFocused();
  await expect(page.getByRole('button', { name: 'Restore Atlas revised', exact: true })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Select Beacon', exact: true })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Select Cedar', exact: true })).toBeChecked();
  await expect(page.getByText('Beacon: Retention hold prevents archiving.', { exact: true })).toBeVisible();
  await expect(page.getByText('Cedar: outcome unknown; reconcile before retrying.', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Retry unresolved', exact: true }).click();
  await expect(page.getByText('2 unresolved items archived. Known successes were not repeated.', { exact: true })).toBeVisible();
  await expect(page.getByText('Last retry request: Beacon, Cedar.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Restore Beacon', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Restore Cedar', exact: true })).toBeVisible();

  
  await expectNoAxeViolations(page);
});
