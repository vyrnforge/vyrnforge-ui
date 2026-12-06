export default {
  id: 'toggle-button', exportName: 'ToggleButton', angularName: 'VfToggleButtonDirective', hook: 'data-vf-toggle-button',
  markup: '<button id="control" type="button" data-vf-button data-vf-toggle-button aria-pressed="false">Toggle</button>',
  angular: '<button id="control" vfToggleButton>Toggle</button>', props: { defaultPressed: false }, content: 'Toggle', label: false,
  hydrate: true, webConnector: 'connectToggleButton', styleDependencies: ['button'], reducedMotion: true, semantics: { tag: 'BUTTON' },
  async assertBrowser({ page, control, expect }) {
    await expect(control).toHaveAttribute('aria-pressed', 'false');
    await expect(control).not.toHaveAttribute('data-vf-size');
    for (const density of ['comfortable', 'compact']) {
      await page.locator('html').evaluate((el, value) => { el.dataset.vfDensity = value; }, density);
      await expect(control).toHaveCSS('min-height', density === 'compact' ? '32px' : '40px');
      for (const [size, height] of [['sm', 32], ['md', 40], ['lg', 48]]) {
        await control.evaluate((el, value) => { el.dataset.vfSize = value; }, size);
        await expect(control).toHaveCSS('min-height', height + 'px');
      }
      await control.evaluate(el => { delete el.dataset.vfSize; });
    }
    await page.locator('html').evaluate(el => { delete el.dataset.vfDensity; });
    await expect(control).toHaveCSS('border-color', 'rgb(113, 113, 122)');
    await expect(control).not.toHaveAttribute('data-vf-pressed');
    await control.click();
    await expect(control).toHaveAttribute('aria-pressed', 'true');
    await expect(control).toHaveCSS('transition-duration', '0s');
    await expect(control).not.toHaveAttribute('data-vf-pressed');
  },
};
