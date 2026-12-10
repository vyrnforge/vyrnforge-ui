import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
import { ranges } from './range-fixture.mjs';

const port = process.env.VF_COMPONENT_PORT || 'react';

test('RangeSlider renders named, bounded native ranges before activation', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(`/components/range-slider/${port}.html`);
    const { start, end } = ranges(page);
    await expect(start).toHaveAccessibleName('Minimum price');
    await expect(end).toHaveAccessibleName('Maximum price');
    await expect(start).toHaveAttribute('type', 'range');
    await expect(end).toHaveAttribute('type', 'range');
    await expect(start).toHaveValue('20');
    await expect(end).toHaveValue('80');
    await expect(start).toHaveAttribute('max', '80');
    await expect(end).toHaveAttribute('min', '20');
    await expect(start).toHaveAttribute('step', '5');
    if (port !== 'web') {
      const fractional = ranges(page, 'fractional');
      await expect(fractional.start).toHaveValue('0.3');
      await expect(fractional.end).toHaveValue('0.9');
    }
  } finally {
    await context.close();
  }
});

test('native keyboard changes preserve ordered values, dynamic bounds and form submission', async ({ page }) => {
  test.skip(port === 'web', 'Web supplies native markup, not coordinated runtime.');
  await page.goto(`/components/range-slider/${port}.html`);
  const { root, start, end } = ranges(page);
  await start.focus();
  await start.press('ArrowRight');
  await expect(start).toHaveValue('25');
  await expect(end).toHaveAttribute('min', '25');
  await expect(root).toHaveAttribute('data-requested', '[25,80]');
  await start.press('End');
  await expect(start).toHaveValue('80');
  await expect(end).toHaveAttribute('min', '80');
  await expect(start).toBeFocused();
  await end.focus();
  await end.press('Home');
  await expect(end).toHaveValue('80');
  await expect(start).toHaveValue('80');
  await expect(root).toHaveAttribute('data-requested', '[80,80]');
  await start.focus();
  await start.press('ArrowLeft');
  await expect(start).toHaveValue('75');
  await expect(end).toHaveAttribute('min', '75');
  expect(await page.locator('#range-form').evaluate((form) => Object.fromEntries(new FormData(form)))).toEqual({
    lower: '75',
    upper: '80',
  });
  await expectNoAxeViolations(page);
});

test('controlled RangeSlider reports native requests without committing rejected values', async ({ page }) => {
  test.skip(port === 'web', 'Managed runtime only.');
  await page.goto(`/components/range-slider/${port}.html`);
  const { root, start, end } = ranges(page, 'controlled');
  await start.focus();
  await start.press('ArrowRight');
  await expect(root).toHaveAttribute('data-requested', '[35,70]');
  await expect(start).toHaveValue('30');
  await expect(end).toHaveAttribute('min', '30');
  await end.focus();
  await end.press('ArrowLeft');
  await expect(root).toHaveAttribute('data-requested', '[30,65]');
  await expect(end).toHaveValue('70');
  await expect(start).toHaveAttribute('max', '70');
});

test('disabled ranges are excluded from native submission and fractional values share one step grid', async ({
  page,
}) => {
  test.skip(port === 'web', 'Managed runtime only.');
  await page.goto(`/components/range-slider/${port}.html`);
  const disabled = ranges(page, 'disabled');
  await expect(disabled.start).toBeDisabled();
  await expect(disabled.end).toBeDisabled();
  expect(await page.locator('#disabled-form').evaluate((form) => Array.from(new FormData(form).entries()))).toEqual([]);
  const fractional = ranges(page, 'fractional');
  await expect(fractional.start).toHaveValue('0.3');
  await expect(fractional.end).toHaveValue('0.9');
  await fractional.start.press('ArrowRight');
  await expect(fractional.start).toHaveValue('0.5');
  await expect(fractional.end).toHaveAttribute('min', '0.5');
  await expect(fractional.root).toHaveAttribute('data-requested', '[0.5,0.9]');
});

test('native form reset restores the initial pair and its coordinated bounds without value intent', async ({
  page,
}) => {
  test.skip(port === 'web', 'Web supplies uncoordinated native markup.');
  await page.goto(`/components/range-slider/${port}.html`);
  const { root, start, end } = ranges(page);
  await end.press('End');
  await expect(end).toHaveValue('100');
  await expect(start).toHaveAttribute('max', '100');
  await start.press('End');
  await expect(start).toHaveValue('100');
  await expect(end).toHaveValue('100');
  await expect(root).toHaveAttribute('data-requested', '[100,100]');
  const form = page.locator('#range-form');
  await form.evaluate(async (element) => {
    element.addEventListener('reset', (event) => event.preventDefault(), { once: true });
    element.reset();
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  });
  await expect(start).toHaveValue('100');
  await expect(end).toHaveValue('100');
  await form.evaluate((element) => {
    const button = document.createElement('button');
    button.type = 'reset';
    button.textContent = 'Reset ranges';
    element.append(button);
  });
  await page.getByRole('button', { name: 'Reset ranges' }).click();
  await expect(start).toHaveValue('20');
  await expect(end).toHaveValue('80');
  await expect(start).toHaveAttribute('max', '80');
  await expect(end).toHaveAttribute('min', '20');
  expect(await form.evaluate((element) => Object.fromEntries(new FormData(element)))).toEqual({
    lower: '20',
    upper: '80',
  });
  await expect(root).toHaveAttribute('data-requested', '[100,100]');
  await start.press('ArrowRight');
  await expect(root).toHaveAttribute('data-requested', '[25,80]');
  await expect(end).toHaveAttribute('min', '25');
});

test('form reset preserves the latest controlled pair and does not affect another form', async ({ page }) => {
  test.skip(port === 'web', 'Managed runtime only.');
  await page.goto(`/components/range-slider/${port}.html`);
  const uncontrolled = ranges(page);
  await uncontrolled.start.press('ArrowRight');
  await expect(uncontrolled.start).toHaveValue('25');
  const { root, start, end } = ranges(page, 'controlled');
  await page.locator('#update-controlled').click();
  await expect(start).toHaveValue('40');
  await expect(end).toHaveValue('65');
  await start.press('ArrowRight');
  await expect(root).toHaveAttribute('data-requested', '[45,65]');
  await page.locator('#controlled-form').evaluate(async (form) => {
    form.reset();
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  });
  await expect(start).toHaveValue('40');
  await expect(end).toHaveValue('65');
  await expect(start).toHaveAttribute('max', '65');
  await expect(end).toHaveAttribute('min', '40');
  await expect(uncontrolled.start).toHaveValue('25');
  await expect(root).toHaveAttribute('data-requested', '[45,65]');
  expect(await page.locator('#controlled-form').evaluate((form) => Object.fromEntries(new FormData(form)))).toEqual({
    lower: '40',
    upper: '65',
  });
});

test('RangeSlider native endpoints follow density and fit enlarged narrow containers', async ({ page }, testInfo) => {
  await page.goto(`/components/range-slider/${port}.html`);
  const { root, start, end } = ranges(page);
  const html = page.locator('html');
  for (const density of ['comfortable', 'compact']) {
    await html.evaluate((element, value) => element.setAttribute('data-vf-density', value), density);
    for (const endpoint of [start, end]) {
      await expect(endpoint).toHaveCSS('height', density === 'compact' ? '32px' : '40px');
      expect((await endpoint.boundingBox()).height).toBeGreaterThanOrEqual(24);
    }
  }
  await html.evaluate((element) => {
    element.setAttribute('data-vf-theme', 'dark');
    element.dir = 'rtl';
  });
  await page.screenshot({ path: testInfo.outputPath('range-slider-compact-dark-rtl-' + port + '.png') });
  await page.setViewportSize({ width: 320, height: 480 });
  await html.evaluate((element) => {
    element.style.fontSize = '200%';
  });
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  const bounds = await root.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
  for (const endpoint of [start, end]) {
    await expect(endpoint).toHaveCSS('height', '64px');
    const box = await endpoint.boundingBox();
    expect(box).not.toBeNull();
    expect(box.x).toBeGreaterThanOrEqual(bounds.x - 0.5);
    expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width + 0.5);
  }
  await page.keyboard.press('Tab');
  await start.focus();
  await expect(start).toBeFocused();
  await expect(start).toHaveAccessibleName('Minimum price');
  await expect(end).toHaveAccessibleName('Maximum price');
  await root.screenshot({ path: testInfo.outputPath('range-slider-narrow-200pct-forced-colors-' + port + '.png') });
});

test('consumer mutation of requested pairs cannot alter RangeSlider bounds or native form values', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Managed framework value ownership contract.');
  await page.goto(`/components/range-slider/${port}.html`);
  await page.locator('body').evaluate((node) => {
    node.dataset.mutateSelectionRequests = 'true';
  });
  const { root, start, end } = ranges(page);
  await start.press('ArrowRight');
  await expect(root).toHaveAttribute('data-requested', '[25,80]');
  await expect(start).toHaveValue('25');
  await expect(end).toHaveValue('80');
  await expect(end).toHaveAttribute('min', '25');
  await end.press('ArrowLeft');
  await expect(root).toHaveAttribute('data-requested', '[25,75]');
  await expect(start).toHaveValue('25');
  await expect(end).toHaveValue('75');
  await expect(start).toHaveAttribute('max', '75');
  expect(await page.locator('#range-form').evaluate((form) => Object.fromEntries(new FormData(form)))).toEqual({
    lower: '25',
    upper: '75',
  });
});
