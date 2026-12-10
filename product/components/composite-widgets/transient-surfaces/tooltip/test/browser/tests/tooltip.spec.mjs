import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';

test('Web tooltip exposes its authored accessible description', async ({ page }) => {
  test.skip(port !== 'web', 'Runtime accessibility is verified in the public interaction scenario.');
  await page.goto('/components/tooltip/web.html');
  await expect(page.getByRole('button', { name: 'Info' })).toHaveAccessibleDescription('More information');
  await expect(page.getByRole('tooltip')).toBeVisible();
  await expectNoAxeViolations(page);
});

test('Tooltip CSS resolves compact descriptive typography and theme tokens', async ({ page }) => {
  test.skip(port !== 'web', 'Public CSS resolution evidence is owned by the Web lane.');
  await page.goto('/components/tooltip/web.html');
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip).toHaveCSS('z-index', 'auto');

  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((element, value) => element.setAttribute('data-vf-theme', value), theme);
    await expect(tooltip).toHaveCSS('border-radius', '6px');
    await expect(tooltip).toHaveCSS('font-size', '14px');
    await expect(tooltip).toHaveCSS('font-weight', '400');
    expect(await tooltip.evaluate((element) => getComputedStyle(element).fontFamily)).toContain('ui-sans-serif');
  }

  await page.locator('html').evaluate((element) => {
    element.style.setProperty('--vf-tooltip-font', '500 18px/1.5 monospace');
    element.style.setProperty('--vf-tooltip-radius', '10px');
  });
  await expect(tooltip).toHaveCSS('font-family', 'monospace');
  await expect(tooltip).toHaveCSS('font-size', '18px');
  await expect(tooltip).toHaveCSS('font-weight', '500');
  await expect(tooltip).toHaveCSS('border-radius', '10px');

  await page.locator('html').evaluate((element) => {
    element.style.removeProperty('--vf-tooltip-font');
    element.style.removeProperty('--vf-tooltip-radius');
  });
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(tooltip).toHaveCSS('border-radius', '6px');
  await expect(tooltip).toHaveCSS('font-size', '14px');
  await expect(tooltip).toHaveCSS('font-weight', '400');
});

test('Public Tooltip persists across hover and focus until Escape', async ({ page }, testInfo) => {
  test.skip(port === 'web', 'Native runtime behavior is owned by the runtime ports.');
  await page.clock.install();
  await page.goto(`/components/tooltip/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.tooltipReady === 'true');
  const trigger = page.getByRole('button', { name: 'Info' });
  const tooltip = page.locator('#tip');
  await expect(trigger).toHaveAttribute('aria-describedby', 'additional tip');
  await expect(trigger).toHaveAccessibleDescription('Additional context More information');
  await expect(tooltip).toBeHidden();
  await trigger.hover();
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toHaveAttribute('popover', 'manual');
  if (port === 'react') await expect(tooltip).toHaveCSS('animation-name', 'vf-motion-enter-reveal');
  expect(await tooltip.evaluate((element) => element.matches(':popover-open'))).toBe(true);
  const anchorBox = await trigger.boundingBox();
  const surfaceBox = await tooltip.boundingBox();
  expect(surfaceBox.y).toBeGreaterThanOrEqual(anchorBox.y + anchorBox.height + 3);
  await page.screenshot({ path: testInfo.outputPath('tooltip-compact-light.png') });
  await tooltip.hover();
  await page.clock.fastForward(150);
  await expect(tooltip).toBeVisible();
  await trigger.focus();
  await page.locator('#outside').hover();
  await page.clock.fastForward(150);
  await expect(tooltip).toBeVisible();
  for (const key of ['Escape']) {
    const notCanceled = await trigger.evaluate((node, key) => {
      return node.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, isComposing: true }),
      );
    }, key);
    expect(notCanceled).toBe(true);
    await expect(tooltip).toBeVisible();
    await expect(trigger).toBeFocused();
  }
  await trigger.press('Escape');
  await expect(tooltip).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAccessibleDescription('Additional context More information');
  await page.locator('#outside').focus();
  await trigger.focus();
  await expect(tooltip).toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAccessibleDescription('Additional context More information');
  await expectNoAxeViolations(page);
});

test('Elements Tooltip allocates distinct relationships and cancels pending work on removal', async ({ page }) => {
  test.skip(port !== 'elements', 'Public Elements native behavior.');
  await page.clock.install();
  await page.goto('/components/tooltip/elements.html');
  await page.waitForFunction(() => Boolean(customElements.get('vf-tooltip')));
  const second = page.getByRole('button', { name: 'Generated' });
  const description = await second.getAttribute('aria-describedby');
  expect(description).toBeTruthy();
  expect(description).not.toBe('tip');
  await expect(second).toHaveAccessibleDescription('Generated description');
  await page.locator('#generated').evaluate((root) => root.setAttribute('open-delay', '150'));
  await second.hover();
  await page.locator('#generated').evaluate((root) => {
    window.removedTooltip = root;
    root.remove();
  });
  await page.clock.fastForward(200);
  expect(await page.evaluate(() => window.removedTooltip.hasAttribute('open'))).toBe(false);
});

test('Tooltip description relationships exist before activation', async ({ browser }) => {
  test.skip(port === 'web', 'SSR evidence belongs to runtime ports.');
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(`/components/tooltip/${port}.html`);
    const trigger = page.getByRole('button', { name: 'Info' });
    await expect(trigger).toHaveAccessibleDescription('Additional context More information');
    await expect(page.locator('#tip')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Second' })).toHaveAccessibleDescription('Second description');
  } finally {
    await context.close();
  }
});

test('Controlled Tooltip requests visibility without overriding the committed value', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Controlled framework contracts.');
  await page.goto(`/components/tooltip/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.tooltipReady === 'true');
  const trigger = page.getByRole('button', { name: 'Controlled' });
  await trigger.focus();
  await expect(page.locator('body')).toHaveAttribute('data-tooltip-request', 'true');
  await expect(page.locator('#controlled-tip')).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAccessibleDescription('Controlled description');
});

test('Tooltip stays contained with enlarged text and narrow viewport', async ({ page }) => {
  test.skip(port === 'web', 'Runtime popover geometry is owned by the runtime ports.');
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto(`/components/tooltip/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.tooltipReady === 'true');
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
    const trigger = document.querySelector('#t');
    Object.assign(trigger.style, { position: 'fixed', top: '8px', left: '8px' });
    const content = document.querySelector('#tip');
    const text = document.createElement('p');
    text.textContent = 'LongUnbrokenText'.repeat(30);
    content.append(text);
    for (let index = 0; index < 30; index += 1) {
      const paragraph = document.createElement('p');
      paragraph.textContent = 'Additional authored content';
      content.append(paragraph);
    }
  });
  const trigger = page.locator('#t');
  const surface = page.locator('#tip');
  await trigger.focus();
  await expect(surface).toBeVisible();
  await expect
    .poll(() =>
      surface.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        const contained =
          rect.top >= -1 && rect.bottom <= innerHeight + 1 && rect.left >= -1 && rect.right <= innerWidth + 1;
        return {
          contained,
          scrollable: element.scrollHeight > element.clientHeight,
          wraps: element.scrollWidth <= element.clientWidth + 1,
        };
      }),
    )
    .toEqual({ contained: true, scrollable: true, wraps: true });
  await surface.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  expect(await surface.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await expect(surface).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('Tooltip arrow follows native collision flip and does not change accessibility', async ({ page }, testInfo) => {
  test.skip(port === 'web', 'Runtime ports own open and cleanup behavior.');
  await page.setViewportSize({ width: 640, height: 400 });
  await page.goto(`/components/tooltip/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.tooltipReady === 'true');
  const trigger = page.locator('#t');
  const surface = page.locator('#tip');
  await trigger.evaluate((element) => {
    Object.assign(element.style, { position: 'fixed', top: '60px', left: '200px' });
  });
  await trigger.focus();
  await expect(surface).toBeVisible();
  await expect(surface).toHaveCSS('font-size', '16px');
  await expect(surface).toHaveAttribute('data-vf-tooltip-side', 'bottom');
  await expect.poll(() => surface.evaluate((element) => getComputedStyle(element, '::after').height)).toBe('6px');
  await page.screenshot({ path: testInfo.outputPath('tooltip-arrow-bottom.png') });
  await trigger.evaluate((element) => {
    element.style.top = '360px';
  });
  await expect(surface).toHaveAttribute('data-vf-tooltip-side', 'top');
  await expect.poll(() => surface.evaluate((element) => getComputedStyle(element, '::after').top)).not.toBe('auto');
  await page.screenshot({ path: testInfo.outputPath('tooltip-arrow-flipped.png') });
  await page.keyboard.press('Escape');
  await expect(surface).toBeHidden();
  await expect(surface).not.toHaveAttribute('data-vf-tooltip-side');
  await expect(trigger).toHaveAccessibleDescription('Additional context More information');
});

test('Angular tooltip initializes uncontrolled default once', async ({ page }) => {
  test.skip(port !== 'angular', 'Angular default-input ownership regression.');
  await page.goto('/components/tooltip/angular.html');
  const change = page.locator('#change-default-probe');
  await expect
    .poll(async () => {
      await page.locator('#mount-default-probe').evaluate((node) => node.click());
      return page.locator('#default-probe').count();
    })
    .toBe(1);
  const trigger = page.locator('#probe-trigger');
  const surface = page.locator('#probe-content');
  await expect(surface).toBeVisible();
  await expect(change).toHaveAttribute('data-requests', '0');
  await expect
    .poll(async () => {
      await change.evaluate((node) => node.click());
      return change.getAttribute('data-default');
    })
    .toBe('false');
  await expect(surface).toBeVisible();
  await expect(change).toHaveAttribute('data-requests', '0');
  await trigger.press('Escape');
  await expect(surface).toBeHidden();
  await expect(change).toHaveAttribute('data-requests', '1');
});
