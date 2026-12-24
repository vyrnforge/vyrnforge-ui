import { test, expect } from '@playwright/test';
import { expectHiddenAndRestored, expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';

async function assertSplitButtonSemantics(page) {
  await expectHiddenAndRestored(page.locator('[data-vf-split-button-root]').first());
  await expectHiddenAndRestored(page.locator('[data-vf-split-button-action]').first());
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'More save options' })).toHaveAttribute('aria-haspopup', 'menu');
  await expect(page.locator('#trigger')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#menu')).toBeHidden();
  await expectNoAxeViolations(page);
}

test('Web split button has independently authored primary and menu-trigger names', async ({ page }) => {
  test.skip(port !== 'web', 'Runtime semantics are verified in the primary activation scenario.');
  await page.goto('/components/split-button/web.html');
  await assertSplitButtonSemantics(page);
});

test('runtime split button keeps primary activation independent and inherits keyboard menu behavior', async ({
  page,
}) => {
  test.skip(port === 'web', 'Web owns authored native button and CSS semantics.');
  await page.goto(`/components/split-button/${port}.html`);
  if (port === 'elements') await expect(page.locator('body')).toHaveAttribute('data-split-ready', 'true');
  await assertSplitButtonSemantics(page);
  const body = page.locator('body');
  const action = page.locator('#action');
  const trigger = page.locator('#trigger');
  const menu = page.locator('#menu');
  const copy = page.locator('#copy');
  const archive = page.locator('#archive');
  await action.click();
  await expect(body).toHaveAttribute('data-primary-count', '1');
  await expect(menu).toBeHidden();
  await action.focus();
  await page.keyboard.press('Space');
  await expect(body).toHaveAttribute('data-primary-count', '2');
  await expect(menu).toBeHidden();
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await expect(menu).toBeVisible();
  if (port === 'react') await expect(menu).toHaveCSS('animation-name', 'vf-motion-enter-reveal');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(copy).toBeFocused();
  await expect(body).toHaveAttribute('data-primary-count', '2');
  await expectNoAxeViolations(page);
  await page.keyboard.press('ArrowDown');
  await expect(archive).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(body).not.toHaveAttribute('data-selected-count', /.+/);
  await page.keyboard.press('Enter');
  await expect(copy).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(body).toHaveAttribute('data-selected-count', '1');
  await expect(body).toHaveAttribute('data-primary-count', '2');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(archive).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(menu).toBeHidden();
  await expect(page.locator('#after')).toBeFocused();
  if (port === 'react') {
    const form = page.locator('#guarded-form');
    for (const control of [form.locator('[data-vf-split-button-action]'), form.locator('[data-vf-split-button-trigger]')]) {
      await control.focus();
      await expect(control).toBeFocused();
      await control.press('Enter');
      await control.press('Space');
      await control.evaluate(node => node.click());
    }
    const guardedTrigger = form.locator('[data-vf-split-button-trigger]');
    await guardedTrigger.press('ArrowDown');
    await guardedTrigger.press('ArrowUp');
    await expect(guardedTrigger).toBeFocused();
    await expect(guardedTrigger).toHaveAttribute('aria-expanded', 'false');
    await expect(body).toHaveAttribute('data-primary-count', '2');
    await expect(body).toHaveAttribute('data-selected-count', '1');
    await expect(body).not.toHaveAttribute('data-unexpected-submit', 'true');
  }
});
