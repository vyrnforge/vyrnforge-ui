import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../tooling/testing/accessibility.mjs';
import { loadNativeControlContract } from './native-control-contract.mjs';

// A real nontransparent ring, not a truthy CSSOM string (even "none" is truthy).
async function expectOutline(target, color = 'var(--vf-color-focus-ring)') {
  const expected = await target.evaluate((element, color) => {
    const probe = document.createElement('span');
    probe.style.color = color;
    probe.style.forcedColorAdjust = 'none';
    element.parentElement.append(probe);
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    return resolved;
  }, color);
  await expect(target).toHaveCSS('outline-style', 'solid');
  await expect.poll(() => target.evaluate((element) => parseFloat(getComputedStyle(element).outlineWidth))).toBeGreaterThanOrEqual(2);
  await expect(target).toHaveCSS('outline-color', expected);
  expect(expected).not.toBe('rgba(0, 0, 0, 0)');
}

// Inspect the actual paint or geometric-motion owner, including pseudo-elements.
// Atomic semantic paint stays immediate in both preferences; genuine geometry
// must have a positive transform transition before reduced-motion suppression.
async function expectReducedMotionPaint(page, targets) {
  const readDurations = ({ target, pseudo }) => target.evaluate((element, pseudo) => {
    const style = getComputedStyle(element, pseudo ?? null);
    return { properties: style.transitionProperty.split(',').map(value => value.trim()),
      durations: style.transitionDuration.split(',').map(value => parseFloat(value)) };
  }, pseudo ?? null);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  try {
    for (const entry of targets) {
      await expect(entry.target).toBeVisible();
      const motion = await readDurations(entry);
      if (entry.atomic) {
        expect(motion.durations.every(value => value === 0), entry.label + ': semantic paint must be immediate').toBe(true);
      } else {
        expect(motion.properties, entry.label + ': geometric motion only').toEqual(['transform']);
        expect(motion.durations.some(value => value > 0), entry.label + ': normal geometry must animate').toBe(true);
      }
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    for (const entry of targets) {
      await expect.poll(async () => (await readDurations(entry)).durations.every(value => value === 0), {
        message: entry.label + ': every painted transition must be suppressed',
      }).toBe(true);
    }
  } finally {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  }
}

export async function defineNativeControlBrowserTests(componentId) {
  const contract = await loadNativeControlContract(componentId);
  const port = process.env.VF_COMPONENT_PORT || 'web';

  test(`${componentId}/${port} preserves native semantics, focus, styling, and accessibility`, async ({ page }) => {
    await page.goto(`/components/${componentId}/${port}.html`);
    if (port === 'angular' && contract.hydrate) {
      await expect(page.locator('html')).toHaveAttribute('data-vf-angular-hydrated', 'true');
    }
    const control = page.locator('#control');
    await expect(control).toHaveJSProperty('tagName', contract.semantics.tag);
    if (contract.semantics.type) await expect(control).toHaveAttribute('type', contract.semantics.type);
    if (contract.semantics.role) await expect(control).toHaveAttribute('role', contract.semantics.role);
    // Establish keyboard modality without assuming identical platform Tab preferences.
    await page.keyboard.press('Tab');
    await control.focus();
    await expect(control).toBeFocused();
    await expect.poll(() => control.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
    if (contract.assertFocusPaint) await contract.assertFocusPaint({ page, control, expectOutline, expect });
    else await expectOutline(control);
    if (contract.assertBrowser) await contract.assertBrowser({ page, control, expect, expectReducedMotion: targets => expectReducedMotionPaint(page, targets) });
    await expectNoAxeViolations(page);
  });

  if (contract.reducedMotion) {
    test(`${componentId}/${port} keeps semantic paint immediate in both motion preferences`, async ({ page }) => {
      await page.goto(`/components/${componentId}/${port}.html`);
      if (port === 'angular' && contract.hydrate) {
        await expect(page.locator('html')).toHaveAttribute('data-vf-angular-hydrated', 'true');
      }
      await expectReducedMotionPaint(page, [{ target: page.locator('#control'), label: componentId + ' control', atomic: true }]);
    });
  }
}
