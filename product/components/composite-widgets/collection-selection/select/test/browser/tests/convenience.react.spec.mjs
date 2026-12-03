import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';

test('React convenience Select renders labels, keeps form value, clears and resets', async ({ page }) => {
  await page.goto('/components/select/react.html');
  await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
  const trigger = page.locator('#simple-trigger');
  const form = page.locator('#simple-select-form');
  await expect(trigger).toHaveAccessibleName('Country Indonesia');
  const submitted = () => form.evaluate((element) => new FormData(element).get('country'));
  expect(await submitted()).toBe('id');
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('listbox', { name: 'Country' })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Indonesia, Jakarta' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('option', { name: 'Singapore' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAccessibleName('Country Singapore');
  expect(await submitted()).toBe('sg');
  await form.getByRole('button', { name: 'Clear country' }).click();
  await expect(trigger).toHaveAccessibleName('Country Choose country');
  await expect(trigger).toBeFocused();
  expect(await submitted()).toBe('');
  await form.getByRole('button', { name: 'Reset country' }).click();
  await expect(trigger).toHaveAccessibleName('Country Indonesia');
  expect(await submitted()).toBe('id');
  await expectNoAxeViolations(page);
});

test('React Select popup matches the whole field and escapes clipped parents', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/components/select/react.html');
  await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
  const form = page.locator('#simple-select-form');
  await form.evaluate((node) => {
    node.style.width = '240px';
    node.style.overflow = 'hidden';
  });
  const frame = form.locator('[data-vf-select-control]');
  const trigger = page.locator('#simple-trigger');
  await expect(frame).toHaveCSS('border-radius', '12px');
  await trigger.click();
  const popup = page.getByRole('listbox', { name: 'Country' });
  await expect(popup).toBeVisible();
  await expect
    .poll(async () => {
      const a = await frame.boundingBox(),
        b = await popup.boundingBox();
      return a && b ? Math.abs(a.width - b.width) : 100;
    })
    .toBeLessThan(3);
  await expect
    .poll(async () => {
      const b = await popup.boundingBox();
      return !!b && b.x >= -1 && b.x + b.width <= 376 && b.y >= -1 && b.y + b.height <= 801;
    })
    .toBe(true);
  await expect(popup).toHaveAttribute('data-vf-placement', 'bottom-start');
  await page.screenshot({ path: testInfo.outputPath('select-viewport-light.png'), animations: 'disabled' });
  await page.locator('html').evaluate((node) => node.setAttribute('data-vf-theme', 'dark'));
  await page.screenshot({ path: testInfo.outputPath('select-viewport-dark.png'), animations: 'disabled' });
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('React Select floating label follows focus, open, committed value, clear and reset', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/components/select/react.html');
  await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
  const form = page.locator('#floating-select-form');
  const trigger = page.locator('#floating-trigger');
  const control = form.locator('[data-vf-select-control]');
  const label = form.locator('[data-vf-select-label]');
  const legend = form.locator('[data-vf-select-outline] > legend');
  const placeholder = form.locator('[data-vf-select-placeholder]');
  const popup = page.getByRole('listbox', { name: 'Region' });
  const raised = () =>
    label.evaluate((node) => {
      const frame = node.parentElement.getBoundingClientRect();
      return node.getBoundingClientRect().top < frame.top + 4;
    });
  await expect(trigger).toHaveAccessibleName(/Region/);
  await expect(placeholder).toHaveCSS('opacity', '0');
  await expect(legend).toHaveCSS('max-inline-size', '0px');
  await expect(legend.locator('span')).toHaveCSS('visibility', 'hidden');
  await expect(label).toHaveCSS('visibility', 'visible');
  await expect.poll(raised).toBe(false);
  await control.screenshot({ path: testInfo.outputPath('select-floating-empty.png'), animations: 'disabled' });
  await trigger.focus();
  await expect.poll(raised).toBe(true);
  await expect(placeholder).toHaveCSS('opacity', '1');
  await trigger.press('Enter');
  await expect(popup).toBeVisible();
  await expect.poll(raised).toBe(true);
  await popup.getByRole('option', { name: 'Indonesia' }).click();
  await expect(trigger).toHaveAccessibleName('Region Indonesia');
  await expect(legend.locator('span')).toHaveCSS('visibility', 'hidden');
  await expect(label).toHaveCSS('visibility', 'visible');
  await page.locator('#after').focus();
  await expect.poll(raised).toBe(true);
  expect(await form.evaluate((node) => new FormData(node).get('region'))).toBe('id');
  await control.screenshot({ path: testInfo.outputPath('select-floating-selected.png'), animations: 'disabled' });
  await form.getByRole('button', { name: 'Clear region' }).click();
  await expect(trigger).toBeFocused();
  await expect.poll(raised).toBe(true);
  await page.locator('#after').focus();
  await expect.poll(raised).toBe(false);
  await trigger.press('Enter');
  await popup.getByRole('option', { name: 'Singapore' }).click();
  await form.getByRole('button', { name: 'Reset region' }).click();
  await expect.poll(raised).toBe(false);
  expect(await form.evaluate((node) => new FormData(node).get('region'))).toBe('');
  await expectNoAxeViolations(page);
});
