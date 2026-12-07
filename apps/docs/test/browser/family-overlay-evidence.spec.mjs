import { test, expect } from '@playwright/test';

// Capture the production Studio's actual open top-layer surfaces, not its resting measurement frame.
for (const viewport of [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'mobile', width: 320, height: 900 },
]) {
  test('Dialog family open surfaces at ' + viewport.name, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/next/react/components/dialog/');
    await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
    const studio = page.locator('[data-vf-docs-family-studio]');
    const capability = studio.getByLabel('Dialog capability', { exact: true });
    for (const id of ['dialog', 'alert-dialog', 'drawer']) {
      await capability.selectOption('component:' + id);
      const trigger = studio.getByRole('button', { name: 'Open ' + id.replace('-', ' '), exact: true });
      await trigger.click();
      const modal = studio.getByRole(id === 'alert-dialog' ? 'alertdialog' : 'dialog');
      await expect(modal).toBeVisible();
      await expect(modal).toHaveAttribute('open', '');
      await expect(modal).toHaveCSS('opacity', '1');
      await expect.poll(() => modal.evaluate(element => element.getAnimations({ subtree: true }).filter(animation => animation.playState === 'running' && Number.isFinite(animation.effect?.getComputedTiming().endTime)).length)).toBe(0);
      await page.screenshot({ path: testInfo.outputPath(id + '-family-open-' + viewport.name + '.png') });
      await modal.getByRole('button', { name: id === 'alert-dialog' ? 'Cancel' : 'Close', exact: true }).click();
      await expect(modal).toBeHidden();
      await expect(trigger).toBeFocused();
    }
  });

  test('Anchored overlay family open Popover at ' + viewport.name, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/next/react/components/popover/');
    await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
    const studio = page.locator('[data-vf-docs-family-studio]');
    const heading = studio.getByRole('heading', { name: 'Popover measurements', exact: true });
    const expand = studio.getByRole('button', { name: 'Expand canvas', exact: true });
    if (viewport.name === 'mobile') {
      const headingBox = await heading.boundingBox();
      const expandBox = await expand.boundingBox();
      expect(headingBox).not.toBeNull();
      expect(expandBox).not.toBeNull();
      expect(expandBox.y).toBeGreaterThanOrEqual(headingBox.y + headingBox.height);
    }
    const trigger = studio.getByRole('button', { name: 'Open details', exact: true });
    await trigger.click();
    const popover = studio.locator('[data-vf-popover-content]');
    await expect(popover).toBeVisible();
    expect(await popover.evaluate(element => element.matches(':popover-open'))).toBe(true);
    await expect(popover).toHaveCSS('opacity', '1');
    await expect.poll(() => popover.evaluate(element => element.getAnimations({ subtree: true }).filter(animation => animation.playState === 'running' && Number.isFinite(animation.effect?.getComputedTiming().endTime)).length)).toBe(0);
    const box = await popover.boundingBox();
    expect(box).not.toBeNull();
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(box.y).toBeGreaterThanOrEqual(-1);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
    await page.screenshot({ path: testInfo.outputPath('popover-family-open-' + viewport.name + '.png') });
    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
  });
}
