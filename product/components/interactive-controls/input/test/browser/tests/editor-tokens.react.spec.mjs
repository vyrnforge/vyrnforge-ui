import { test, expect } from '@playwright/test';

test('typed React editor tokens reach every native Input mode and specialized editor', async ({ page }) => {
  await page.goto('/components/input/react-token-audit.html');
  const modes = ['text', 'email', 'password', 'search', 'tel', 'url', 'number', 'date', 'time', 'datetime-local', 'month', 'week', 'color'];
  for (const scope of ['central', 'local']) {
    const root = page.locator('#' + scope);
    const names = [...modes, 'textarea', 'special-number', 'special-password', 'special-search', 'special-color', 'special-otp', 'special-combo', 'select', 'file'];
    for (const name of names) {
      const input = root.locator('[data-token-audit="' + name + '"]');
      await expect(input, name).toHaveCSS('border-top-left-radius', '11px');
      await expect(input, name).toHaveCSS('background-color', 'rgb(242, 243, 244)');
      await expect(input, name).toHaveCSS('border-top-color', 'rgb(35, 69, 103)');
      await expect(input, name).toHaveCSS('font-size', '18px');
    }
    for (const name of [...modes.map(type => 'field-' + type), 'auto']) {
      const input = root.locator('[data-token-audit="' + name + '"]');
      const shell = root.locator('[data-vf-text-field-control]').filter({ has: page.locator('[data-token-audit="' + name + '"]') });
      await expect(shell, name).toHaveCSS('border-top-left-radius', '11px');
      await expect(shell, name).toHaveCSS('background-color', 'rgb(242, 243, 244)');
      await expect(input, name).toHaveCSS('font-size', '18px');
    }
    await expect(root.locator('[data-token-audit="instance"]')).toHaveCSS('font-size', '20px');
    const placeholder = await root.locator('[data-token-audit="text"]').evaluate(el => getComputedStyle(el, '::placeholder').fontSize);
    expect(placeholder).toBe('14px');
  }
  await expect(page.locator('[data-token-audit="outside"]')).not.toHaveCSS('border-top-left-radius', '11px');
});

test('native editors and buttons compose at shared comfortable and compact sizes', async ({ page }, testInfo) => {
  await page.goto('/components/input/react-token-audit.html');
  for (const density of ['comfortable', 'compact']) {
    const root = page.locator('[data-geometry="' + density + '"]');
    for (const [size, height, inset] of [
      ['auto', density === 'compact' ? 32 : 40, density === 'compact' ? 8 : 12],
      ['sm', 32, 8],
      ['md', 40, 12],
      ['lg', 48, 16],
    ]) {
      const row = root.locator('[data-geometry-size="' + size + '"]');
      for (const editor of [row.locator('[data-vf-input]').first(), row.locator('[data-vf-native-select]')]) {
        await expect(editor).toHaveCSS('min-height', height + 'px');
        await expect(editor).toHaveCSS('padding-inline-start', inset + 'px');
        expect((await editor.boundingBox()).height).toBeCloseTo(height, 0);
      }
      for (const [surface, editor] of [
        [row.locator('[data-vf-text-field-control]'), row.locator('[data-vf-text-field-value]')],
        [row.locator('[data-vf-select-control]'), row.locator('[data-vf-select-trigger]')],
      ]) {
        await expect(editor).toHaveCSS('padding-inline-start', inset + 'px');
        expect((await surface.boundingBox()).height).toBeCloseTo(height, 0);
      }
      const button = row.getByRole('button', { name: 'Apply' });
      if (size === 'auto') expect((await button.boundingBox()).height).toBeCloseTo(height, 0);
    }
    const popups = root.locator('[data-vf-select-content]');
    await expect(popups).toHaveCount(4);
    for (const popup of await popups.all()) {
      await expect(popup).toBeHidden();
      await expect(popup).toHaveCSS('display', 'none');
    }
    const trigger = root.locator('[data-geometry-size="md"] [data-vf-select-trigger]');
    const popup = root.locator('[data-geometry-size="md"] [data-vf-select-content]');
    await trigger.click();
    await expect(popup).toBeVisible();
    await expect(popup).toHaveCSS('display', 'grid');
    await page.keyboard.press('Escape');
    await expect(popup).toBeHidden();
    await root.screenshot({ path: testInfo.outputPath('control-geometry-' + density + '.png'), animations: 'disabled' });
    const native = root.locator('[data-geometry-size="sm"] [data-vf-native-select]');
    await native.focus();
    await expect(native).toBeFocused();
  }
  await page.setViewportSize({ width: 320, height: 900 });
  const compact = page.locator('[data-geometry="compact"]');
  await compact.evaluate(el => { el.dir = 'rtl'; el.setAttribute('data-vf-theme', 'dark'); });
  await expect(compact.locator('[data-geometry-size="auto"] [data-vf-native-select]')).toHaveCSS('padding-inline-start', '8px');
  await compact.screenshot({ path: testInfo.outputPath('control-geometry-compact-rtl-dark.png'), animations: 'disabled' });
});


test('QA only: inspect native editor intrinsic geometry across densities', async ({ page }) => {
  await page.goto('/components/input/react-token-audit.html');
  await expect(page.locator('[data-geometry-size="auto"] [data-vf-native-select]').first()).toBeVisible();
  const results = await page.locator('[data-geometry]').evaluateAll((roots) => roots.flatMap(root => Array.from(root.querySelectorAll('[data-geometry-size]')).map(row => ({
    density: root.dataset.geometry,
    size: row.dataset.geometrySize,
    controls: Array.from(row.querySelectorAll('[data-vf-input], [data-vf-native-select], [data-vf-text-field-control], [data-vf-select-control], [data-vf-button]')).map(el => {
      const measure = () => { const s=getComputedStyle(el);return { height: el.getBoundingClientRect().height, minHeight:s.minHeight, paddingTop:s.paddingTop,paddingBottom:s.paddingBottom,lineHeight:s.lineHeight,fontSize:s.fontSize,appearance:s.appearance,boxSizing:s.boxSizing,display:s.display }; };
      const before=measure();
      const saved=el.getAttribute('style');
      el.style.paddingBlock='0px';
      const noPadding=measure();
      if(saved===null)el.removeAttribute('style');else el.setAttribute('style',saved);
      return {tag:el.tagName,name:el.getAttribute('aria-label'),before,noPadding};
    })
  }))));
  console.log('EDITOR-GEOMETRY ' + JSON.stringify(results));
});
