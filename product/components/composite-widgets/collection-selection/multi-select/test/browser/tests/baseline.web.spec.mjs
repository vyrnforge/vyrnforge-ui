import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';

test('MultiSelect Web baseline exposes authored semantics and canonical styling', async ({ page }) => {
  await page.goto('/components/multi-select/web.html');
  const trigger = page.locator('[data-vf-multi-select-trigger]').first();
  const listbox = page.getByRole('listbox', { name: 'Choose items' });
  await expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
  await expect(trigger).toHaveAttribute(
    'aria-controls',
    await page.locator('[data-vf-multi-select-content]').first().getAttribute('id'),
  );
  await trigger.click();
  await expect(listbox).toBeVisible();
  await expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
  await expect(listbox).toHaveCSS('display', 'grid');
  await expect(listbox).toHaveCSS('min-width', '192px');
  await expect(page.locator('#web-one')).toHaveCSS('padding-left', '16px');
  await expect(page.locator('#web-disabled')).toBeDisabled();
  await expectNoAxeViolations(page);
});
