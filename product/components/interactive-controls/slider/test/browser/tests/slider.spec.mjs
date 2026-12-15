import { defineNativeControlBrowserTests } from '../../../../../../_test-support/native-controls/native-control-browser-tests.mjs';
await defineNativeControlBrowserTests('slider');

import { test, expect } from '@playwright/test';
const port = process.env.VF_COMPONENT_PORT || 'web';
test('Slider preserves geometry and environment states', async ({ page }, testInfo) => {
  await page.goto('/components/slider/' + port + '.html');
  const control = page.locator('#control');
  await expect(control).toHaveAttribute('data-vf-slider-enhanced', '');
  const parent = control.locator('..');
  await expect(parent.locator('[data-vf-slider-value]')).toBeVisible();
  // The fixture renders the real port with size omitted; enhancement must
  // not turn omission into explicit medium on either geometry owner.
  await expect(control).not.toHaveAttribute('data-vf-size');
  await expect(parent).not.toHaveAttribute('data-vf-size');
  const html = page.locator('html');
  for (const density of ['comfortable', 'compact']) {
    await html.evaluate((element, value) => { element.dataset.vfDensity = value; }, density);
    const autoHeight = density === 'compact' ? 32 : 40;
    await expect(control).toHaveCSS('height', autoHeight + 'px');
    // The shared connector owns the exhaustive CSS size matrix in Web.
    // Each actual port still proves density inheritance and explicit size reflection.
    const sizes = port === 'web' ? [['sm', 32], ['md', 40], ['lg', 48]] : [['lg', 48]];
    for (const [size, height] of sizes) {
      await control.evaluate((element, size) => element.setAttribute('data-vf-size', size), size);
      await expect(parent).toHaveAttribute('data-vf-size', size);
      await expect(control).toHaveCSS('height', height + 'px');
      expect((await control.boundingBox()).height).toBeCloseTo(height, 0);
    }
    await control.evaluate(element => element.removeAttribute('data-vf-size'));
    await expect(parent).not.toHaveAttribute('data-vf-size');
    await expect(control).toHaveCSS('height', autoHeight + 'px');
  }
  // Nested comfortable scopes restore the omitted size, not explicit sizes.
  await parent.evaluate(element => { element.dataset.vfDensity = 'comfortable'; });
  await expect(control).toHaveCSS('height', '40px');
  await parent.evaluate(element => { delete element.dataset.vfDensity; });
  await expect(control).toHaveCSS('height', '32px');
  await html.evaluate(element => { element.dataset.vfTheme = 'dark'; element.dir = 'rtl'; });
  await page.screenshot({ path: testInfo.outputPath('slider-compact-dark-rtl-' + port + '.png') });
  await control.evaluate(element => element.setAttribute('data-vf-size', 'lg'));
  await expect(parent).toHaveAttribute('data-vf-size', 'lg');
  await expect(control).toHaveCSS('height', '48px');
  await page.screenshot({ path: testInfo.outputPath('slider-explicit-large-compact-' + port + '.png') });
  await html.evaluate(element => {
    delete element.dataset.vfDensity;
    delete element.dataset.vfTheme;
    element.dir = 'ltr';
  });
  await page.screenshot({ path: testInfo.outputPath('slider-horizontal-' + port + '.png') });
  await control.evaluate(element => { element.setAttribute('data-vf-orientation', 'vertical'); element.setAttribute('aria-orientation', 'vertical'); });
  await expect(control).toHaveCSS('writing-mode', 'vertical-lr');
  await expect(control).toHaveCSS('height', '192px');
  await control.focus();
  await control.press('ArrowUp');
  await expect(control).toHaveJSProperty('value', '55');
  await page.screenshot({ path: testInfo.outputPath('slider-vertical-' + port + '.png') });
  await control.evaluate(element => { element.setAttribute('data-vf-orientation', 'horizontal'); element.removeAttribute('aria-orientation'); document.documentElement.dir = 'rtl'; });
  await expect(control).toHaveCSS('direction', 'rtl');
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await expect(control).toHaveCSS('appearance', 'auto');
  await html.evaluate(element => { element.dataset.vfDensity = 'compact'; });
  await expect(control).toHaveCSS('height', '48px');
  await control.evaluate(element => element.removeAttribute('data-vf-size'));
  await expect(parent).not.toHaveAttribute('data-vf-size');
  await expect(control).toHaveCSS('height', '32px');
  await page.setViewportSize({ width: 320, height: 480 });
  await html.evaluate(element => { element.style.fontSize = '200%'; });
  await expect(control).toHaveCSS('height', '64px');
  expect((await control.boundingBox()).width).toBeGreaterThanOrEqual(24);
  await page.screenshot({ path: testInfo.outputPath('slider-compact-narrow-forced-colors-' + port + '.png') });
});

test('Slider labels fit a narrow native presentation without changing ticks', async ({ page }) => {
  await page.goto('/components/slider/' + port + '.html');
  const control = page.locator('#control');
  await expect(control).toHaveAttribute('data-vf-slider-enhanced', '');
  const host = control.locator('..');
  const marks = host.locator('[data-vf-slider-mark]');
  const labels = host.locator('[data-vf-slider-mark-label]');
  await expect(marks).toHaveCount(3);
  await expect(labels).toHaveText(['0', '50', '100']);
  const readLabels = () => host.evaluate(element => {
    const bounds = element.getBoundingClientRect();
    const visible = Array.from(element.querySelectorAll('[data-vf-slider-mark-label]'))
      .filter(label => getComputedStyle(label).visibility !== 'hidden')
      .map(label => ({ text: label.textContent, rect: label.getBoundingClientRect() }));
    const rects = visible.map(({ rect }) => rect).sort((a, b) => a.left - b.left);
    return {
      labels: visible.map(({ text }) => text),
      fits: rects.length > 0 && rects.every((rect, index) => rect.width > 0 && rect.height > 0 &&
        rect.left >= bounds.left - 0.5 && rect.right <= bounds.right + 0.5 &&
        (!index || rect.left >= rects[index - 1].right)),
    };
  });
  await host.evaluate(element => { element.style.inlineSize = '90px'; });
  await expect.poll(async () => {
    const state = await readLabels();
    return { endpoints: state.labels.includes('0') && state.labels.includes('100'), fits: state.fits };
  }).toEqual({ endpoints: true, fits: true });
  await expect(marks).toHaveCount(3);
  // Widen the same live control: collision suppression must be reversible.
  await host.evaluate(element => { element.style.inlineSize = '240px'; });
  await expect.poll(readLabels).toEqual({ labels: ['0', '50', '100'], fits: true });
  await expect(marks).toHaveCount(3);
});

test('Slider tooltip stays anchored at thumb positions and clears the halo', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 900, height: 620 });
  await page.goto('/components/slider/' + port + '.html');
  const control = page.locator('#control');
  const host = control.locator('..');
  const bubble = host.locator('[data-vf-slider-value]');
  await expect(bubble).toBeVisible();
  await host.evaluate(element => {
    element.style.margin = '80px';
    element.style.inlineSize = '240px';
  });
  for (const orientation of ['horizontal', 'vertical']) {
    for (const direction of ['ltr', 'rtl']) {
      await control.evaluate((element, config) => {
        document.documentElement.dir = config.direction;
        element.setAttribute('data-vf-orientation', config.orientation);
        element.parentElement.style.inlineSize = config.orientation === 'vertical' ? 'max-content' : '240px';
      }, { orientation, direction });
      const values = port === 'web' ? [0, 25, 50, 75, 100] : [0, 50, 100];
      for (const value of values) {
        await control.evaluate((element, value) => {
          element.value = String(value);
          element.dispatchEvent(new Event('input', { bubbles: true }));
        }, value);
        await expect(bubble).toHaveText(String(value));
        await expect(bubble).toHaveAttribute('data-vf-tooltip-side', orientation === 'vertical' ? 'left' : 'top');
        await expect.poll(() => control.evaluate((element, config) => {
          const host = element.parentElement;
          const anchor = host.querySelector('[data-vf-slider-thumb-anchor]').getBoundingClientRect();
          const surface = host.querySelector('[data-vf-slider-value]');
          const rect = surface.getBoundingClientRect();
          const input = element.getBoundingClientRect();
          const vertical = config.orientation === 'vertical';
          const extent = vertical ? input.height : input.width;
          const thumb = vertical ? anchor.height : anchor.width;
          const ratio = config.value / 100;
          const expected = vertical ? input.bottom - thumb / 2 - (extent - thumb) * ratio :
            input.left + thumb / 2 + (extent - thumb) * (config.direction === 'rtl' ? 1 - ratio : ratio);
          const center = vertical ? anchor.top + anchor.height / 2 : anchor.left + anchor.width / 2;
          const surfaceCenter = vertical ? rect.top + rect.height / 2 : rect.left + rect.width / 2;
          const pointer = parseFloat(surface.style.getPropertyValue('--_vf-tooltip-arrow-position'));
          const tip = (vertical ? rect.top : rect.left) + pointer;
          return Math.max(Math.abs(center - expected), Math.abs(surfaceCenter - expected), Math.abs(tip - expected));
        }, { orientation, direction, value })).toBeLessThanOrEqual(2);
      }
      await page.screenshot({ path: testInfo.outputPath('slider-tooltip-' + orientation + '-' + direction + '-' + port + '.png') });
    }
  }


  // Reuse the connected specimen, restoring the original clearance-test state.
  await control.evaluate(element => {
    document.documentElement.dir = 'ltr';
    element.setAttribute('data-vf-orientation', 'horizontal');
    element.value = '50';
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(bubble).toHaveText('50');
  await host.evaluate(element => {
    element.style.margin = '100px';
    element.style.inlineSize = '240px';
  });
  await expect(bubble).toBeVisible();
  const geometry = () => bubble.evaluate(surface => {
    const anchor = surface.parentElement.querySelector('[data-vf-slider-thumb-anchor]').getBoundingClientRect();
    const rect = surface.getBoundingClientRect();
    const side = surface.getAttribute('data-vf-tooltip-side') || surface.getAttribute('data-vf-placement');
    const arrow = getComputedStyle(surface, '::after');
    const depth = surface.hasAttribute('data-vf-arrow') ? parseFloat(side === 'left' || side === 'right' ? arrow.width : arrow.height) : 0;
    const gap = side === 'left' ? anchor.left - rect.right : side === 'right' ? rect.left - anchor.right : side === 'bottom' ? rect.top - anchor.bottom : anchor.top - rect.bottom;
    const css = getComputedStyle(surface);
    return {
      clearance: gap - depth, gap, depth, side,
      anchor: anchor.toJSON(), surface: rect.toJSON(),
      margin: css.margin, positionArea: css.getPropertyValue('position-area'),
      offset: css.getPropertyValue('--_vf-tooltip-offset'),
    };
  });
  async function expectClearance(expected) {
    let measured;
    try {
      await expect.poll(async () => {
        measured = await geometry();
        return Math.abs(measured.clearance - expected);
      }).toBeLessThanOrEqual(0.5);
    } catch (error) {
      await testInfo.attach('slider-clearance-diagnostic', {
        body: JSON.stringify({ expected, measured }, null, 2),
        contentType: 'application/json',
      });
      throw error;
    }
  }
  for (const orientation of ['horizontal', 'vertical']) {
    await control.evaluate((element, orientation) => {
      element.setAttribute('data-vf-orientation', orientation);
      element.parentElement.style.inlineSize = orientation === 'vertical' ? 'max-content' : '240px';
    }, orientation);
    await expect(bubble).toHaveAttribute('data-vf-tooltip-side', orientation === 'vertical' ? 'left' : 'top');
    await expectClearance(12);
    await host.evaluate(element => element.style.setProperty('--vf-tooltip-offset', '20px'));
    await expectClearance(20);
    await host.evaluate(element => element.style.removeProperty('--vf-tooltip-offset'));
    await expectClearance(12);
    await bubble.evaluate(element => element.removeAttribute('data-vf-arrow'));
    await expectClearance(12);
    await page.screenshot({ path: testInfo.outputPath('slider-tooltip-clearance-' + orientation + '-' + port + '.png') });
    await bubble.evaluate(element => element.setAttribute('data-vf-arrow', ''));
  }
});
