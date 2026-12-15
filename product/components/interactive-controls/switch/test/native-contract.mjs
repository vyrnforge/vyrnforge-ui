async function assertSwitchSizing({ page, control, expect, exhaustive }) {
  // Frameworks with enhanced hosts preserve omitted size and inherit density.
  // Bare native/Angular inputs deliberately retain their painted-track geometry.
  const host = control.locator('xpath=parent::*[@data-vf-switch-presentation]');
  await expect(control).not.toHaveAttribute('data-vf-size');
  if (await host.count()) {
    await expect(host).not.toHaveAttribute('data-vf-size');
    for (const density of ['comfortable', 'compact']) {
      await page.locator('html').evaluate((el, value) => { el.dataset.vfDensity = value; }, density);
      await expect(host).toHaveCSS('min-height', density === 'compact' ? '32px' : '40px');
      const sizes = exhaustive ? [['sm', 32], ['md', 40], ['lg', 48]] : density === 'compact' ? [['lg', 48]] : [];
      for (const [size, height] of sizes) {
        await host.evaluate((el, value) => { el.dataset.vfSize = value; }, size);
        expect((await control.boundingBox()).height).toBeCloseTo(height, 0);
      }
      await host.evaluate(el => { delete el.dataset.vfSize; });
    }
    await page.locator('html').evaluate(el => { delete el.dataset.vfDensity; });
  }
  // Scoped size selects the same recipe as an explicit size. Enhanced
  // presentation keeps its independent target; bare inputs retain their floor.
  const sizingOwner = await host.count() ? host : control;
  const paintedTrack = await host.count() ? host.locator('[data-vf-switch-track]') : control;
  const geometry = async () => ({
    target: await control.boundingBox(),
    track: await paintedTrack.boundingBox(),
  });
  const dimensions = async () => {
    const { target, track } = await geometry();
    return [target.width, target.height, track.width, track.height];
  };
  for (const density of ['comfortable', 'compact']) {
    await page.locator('html').evaluate((el, value) => { el.dataset.vfDensity = value; }, density);
    const sizes = exhaustive ? [['sm', 36, 20], ['md', 44, 24], ['lg', 52, 28]] : density === 'compact' ? [['lg', 52, 28]] : [];
    for (const [size, width, height] of sizes) {
      await page.locator('html').evaluate((el, value) => { el.dataset.vfControlSize = value; }, size);
      const scoped = await dimensions();
      expect(scoped[0]).toBeCloseTo(width, 0);
      expect(scoped[3]).toBeCloseTo(await host.count() ? height : Math.max(24, height), 0);
      expect(scoped[1]).toBeGreaterThanOrEqual(24);
      await sizingOwner.evaluate((el, value) => { el.dataset.vfSize = value; }, size);
      expect(await dimensions()).toEqual(scoped);
      await sizingOwner.evaluate(el => { delete el.dataset.vfSize; });
    }
  }
  if (await host.count()) {
    // An explicit native input wins over a presentation default.
    await host.evaluate(el => { el.dataset.vfSize = 'lg'; });
    await control.evaluate(el => { el.dataset.vfSize = 'sm'; });
    await expect(host).toHaveCSS('min-height', '32px');
    await expect(paintedTrack).toHaveCSS('height', '20px');
    await control.evaluate(el => { el.dataset.vfSize = 'md'; });
    await expect(host).toHaveCSS('min-height', '40px');
    await expect(paintedTrack).toHaveCSS('height', '24px');
    await control.evaluate(el => { delete el.dataset.vfSize; });
    await expect(host).toHaveCSS('min-height', '48px');
    await host.evaluate(el => { delete el.dataset.vfSize; });
  }
  await page.locator('#form').evaluate(el => { el.dataset.vfControlSize = 'sm'; });
  expect((await dimensions())[2]).toBeCloseTo(36, 0);
  await page.locator('#form').evaluate(el => { delete el.dataset.vfControlSize; });
  expect((await dimensions())[2]).toBeCloseTo(52, 0);
  await page.locator('html').evaluate(el => { delete el.dataset.vfControlSize; delete el.dataset.vfDensity; });
}

export default {
  id: 'switch', exportName: 'Switch', angularName: 'VfSwitchDirective',
  markup: '<label for="control">Enabled</label><input id="control" name="enabled" type="checkbox" role="switch" data-vf-switch>',
  angular: '<label for="control">Enabled</label><input id="control" name="enabled" vfSwitch>', props: { name: 'enabled' }, hydrate: true, webConnector: 'connectSwitch',
  semantics: { tag: 'INPUT', type: 'checkbox', role: 'switch' },
  async assertFocusPaint({ control, expectOutline }) {
    const track = control.locator('xpath=following-sibling::*[1][@data-vf-switch-track]');
    await expectOutline(await track.count() ? track : control);
  },
  async assertBrowser({ page, control, expect, expectReducedMotion }) {
    const motionTrack = control.locator('xpath=following-sibling::*[1][@data-vf-switch-track]');
    await expectReducedMotion(await motionTrack.count()
      ? [
          { target: motionTrack, label: 'enhanced switch track', atomic: true },
          { target: motionTrack.locator('[data-vf-switch-thumb]'), label: 'enhanced switch thumb' },
        ]
      : [
          { target: control, label: 'bare switch track', atomic: true },
          { target: control, pseudo: '::before', label: 'bare switch thumb' },
        ]);
    if ((process.env.VF_COMPONENT_PORT || 'web') === 'web') {
      // The injected native markup exercises shared Web CSS, not framework rendering.
      await page.locator('#form').evaluate((form) => {
        const host = document.createElement('span');
        host.setAttribute('data-vf-switch-presentation', '');
        host.setAttribute('data-vf-size', 'sm');
        host.setAttribute('data-vf-shape', 'rounded');
        host.setAttribute('data-vf-variant', 'outlined');
        host.innerHTML = '<input id="enhanced-switch" name="enhanced" type="checkbox" role="switch" data-vf-switch aria-label="Enhanced setting"><span data-vf-switch-track aria-hidden="true"><span data-vf-switch-thumb><span data-vf-switch-checked><svg viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" fill="none" stroke="currentColor"/></svg></span><span data-vf-switch-unchecked><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor"/></svg></span></span><span data-vf-switch-track-artwork><span data-vf-switch-checked><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg></span><span data-vf-switch-unchecked><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/></svg></span></span></span>';
        form.append(host);
      });
      const enhanced = page.locator('#enhanced-switch');
      const track = enhanced.locator('xpath=following-sibling::*');
      const thumb = track.locator('[data-vf-switch-thumb]');
      await expectReducedMotion([
        { target: track, label: 'native enhanced switch track', atomic: true },
        { target: thumb, label: 'native enhanced switch thumb' },
      ]);
      // Native Web owns the full enhanced presentation matrix as well as bare input CSS.
      const presentation = enhanced.locator('..');
      await presentation.evaluate(el => { delete el.dataset.vfSize; });
      await assertSwitchSizing({ page, control: enhanced, expect, exhaustive: true });
      await presentation.evaluate(el => { el.dataset.vfSize = 'sm'; });
      // Geometry follows shared density independently of the painted track.
      const targetBox = await enhanced.boundingBox();
      const trackBox = await track.boundingBox();
      expect(targetBox?.height ?? 0).toBeGreaterThanOrEqual(24);
      expect(targetBox?.height ?? 0).toBeGreaterThan(trackBox?.height ?? 0);
      const assertArtworkCentered = async () => {
        for (const slot of [thumb, track.locator('[data-vf-switch-track-artwork]')]) {
          const icon = slot.locator('svg:visible');
          await expect(icon).toHaveCount(1);
          await expect.poll(async () => {
            const b = await slot.boundingBox();
            const i = await icon.boundingBox();
            if (!b || !i) return Infinity;
            return Math.max(Math.abs(b.x + b.width / 2 - i.x - i.width / 2), Math.abs(b.y + b.height / 2 - i.y - i.height / 2));
          }).toBeLessThanOrEqual(0.5);
        }
      };
      expect(await enhanced.isChecked()).toBe(false);
      await assertArtworkCentered();
      await enhanced.focus();
      await enhanced.press('Space');
      expect(await enhanced.isChecked()).toBe(true);
      expect(await page.locator('#form').evaluate(form => new FormData(form).get('enhanced'))).toBe('on');
      await expect.poll(() => thumb.evaluate(element => new DOMMatrix(getComputedStyle(element).transform).m41)).toBeGreaterThan(0);
      await page.locator('html').evaluate(html => { html.dir = 'rtl'; });
      await expect.poll(() => thumb.evaluate(element => new DOMMatrix(getComputedStyle(element).transform).m41)).toBeLessThan(0);
      await assertArtworkCentered();
      await page.locator('#form').evaluate(form => form.reset());
      expect(await enhanced.isChecked()).toBe(false);
      await page.locator('html').evaluate(html => { html.dir = 'ltr'; });
      // Thumb is vertically centered even when a theme makes the track taller.
      await enhanced.evaluate(input => {
        const host = input.parentElement;
        host.style.setProperty('--vf-switch-track-height', '40px');
        host.style.setProperty('--vf-switch-thumb-size', '16px');
      });
      const tall = await track.boundingBox();
      const dot = await thumb.boundingBox();
      expect(Math.abs((tall.y + tall.height / 2) - (dot.y + dot.height / 2))).toBeLessThanOrEqual(1);
      await assertArtworkCentered();
      await enhanced.evaluate(input => input.parentElement.remove());

    }

    await assertSwitchSizing({ page, control, expect, exhaustive: (process.env.VF_COMPONENT_PORT || 'web') === 'web' });
    const box = await control.boundingBox();
    // Test lock without relying on aria-disabled's automation restrictions.
    await control.evaluate(element => {
      element.setAttribute('aria-readonly', 'true');
      element.dataset.changeCount = '0';
      element.addEventListener('change', () => { element.dataset.changeCount = String(Number(element.dataset.changeCount) + 1); });
    });
    await control.focus();
    await control.press('Space');
    expect(await control.isChecked()).toBe(false);
    await control.evaluate(element => element.click());
    expect(await control.isChecked()).toBe(false);
    expect(await control.getAttribute('data-change-count')).toBe('0');
    await expect(control).toBeFocused();
    await control.evaluate(element => { element.removeAttribute('aria-readonly'); element.setAttribute('aria-busy', 'true'); });
    await control.press('Space');
    expect(await control.isChecked()).toBe(false);
    expect(await control.getAttribute('data-change-count')).toBe('0');
    await control.evaluate(element => element.removeAttribute('aria-busy'));
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(24);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(24);
    await control.click();
    expect(await control.isChecked()).toBe(true);
    expect(await page.locator('#form').evaluate((form) => new FormData(form).get('enabled'))).not.toBeNull();
    await page.locator('html').evaluate((html) => { html.dir = 'rtl'; });
    const painted = await control.evaluate(element => element.nextElementSibling?.hasAttribute('data-vf-switch-track') ?? false);
    const paintTarget = painted ? control.locator('xpath=following-sibling::*') : control;
    const paintThumb = painted ? paintTarget.locator('[data-vf-switch-thumb]') : control;
    await expect.poll(() => paintThumb.evaluate((element) => new DOMMatrix(getComputedStyle(element, element.hasAttribute('data-vf-switch-thumb') ? null : '::before').transform).m41)).toBeLessThan(0);

    await page.emulateMedia({ forcedColors: 'active' });
    expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
    const enabledChecked = await paintTarget.evaluate((element) => {
      const style = getComputedStyle(element);
      const thumb = element.querySelector('[data-vf-switch-thumb]');
      const thumbStyle = thumb ? getComputedStyle(thumb) : getComputedStyle(element, '::before');
      // WebKit may match forced-colors without exposing forced-color-adjust.
      // Compare actual rendered system colors rather than making a CSSOM
      // property binding a requirement for native Switch accessibility.
      const reference = document.createElement('span');
      reference.style.backgroundColor = 'Highlight';
      reference.style.color = 'HighlightText';
      document.body.append(reference);
      const referenceStyle = getComputedStyle(reference);
      const result = {
        background: style.backgroundColor,
        thumb: thumbStyle.backgroundColor,
        systemHighlight: referenceStyle.backgroundColor,
        systemHighlightText: referenceStyle.color,
        supportsForcedColorAdjust: CSS.supports('forced-color-adjust', 'none'),
        forcedColorAdjust: style.getPropertyValue('forced-color-adjust').trim(),
      };
      reference.remove();
      return result;
    });
    if (enabledChecked.supportsForcedColorAdjust) {
      expect(enabledChecked.forcedColorAdjust).toBe('none');
    }
    // Switching on forced colors also transitions the checked track from
    // its previous color. Wait for the actual system-color presentation rather
    // than sampling an intermediate animation frame.
    await expect.poll(() => paintTarget.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe(enabledChecked.systemHighlight);
    await expect.poll(() => paintThumb.evaluate((element) => getComputedStyle(element, element.hasAttribute('data-vf-switch-thumb') ? null : '::before').backgroundColor))
      .toBe(enabledChecked.systemHighlightText);
    await control.evaluate((element) => { element.disabled = true; });
    await expect(control).toBeDisabled();
    expect(await control.isChecked()).toBe(true);
    await expect.poll(() => paintTarget.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe(enabledChecked.background);
    const disabledChecked = await paintTarget.evaluate((element) => ({
      background: getComputedStyle(element).backgroundColor,
      border: getComputedStyle(element).borderTopColor,
      borderWidth: parseFloat(getComputedStyle(element).borderTopWidth),
      thumb: element.querySelector('[data-vf-switch-thumb]') ? getComputedStyle(element.querySelector('[data-vf-switch-thumb]')).backgroundColor : getComputedStyle(element, '::before').backgroundColor,
    }));
    expect(disabledChecked.background).not.toBe(enabledChecked.background);
    expect(disabledChecked.borderWidth).toBeGreaterThan(0);
    expect(disabledChecked.thumb).not.toBe('rgba(0, 0, 0, 0)');
  },
};
