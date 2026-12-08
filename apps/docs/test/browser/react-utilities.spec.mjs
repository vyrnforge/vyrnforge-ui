import { test, expect } from '@playwright/test';

test('Overlay utility exercises native popover, tooltip, preview, Dialog and Drawer', async ({ page }, testInfo) => {
  await page.goto('/next/react/utilities/overlay/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  const stage = page.locator('[data-vf-docs-overlay-stage]');
  const kind = page.locator('#overlay-kind');

  await page.locator('#overlay-placement').selectOption('top-end');
  await page.locator('#overlay-elevation').selectOption('strong');
  await page.locator('#overlay-theme').selectOption('dark');
  await page.locator('#overlay-direction').selectOption('rtl');
  await expect(stage).toHaveAttribute('dir', 'rtl');
  await expect(stage).toHaveAttribute('data-vf-theme', 'dark');
  const shadows = await stage.evaluate((element) => {
    const css = getComputedStyle(element);
    return [css.getPropertyValue('--vf-shadow-popover').trim(), css.getPropertyValue('--vf-shadow-lg').trim()];
  });
  expect(shadows[0]).toBe(shadows[1]);
  await expect(page.locator('[data-vf-docs-react-overlay-utility] .vf-docs-source-disclosure')).toContainText('tokens={{ shadow: { popover: tokens.shadow.lg } }}');
  await stage.scrollIntoViewIfNeeded();
  await stage.getByRole('button', { name: 'Open Popover' }).click();
  const popover = page.locator('[data-vf-popover-content]');
  await expect(popover).toBeVisible();
  await expect(popover).toHaveAttribute('data-vf-placement', 'top-end');
  expect(await popover.evaluate((element) => element.matches(':popover-open'))).toBe(true);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('overlay-utility-dark-rtl-popover-desktop.png') });
  await page.keyboard.press('Escape');
  await expect(popover).not.toBeVisible();

  await kind.selectOption('tooltip');
  await expect(page.locator('#overlay-elevation')).toBeDisabled();
  await stage.getByRole('button', { name: 'Explain this control' }).focus();
  await expect(page.locator('[data-vf-tooltip-content]')).toBeVisible();
  await stage.getByRole('button', { name: 'Explain this control' }).evaluate((element) => element.blur());
  await kind.selectOption('preview-card');
  await stage.getByRole('button', { name: 'Preview profile' }).focus();
  await expect(page.locator('[data-vf-preview-card-content]')).toBeVisible();

  await kind.selectOption('dialog');
  await expect(page.locator('#overlay-placement')).toBeDisabled();
  await stage.getByRole('button', { name: 'Open Dialog' }).click();
  const dialog = page.locator('dialog[data-vf-dialog-root]');
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((element) => element.matches(':modal'))).toBe(true);
  await dialog.getByRole('button', { name: 'Close Dialog' }).click();
  await expect(dialog).not.toBeVisible();

  await kind.selectOption('drawer');
  await stage.getByRole('button', { name: 'Open Drawer' }).click();
  const drawer = page.locator('dialog[data-vf-drawer-root]');
  await expect(drawer).toBeVisible();
  await expect(drawer).toHaveAttribute('data-vf-placement', 'end');
  await drawer.getByRole('button', { name: 'Close Drawer' }).click();
  await expect(drawer).not.toBeVisible();
});

test('Motion reduced preference disables visual movement but leaves state and loading meaning intact', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/next/react/utilities/motion/');
  const stage = page.locator('[data-vf-docs-motion-stage]');
  await page.locator('#motion-duration').selectOption('fast');
  const controls = await stage.evaluate((node) => {
    const button = node.querySelector('button[data-vf-button]');
    const toggle = node.querySelector('[data-vf-switch-thumb]');
    return [getComputedStyle(button).transitionDuration, getComputedStyle(toggle).transitionDuration];
  });
  expect(controls).toEqual(['0s', '0s']);
  await stage.getByRole('button', { name: 'Run action' }).click();
  await stage.getByRole('switch', { name: 'Option' }).check();
  await expect(stage.locator('[data-vf-docs-motion-feedback]')).toContainText('Actions: 1. Switch: on.');
  await stage.getByRole('button', { name: 'Start busy' }).click();
  const busy = stage.getByRole('button', { name: 'Busy', exact: true });
  await expect(busy).toHaveAttribute('aria-busy', 'true');
  const animation = await busy.evaluate((node) => getComputedStyle(node, '::before').animationName);
  expect(animation).toBe('none');
});

test('React Motion active disables decoration while preserving the existing child state and node', async ({ page }) => {
  await page.goto('/next/react/utilities/motion/');
  const area = page.locator('[data-vf-docs-motion-effects]');
  const sample = area.locator('[data-vf-docs-motion-preview]');
  const child = sample.getByRole('switch', { name: 'Option' });
  await child.check();
  await child.evaluate((node) => { node.dataset.motionIdentity = 'preserved'; });
  await area.getByRole('switch', { name: 'Enable effect' }).uncheck();
  await expect(sample).toHaveCSS('animation-name', 'none');
  await expect(child).toBeChecked();
  await expect(child).toHaveAttribute('data-motion-identity', 'preserved');
  await area.getByRole('switch', { name: 'Enable effect' }).check();
  await expect(sample).toHaveCSS('animation-name', 'vf-motion-enter-fade');
  await expect(child).toHaveAttribute('data-motion-identity', 'preserved');
});
