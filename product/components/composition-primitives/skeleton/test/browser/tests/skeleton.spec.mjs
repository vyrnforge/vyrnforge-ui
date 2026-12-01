import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';

test('Skeleton preserves decorative geometry, wave paint and static media fallbacks', async ({ page }) => {
  test.skip((process.env.VF_COMPONENT_PORT || 'web') !== 'web', 'Native Web CSS fixture');
  await page.goto('/components/skeleton/web.html');
  const line = page.locator('#line');
  const block = page.locator('#block');
  const circle = page.locator('#circle');
  expect(await line.evaluate(el => el.getBoundingClientRect().height)).toBeLessThan(
    await block.evaluate(el => el.getBoundingClientRect().height),
  );
  expect(await circle.evaluate(el => getComputedStyle(el).inlineSize === getComputedStyle(el).blockSize)).toBe(true);
  for (const shape of [line, block, circle]) {
    await expect(shape).toHaveAttribute('aria-hidden', 'true');
    await expect(shape).toHaveJSProperty('tabIndex', -1);
  }
  await expect.poll(() => line.evaluate(el => el.getAnimations().length)).toBeGreaterThan(0);
  for (const theme of ['light', 'dark']) {
    await page.evaluate(value => document.documentElement.setAttribute('data-vf-theme', value), theme);
    const paint = await line.evaluate(el => {
      const style = getComputedStyle(el);
      const animation = el.getAnimations()[0];
      animation.pause();
      const duration = animation.effect.getTiming().duration;
      animation.currentTime = 0;
      const start = getComputedStyle(el).backgroundPosition;
      animation.currentTime = duration / 2;
      const middle = getComputedStyle(el).backgroundPosition;
      animation.currentTime = duration * 0.75;
      const late = getComputedStyle(el).backgroundPosition;
      return {
        base: style.backgroundColor,
        gradient: style.backgroundImage,
        repeat: style.backgroundRepeat,
        start,
        middle,
        late,
      };
    });
    expect(paint.repeat).toBe('no-repeat');
    expect(new Set([paint.start, paint.middle, paint.late]).size).toBe(3);
    expect(paint.gradient).toContain(paint.base);
    const colors = paint.gradient.match(/(?:rgba?|color)\([^)]*\)/g) ?? [];
    expect(new Set(colors).size).toBe(2);
  }
  // Exercise reduced motion and forced colors independently: one must not mask the other.
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'none' });
  await expect.poll(() => line.evaluate(el => el.getAnimations().length)).toBe(0);
  await expect(line).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'active' });
  await expect.poll(() => line.evaluate(el => el.getAnimations().length)).toBe(0);
  await expect(line).toBeVisible();
  await expectNoAxeViolations(page);
});
