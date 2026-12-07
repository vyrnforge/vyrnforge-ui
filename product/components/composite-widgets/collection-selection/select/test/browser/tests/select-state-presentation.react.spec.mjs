import { test, expect } from '@playwright/test';

const variants = ['outlined', 'filled', 'underlined'];

async function load(page, theme = 'light', forcedColors = 'none') {
  test.skip(process.env.VF_COMPONENT_PORT !== 'react', 'Ordinary React Select editor fixture.');
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.emulateMedia({ forcedColors, reducedMotion: 'reduce' });
  await page.goto('/components/select/react.html');
  await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
  await page.locator('html').evaluate((node, value) => node.setAttribute('data-vf-theme', value), theme);
  await page.locator('#state-matrix').evaluate((node) => {
    node.hidden = false;
  });
}

function field(page, variant, state) {
  const trigger = page.locator('#state-' + variant + '-' + state + '-trigger');
  return { trigger, control: trigger.locator('..') };
}

for (const [theme, disabledBackground, readonlyBackground, dangerBorder] of [
  ['light', 'rgb(244, 244, 245)', 'rgb(250, 250, 250)', 'rgb(220, 38, 38)'],
  ['dark', 'rgb(39, 39, 42)', 'rgb(9, 9, 11)', 'rgb(248, 113, 113)'],
]) {
  test(`Select combined disabled and readonly paint retains disabled precedence in ${theme}`, async ({ page }, testInfo) => {
    await load(page, theme);
    for (const variant of variants) {
      const disabled = field(page, variant, 'disabled-invalid');
      const readonly = field(page, variant, 'readonly');
      await expect(disabled.trigger).toBeDisabled();
      await expect(disabled.control).toHaveCSS('background-color', disabledBackground);
      await disabled.control.hover();
      await expect(disabled.control).toHaveCSS('background-color', disabledBackground);
      await expect(readonly.control).toHaveCSS('background-color', readonlyBackground);
      await readonly.control.hover();
      await expect(readonly.control).toHaveCSS('background-color', readonlyBackground);
      expect(await readonly.trigger.evaluate((node) => node.disabled)).toBe(false);
      await readonly.trigger.focus();
      await expect(readonly.trigger).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(readonly.trigger).toHaveAttribute('aria-expanded', 'false');
      const values = await page.locator('#state-matrix').evaluate((form) => Object.fromEntries(new FormData(form)));
      expect(values[variant + '-readonly']).toBe('one');
      expect(values[variant + '-disabled-invalid']).toBeUndefined();
    }
    await page.locator('#state-matrix').screenshot({ path: testInfo.outputPath(`select-state-matrix-${theme}.png`) });
  });

  test(`Select valid ARIA serialization and invalid focus remain distinct in ${theme}`, async ({ page }) => {
    await load(page, theme);
    for (const variant of variants) {
      const valid = field(page, variant, 'valid');
      const invalid = field(page, variant, 'invalid');
      await expect(valid.trigger).toHaveAttribute('aria-invalid', 'false');
      await expect(valid.control).not.toHaveAttribute('data-vf-select-invalid', '');
      await expect(valid.control).not.toHaveCSS('border-block-end-color', dangerBorder);
      await expect(invalid.trigger).toHaveAttribute('aria-invalid', 'true');
      await expect(invalid.trigger).toHaveAccessibleDescription('Review this choice');
      await expect(invalid.control).toHaveCSS('border-block-end-color', dangerBorder);
      await valid.trigger.focus();
      await page.keyboard.press('Tab');
      await invalid.trigger.focus();
      await expect(invalid.trigger).toBeFocused();
      await expect(invalid.trigger).toHaveCSS('outline-style', 'solid');
      await expect(invalid.control).toHaveCSS('border-block-end-color', dangerBorder);
    }
  });

  test(`Select enabled editor variants retain hover feedback in ${theme}`, async ({ page }) => {
    await load(page, theme);
    for (const variant of variants) {
      const { control } = field(page, variant, 'valid');
      await page.mouse.move(0, 0);
      const idle = await control.evaluate((node) => getComputedStyle(node).backgroundColor);
      await control.hover();
      await expect(control).not.toHaveCSS('background-color', idle);
      await page.mouse.move(0, 0);
      await expect(control).toHaveCSS('background-color', idle);
    }
  });
}

test('Select disabled invalid border keeps the forced-colors disabled role', async ({ page }, testInfo) => {
  await load(page, 'light', 'active');
  const colors = await page.locator('#state-matrix').evaluate((form) => {
    const probe = document.createElement('span');
    probe.style.forcedColorAdjust = 'none';
    form.append(probe);
    probe.style.color = 'GrayText';
    const disabled = getComputedStyle(probe).color;
    probe.style.color = 'Highlight';
    const invalid = getComputedStyle(probe).color;
    probe.remove();
    return { disabled, invalid };
  });
  for (const variant of variants) {
    const disabled = field(page, variant, 'disabled-invalid');
    const invalid = field(page, variant, 'invalid');
    await expect(disabled.trigger).toBeDisabled();
    await expect(disabled.control).toHaveCSS('border-block-end-color', colors.disabled);
    await expect(invalid.control).toHaveCSS('border-block-end-color', colors.invalid);
  }
  await page.locator('#state-matrix').screenshot({ path: testInfo.outputPath('select-state-matrix-forced.png') });
});
