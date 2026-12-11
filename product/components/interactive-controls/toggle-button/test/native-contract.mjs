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
        await page.locator('html').evaluate((el, value) => { el.dataset.vfControlSize = value; }, size);
        await expect(control).toHaveCSS('min-height', height + 'px');
        await expect(control).not.toHaveAttribute('data-vf-size');
        const scoped = await control.evaluate(el => {
          const css = getComputedStyle(el);
          return [css.minHeight, css.paddingInlineStart, css.paddingBlockStart, css.fontSize, css.columnGap];
        });
        await control.evaluate((el, value) => { el.dataset.vfSize = value; }, size);
        expect(await control.evaluate(el => {
          const css = getComputedStyle(el);
          return [css.minHeight, css.paddingInlineStart, css.paddingBlockStart, css.fontSize, css.columnGap];
        })).toEqual(scoped);
        await control.evaluate(el => { delete el.dataset.vfSize; });
      }
      await control.evaluate(el => { delete el.dataset.vfSize; });
    }
    await page.locator('html').evaluate(el => { delete el.dataset.vfDensity; delete el.dataset.vfControlSize; });
    await expect(control).toHaveCSS('border-color', 'rgb(113, 113, 122)');
    const tokenColor = token => control.evaluate((el, name) => {
      const probe = document.createElement('span');
      probe.style.color = 'var(' + name + ')';
      el.parentElement.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    }, token);
    await expect(control).toHaveCSS('background-color', await tokenColor('--vf-color-surface'));
    await expect(control).not.toHaveAttribute('data-vf-pressed');
    await control.click();
    await expect(control).toHaveAttribute('aria-pressed', 'true');
    await page.mouse.move(0, 0);
    await expect(control).toHaveCSS('background-color', await tokenColor('--vf-color-accent-subtle'));
    await expect(control).toHaveCSS('transition-duration', '0s');
    await expect(control).not.toHaveAttribute('data-vf-pressed');
  },
};
