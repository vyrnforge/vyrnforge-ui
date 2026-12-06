import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT === 'react' ? 'react' : 'web';
test('alert preserves visible meaning and shared semantic paint', async ({ page }) => {
  // This scan owns settled theme contrast, not intermediate motion frames.
  // Live theme-transition contrast is tracked independently as product evidence.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/components/alert/' + port + '.html');
  await expect(page.locator('#static [data-vf-alert-message]')).not.toHaveAttribute('role');
  await expect(page.getByRole('status')).toHaveText('Saved');
  await page.getByRole('button', { name: 'Details' }).focus();
  await expect(page.getByRole('button', { name: 'Details' })).toBeFocused();
  const items = [
    ['#static', 'danger'],
    ['#dynamic', 'success'],
  ];
  for (const theme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: theme });
    await page.locator('html').evaluate((el, theme) => {
      el.dataset.vfTheme = theme;
      el.dir = 'rtl';
    }, theme);
    for (const [selector, tone] of items) {
      const el = page.locator(selector);
      await expect(el).toBeVisible();
      const expected = await el.evaluate((node, tone) => {
        const probe = document.createElement('span');
        probe.style.color = 'var(--vf-color-' + tone + '-foreground)';
        node.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      }, tone);
      await expect(el).toHaveCSS('color', expected);
    }
    await expectNoAxeViolations(page);
  }
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' });
  await expect(page.locator(items[0][0])).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
});

test('live root and nested theme changes commit paired action paint without intermediate colors', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
  await page.goto('/components/alert/' + port + '.html');
  const action = page.getByRole('button', { name: 'Details' });
  await action.focus();
  await expect(action).toBeFocused();
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: no-preference)').matches)).toBe(true);

  const samples = await action.evaluate(async (button) => {
    const root = document.documentElement;
    const scope = document.querySelector('#dynamic');
    const read = () => {
      const style = getComputedStyle(button);
      return [style.color, style.backgroundColor, style.borderTopColor];
    };
    async function settle() {
      await new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });
    }
    const results = [];
    for (const target of [root, scope]) {
      target.dataset.vfTheme = 'light';
      await settle();
      for (const theme of ['dark', 'light']) {
        const before = read();
        target.dataset.vfTheme = theme;
        // Flush the real style change, then seek any resulting transitions.
        // No reduced-motion override, arbitrary sleep, or retry.
        read();
        const transitions = button.getAnimations().filter((animation) => 'transitionProperty' in animation);
        for (const transition of transitions) transition.pause();
        const frames = [];
        for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
          for (const transition of transitions) {
            transition.currentTime = Number(transition.effect.getTiming().duration) * fraction;
          }
          frames.push(read());
        }
        for (const transition of transitions) transition.finish();
        const after = read();
        results.push({ target: target === root ? 'root' : 'nested', theme, before, after, frames });
      }
    }
    return results;
  });
  for (const sample of samples) {
    const expected =
      sample.theme === 'dark' ? ['rgb(250, 250, 250)', 'rgb(24, 24, 27)'] : ['rgb(24, 24, 27)', 'rgb(255, 255, 255)'];
    expect(sample.after.slice(0, 2), JSON.stringify(sample)).toEqual(expected);
    expect(sample.before.slice(0, 2)).not.toEqual(expected);
    for (const frame of sample.frames) expect(frame, JSON.stringify(sample)).toEqual(sample.after);
  }
  await expect(action).toBeFocused();
});
