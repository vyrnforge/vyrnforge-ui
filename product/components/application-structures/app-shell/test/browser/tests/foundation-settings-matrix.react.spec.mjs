import { test, expect } from '@playwright/test';

const port = process.env.VF_COMPONENT_PORT || 'react';

async function fixtureDimensions(page) {
  return page.evaluate(() => ({
    viewportWidth: window.innerWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
}

function parseRgb(value) {
  const match = value.match(/rgba?\((\d+(?:\.\d+)?)[, ]+(\d+(?:\.\d+)?)[, ]+(\d+(?:\.\d+)?)/);
  if (!match) throw new Error(`Unsupported RGB value: ${value}`);
  return match.slice(1, 4).map(Number);
}

function relativeLuminance(value) {
  const channels = parseRgb(value).map((channel) => {
    const normalized = channel / 255;
    return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(first, second) {
  const lighter = Math.max(relativeLuminance(first), relativeLuminance(second));
  const darker = Math.min(relativeLuminance(first), relativeLuminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

async function requiredBoundaryPairs(page) {
  const updates = page.getByRole('switch', { name: 'Product updates' });
  if (await updates.isChecked()) await updates.uncheck();

  return page.evaluate(() => {
    const form = document.querySelector('form[aria-label="Foundation settings"]');
    const appearance = document.querySelector('#foundation-appearance');
    const secondary = Array.from(document.querySelectorAll('[data-vf-button]')).find((element) => element.textContent?.trim() === 'Cancel');
    const small = Array.from(document.querySelectorAll('[data-vf-button]')).find((element) => element.textContent?.trim() === 'Small action');
    const switchControl = document.querySelector('[data-vf-switch]');
    if (!(form instanceof HTMLElement) || !(appearance instanceof HTMLElement) || !(secondary instanceof HTMLElement) || !(small instanceof HTMLElement) || !(switchControl instanceof HTMLElement)) {
      throw new Error('Foundation settings fixture is incomplete.');
    }

    const formStyle = getComputedStyle(form);
    const switchStyle = getComputedStyle(switchControl.nextElementSibling);
    return {
      surface: [formStyle.borderTopColor, formStyle.backgroundColor],
      smallAction: [getComputedStyle(small).borderTopColor, formStyle.backgroundColor],
      nativeSelect: [getComputedStyle(appearance).borderTopColor, formStyle.backgroundColor],
      secondaryButton: [getComputedStyle(secondary).borderTopColor, getComputedStyle(secondary).backgroundColor],
      switchBoundary: [switchStyle.borderTopColor, formStyle.backgroundColor],
    };
  });
}

test.describe('STD-02 public-entrypoint settings foundation matrix', () => {
  test.skip(port !== 'react', 'Representative STD-02 evidence is intentionally bounded to the React public-entrypoint consumer.');

  test('preserves inherited density, theme and token-bound presentation', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 900, height: 800 });
    await page.goto('/components/app-shell/foundation-density-react.html');

    const form = page.getByRole('form', { name: 'Foundation settings' });
    const appearance = page.getByLabel('Appearance');
    const density = page.getByLabel('Density');
    const heading = page.getByRole('heading', { name: 'Interface settings' });
    const stack = form.locator('#foundation-settings-stack');
    const appearanceField = form.locator('#foundation-appearance-field');
    const cancel = page.getByRole('button', { name: 'Cancel' });
    const small = page.getByRole('button', { name: 'Small action' });
    const save = page.getByRole('button', { name: 'Save settings' });
    const large = page.getByRole('button', { name: 'Large action' });
    const nested = page.getByRole('button', { name: 'Nested comfortable action' });
    const updates = page.getByRole('switch', { name: 'Product updates' });

    // The demo owns its surface, not the reusable component.
    await expect(form).toHaveClass('vf-foundation-settings-demo');
    await expect(form).not.toHaveAttribute('style');
    await expect(form).toHaveCSS('box-sizing', 'border-box');
    await expect(form).toHaveCSS('padding-inline-start', '16px');
    await expect(form).toHaveCSS('border-top-width', '1px');
    await expect(form).toHaveAttribute('data-vf-density', 'comfortable');
    await expect(heading).toHaveCSS('font-weight', '600');
    // Native labels inherit the application composition's shared font roles.
    const labels = form.locator('label[for]');
    await expect(labels).toHaveCount(2);
    const family = await form.evaluate((node) => getComputedStyle(node).fontFamily);
    expect(family).toContain('system-ui');
    for (const label of await labels.all()) {
      await expect(label).toHaveCSS('font-family', family);
      await expect(label).toHaveCSS('font-size', '16px');
      await expect(label).toHaveCSS('line-height', '24px');
    }
    await expect(appearance).toHaveCSS('border-radius', '6px');
    await expect(save).toHaveCSS('border-radius', '6px');
    expect(await form.evaluate((element) => getComputedStyle(element).getPropertyValue('--vf-control-motion-duration').trim())).toBe('120ms');

    for (const theme of ['light', 'dark']) {
      await appearance.selectOption(theme);
      // The previous theme iteration ends in compact density. Assert the
      // comfortable spacing contract only after explicitly restoring it.
      await density.selectOption('comfortable');
      await expect(form).toHaveAttribute('data-vf-density', 'comfortable');
      await expect(heading).toHaveCSS('font-size', '24px');
      await expect(stack).toHaveCSS('gap', '16px');
      await expect(appearanceField).toHaveCSS('gap', '4px');
      await expect(save).toHaveCSS('background-color', theme === 'light' ? 'rgb(36, 94, 219)' : 'rgb(141, 180, 255)');
      await expect(cancel).toHaveCSS('background-color', theme === 'light' ? 'rgb(255, 255, 255)' : 'rgb(24, 24, 27)');
      for (const densityValue of ['comfortable', 'compact']) {
        await density.selectOption(densityValue);
        await expect(form).toHaveAttribute('data-vf-theme', theme);
        await expect(form).toHaveAttribute('data-vf-density', densityValue);
        const controlHeight = densityValue === 'comfortable' ? '40px' : '32px';
        await expect(save).toHaveCSS('min-height', controlHeight);
        await expect(appearance).toHaveCSS('min-height', controlHeight);
        await expect(density).toHaveCSS('min-height', controlHeight);
        await expect(small).toHaveCSS('min-height', '32px');
        await expect(large).toHaveCSS('min-height', '48px');
        await expect(nested).toHaveCSS('min-height', '40px');
        await expect(updates.locator('xpath=following-sibling::*[@data-vf-switch-track]')).toHaveCSS('height', '24px');
        await expect(updates).toHaveCSS('height', densityValue === 'comfortable' ? '40px' : '32px');

        if (testInfo.project.name === 'chromium') {
          await form.screenshot({ path: testInfo.outputPath(`settings-${theme}-${densityValue}-wide.png`), animations: 'disabled' });
        }
      }
    }
  });

  test('commits mixed-control theme paint atomically with normal motion enabled', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
    await page.goto('/components/app-shell/foundation-density-react.html');
    const form = page.getByRole('form', { name: 'Foundation settings' });
    const cancel = page.getByRole('button', { name: 'Cancel' });
    await cancel.focus();
    await expect(cancel).toBeFocused();
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: no-preference)').matches)).toBe(true);

    const samples = await form.evaluate(async (scope) => {
      const nodes = [
        scope.querySelector('#foundation-appearance'),
        ...[...scope.querySelectorAll('[data-vf-button]')].filter(node =>
          ['Save settings', 'Cancel', 'Small action', 'Large action'].includes(node.textContent.trim())),
      ];
      if (nodes.length !== 5 || nodes.some(node => !node)) throw new Error('Incomplete mixed-control fixture.');
      const read = () => nodes.map(node => {
        const style = getComputedStyle(node);
        return { color: style.color, background: style.backgroundColor, border: style.borderTopColor };
      });
      const settle = () => new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });
      scope.dataset.vfTheme = 'light';
      await settle();
      const output = [];
      for (const theme of ['dark', 'light']) {
        const before = read();
        scope.dataset.vfTheme = theme;
        read();
        const transitions = nodes.flatMap(node => node.getAnimations().filter(animation => 'transitionProperty' in animation));
        for (const transition of transitions) transition.pause();
        const frames = [];
        for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
          for (const transition of transitions) {
            transition.currentTime = Number(transition.effect.getTiming().duration) * fraction;
          }
          frames.push(read());
        }
        for (const transition of transitions) transition.finish();
        output.push({ theme, before, after: read(), frames });
      }
      return output;
    });
    for (const { theme, before, after, frames } of samples) {
      expect(before).not.toEqual(after);
      for (const frame of frames) {
        expect(frame, theme).toEqual(after);
        for (const pair of frame) {
          expect(contrastRatio(pair.color, pair.background), theme + ': ' + JSON.stringify(pair)).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
    await expect(cancel).toBeFocused();
    await expect(form).toHaveAttribute('data-vf-theme', 'light');
  });

  test('keeps every rendered required boundary pair at or above 3:1 in both themes', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/components/app-shell/foundation-density-react.html');
    const appearance = page.getByLabel('Appearance');

    for (const theme of ['light', 'dark']) {
      await appearance.selectOption(theme);
      const form = page.getByRole('form', { name: 'Foundation settings' });
      await expect(form).toHaveAttribute('data-vf-theme', theme);
      expect(await form.evaluate((element) => getComputedStyle(element).getPropertyValue('--vf-color-border-required').trim())).toBe(theme === 'light' ? '#71717a' : '#a1a1aa');
      const pairs = await requiredBoundaryPairs(page);
      for (const [name, [boundary, adjacent]] of Object.entries(pairs)) {
        expect(contrastRatio(boundary, adjacent), `${theme} ${name}: ${boundary} against ${adjacent}`).toBeGreaterThanOrEqual(3);
      }
    }
    const form = page.getByRole('form', { name: 'Foundation settings' });
    expect(await form.evaluate((element) => getComputedStyle(element).getPropertyValue('--vf-color-border').trim())).toBe('#3f3f46');
    await form.evaluate((element) => element.style.setProperty('--vf-color-border-required', '#3f3f46'));
    await expect(page.getByRole('button', { name: 'Small action' })).toHaveCSS('border-color', 'rgb(63, 63, 70)');
    await expect(appearance).toHaveCSS('border-color', 'rgb(63, 63, 70)');
  });

  test('keeps the same settings task accessible at 320 CSS pixels in light and dark', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/components/app-shell/foundation-density-react.html');

    const form = page.getByRole('form', { name: 'Foundation settings' });
    const appearance = page.getByLabel('Appearance');
    const density = page.getByLabel('Density');
    const updates = page.getByRole('switch', { name: 'Product updates' });
    const save = page.getByRole('button', { name: 'Save settings' });
    const cancel = page.getByRole('button', { name: 'Cancel' });

    for (const theme of ['light', 'dark']) {
      await appearance.selectOption(theme);
      for (const densityValue of ['comfortable', 'compact']) {
        await density.selectOption(densityValue);
        const dimensions = await fixtureDimensions(page);
        expect(dimensions.viewportWidth).toBe(320);
        expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
        await expect(appearance).toBeVisible();
        await expect(density).toBeVisible();
        await expect(updates).toBeVisible();
        await expect(save).toBeVisible();
        await expect(cancel).toBeVisible();
        if (testInfo.project.name === 'chromium') {
          await form.screenshot({ path: testInfo.outputPath(`settings-${theme}-${densityValue}-320.png`), animations: 'disabled' });
        }
      }
    }
  });

  test('preserves keyboard focus order and visible focus treatment', async ({ page }) => {
    await page.goto('/components/app-shell/foundation-density-react.html');

    const appearance = page.getByLabel('Appearance');
    const density = page.getByLabel('Density');
    const updates = page.getByRole('switch', { name: 'Product updates' });
    const save = page.getByRole('button', { name: 'Save settings' });
    const cancel = page.getByRole('button', { name: 'Cancel' });

    await page.keyboard.press('Tab');
    await expect(appearance).toBeFocused();
    await expect(appearance).toHaveCSS('outline-width', '2px');
    await page.keyboard.press('Tab');
    await expect(density).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(updates).toBeFocused();
    const track = updates.locator('xpath=following-sibling::*[@data-vf-switch-track]');
    await expect(track).toHaveCSS('outline-width', '2px');
    await expect(track).toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('Tab');
    await expect(save).toBeFocused();
    await expect(save).toHaveCSS('outline-width', '2px');
    await page.keyboard.press('Tab');
    await expect(cancel).toBeFocused();
    await page.keyboard.press('Tab');
    const small = page.getByRole('button', { name: 'Small action' });
    await expect(small).toBeFocused();
    await expect(small).toHaveCSS('outline-width', '2px');
    await appearance.selectOption('dark');
    await density.selectOption('compact');
    await page.keyboard.press('Tab');
    await updates.focus();
    await expect(updates).toBeFocused();
    await expect(track).toHaveCSS('outline-width', '2px');
    await expect(track).toHaveCSS('outline-style', 'solid');
    await expect(track).toHaveCSS('height', '24px');
    await expect(updates).toHaveCSS('height', '32px');
  });

  test('keeps required boundaries and focus perceivable in forced colors', async ({ page }, testInfo) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('/components/app-shell/foundation-density-react.html');
    expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);

    const form = page.getByRole('form', { name: 'Foundation settings' });
    const appearance = page.getByLabel('Appearance');
    const updates = page.getByRole('switch', { name: 'Product updates' });
    const cancel = page.getByRole('button', { name: 'Cancel' });

    await expect(form).not.toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
    await expect(appearance).not.toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
    await expect(updates.locator('xpath=following-sibling::*[@data-vf-switch-track]')).not.toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
    await expect(cancel).not.toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
    const small = page.getByRole('button', { name: 'Small action' });
    await expect(small).not.toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
    await page.keyboard.press('Tab');
    await cancel.focus();
    await expect(cancel).toBeFocused();
    await expect(cancel).toHaveCSS('outline-style', 'solid');
    await expect(cancel).toHaveCSS('outline-width', '2px');
    await form.evaluate((element) => element.style.setProperty('--vf-color-border-required', '#3f3f46'));
    await expect(small).not.toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
    await expect(appearance).not.toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
    await expect(updates.locator('xpath=following-sibling::*[@data-vf-switch-track]')).not.toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');

    if (testInfo.project.name === 'chromium') {
      await form.screenshot({ path: testInfo.outputPath('settings-forced-colors.png'), animations: 'disabled' });
    }
  });

  test('honors reduced motion without changing settings functionality', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/components/app-shell/foundation-density-react.html');
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);

    const form = page.getByRole('form', { name: 'Foundation settings' });
    const appearance = page.getByLabel('Appearance');
    const density = page.getByLabel('Density');
    const updates = page.getByRole('switch', { name: 'Product updates' });
    const save = page.getByRole('button', { name: 'Save settings' });

    async function expectNoMotion() {
      expect(await form.evaluate((element) => getComputedStyle(element).getPropertyValue('--vf-control-motion-duration').trim())).toBe('0ms');
      await expect(appearance).toHaveCSS('transition-duration', '0s');
      await expect(updates.locator('xpath=following-sibling::*[@data-vf-switch-track]')).toHaveCSS('transition-duration', '0s');
      await expect(save).toHaveCSS('transition-duration', '0s');
    }
    await expectNoMotion();

    await appearance.selectOption('dark');
    await density.selectOption('compact');
    await updates.uncheck();
    await expect(form).toHaveAttribute('data-vf-theme', 'dark');
    await expect(form).toHaveAttribute('data-vf-density', 'compact');
    await expect(updates).not.toBeChecked();
    await expectNoMotion();
  });
});
