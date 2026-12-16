import { defineNativeControlBrowserTests } from '../../../../../../_test-support/native-controls/native-control-browser-tests.mjs';
await defineNativeControlBrowserTests('switch');

import { test, expect } from '@playwright/test';

test('Switch press feedback keeps the target and respects reduced motion', async ({ page }, testInfo) => {
  test.skip((process.env.VF_COMPONENT_PORT || 'web') !== 'web', 'Shared CSS paint witness.');
  await page.goto('/components/switch/web.html');
  await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'none' });
  await page.evaluate(() => {
    const label = document.createElement('label');
    label.innerHTML = '<span data-vf-switch-presentation><input type="checkbox" role="switch" data-vf-switch aria-label="Press feedback"><span data-vf-switch-track aria-hidden="true"><span data-vf-switch-thumb></span></span></span>';
    document.querySelector('main').append(label);
  });
  const control = page.getByRole('switch', { name: 'Press feedback' });
  const thumb = control.locator('..').locator('[data-vf-switch-thumb]');
  const target = await control.boundingBox();
  await control.hover();
  await page.mouse.down();
  await expect(thumb).toHaveCSS('scale', '0.9');
  expect(await control.boundingBox()).toEqual(target);
  await page.mouse.up();
  await expect(control).toBeChecked();
  await expect(thumb).toHaveCSS('scale', 'none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.mouse.down();
  await expect(thumb).toHaveCSS('scale', 'none');
  await page.mouse.up();
  await expect(control).not.toBeChecked();
  await control.locator('..').screenshot({ path: testInfo.outputPath('switch-precision-rest.png') });
});

// Diagnostic replay: retain the exact existing assertions.
