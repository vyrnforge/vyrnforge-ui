import { test, expect } from '@playwright/test';

test('Bottom navigation destinations keep equal row geometry when current page changes', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/side-nav/');
  const playground = page.locator('[data-vf-docs-component-playground="SideNav"]');
  const nav = playground.getByRole('region', { name: 'SideNav preview' }).getByRole('navigation', { name: 'Workspace' });
  // Component Studio (#1627) exposes the same configuration through a preset.
  const preset = playground.getByRole('button', { name: 'Bottom navigation', exact: true });
  if (await preset.count()) await preset.click();
  else await playground.getByRole('radiogroup', { name: 'Layout', exact: true }).getByText('bottom', { exact: true }).click();
  await expect(nav).toHaveAttribute('data-vf-layout', 'bottom');
  await expect(playground.getByRole('region', { name: 'Generated React usage' })).toContainText('layout="bottom"');
  const measure = () => nav.getByRole('link').evaluateAll(links => links.map(link => {
    const box = link.getBoundingClientRect();
    const artwork = link.querySelector('[data-vf-side-nav-leading]').getBoundingClientRect();
    return { x: box.x, y: box.y, row: link.parentElement.getBoundingClientRect().y, width: box.width, height: box.height, iconY: artwork.y,
      margin: getComputedStyle(link.parentElement).marginBlockStart,
      iconWidth: artwork.width, iconHeight: artwork.height };
  }));
  for (const width of [1440, 480, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const mode of ['light', 'dark']) {
      const appearance = playground.getByRole('combobox', { name: 'Preview appearance' });
      if (await appearance.count()) await appearance.selectOption(mode);
      else await page.locator('#vf-react-theme').selectOption(mode);
      for (const dir of ['ltr', 'rtl']) {
        await page.locator('html').evaluate((root, direction) => { root.dir = direction; }, dir);
        await nav.getByRole('link', { name: 'Overview' }).click();
        const initial = await measure();
        expect(initial).toHaveLength(3);
        if (width === 1440) expect(new Set(initial.map(item => item.y)).size).toBe(1);
        for (const name of ['Overview', 'Projects', 'Settings']) {
          const destination = nav.getByRole('link', { name });
          await destination.click();
          await expect(destination).toHaveAttribute('aria-current', 'page');
          await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
          const boxes = await measure();
          for (const box of boxes) {
            expect(box.margin).toBe('0px');
            expect(box.height).toBeGreaterThanOrEqual(44);
            expect(Math.abs(box.iconWidth - boxes[0].iconWidth)).toBeLessThanOrEqual(1);
            expect(Math.abs(box.iconHeight - boxes[0].iconHeight)).toBeLessThanOrEqual(1);
            // A wrapped row may legitimately be taller; siblings in one row must align.
            for (const other of boxes.filter(item => Math.abs(item.row - box.row) <= 1)) {
              expect(Math.abs(box.width - other.width)).toBeLessThanOrEqual(1);
              expect(Math.abs(box.height - other.height)).toBeLessThanOrEqual(1);
              expect(Math.abs(box.y - other.y)).toBeLessThanOrEqual(1);
              expect(Math.abs(box.iconY - other.iconY)).toBeLessThanOrEqual(1);
            }
          }
          if (width === 1440) expect(boxes).toEqual(initial);
        }
      }
    }
  }
  await nav.screenshot({ path: testInfo.outputPath('bottom-navigation-equal-geometry-mobile.png'), animations: 'disabled' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.locator('html').evaluate(root => { root.dir = 'ltr'; });
  const appearance = playground.getByRole('combobox', { name: 'Preview appearance' });
  if (await appearance.count()) await appearance.selectOption('light');
  else await page.locator('#vf-react-theme').selectOption('light');
  await nav.screenshot({ path: testInfo.outputPath('bottom-navigation-equal-geometry-desktop.png'), animations: 'disabled' });
});


async function assertAlignedRows(nav) {
  const boxes = await nav.getByRole('link').evaluateAll(links => links.map(link => {
    const item = link.parentElement.getBoundingClientRect();
    const rect = link.getBoundingClientRect();
    const icon = link.querySelector('[data-vf-side-nav-leading]').getBoundingClientRect();
    const label = link.querySelector('[data-vf-side-nav-label]').getBoundingClientRect();
    return { row: item.y, y: rect.y, width: rect.width, height: rect.height, iconY: icon.y, iconWidth: icon.width, iconHeight: icon.height, labelHeight: label.height, margin: getComputedStyle(link.parentElement).marginBlockStart };
  }));
  expect(boxes.length).toBeGreaterThanOrEqual(3);
  for (const box of boxes) {
    expect(box.margin).toBe('0px');
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.iconWidth).toBeCloseTo(24, 0);
    expect(box.iconHeight).toBeCloseTo(24, 0);
    for (const other of boxes.filter(other => Math.abs(other.row - box.row) < 1)) {
      for (const key of ['y', 'width', 'height', 'iconY']) expect(Math.abs(box[key] - other[key])).toBeLessThanOrEqual(1);
    }
  }
  expect(await nav.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  return boxes;
}

test('Theme Studio bottom navigation keeps row and icon alignment under real navigation token overrides', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/foundations/theme-builder/');
  const studio = page.locator('[data-vf-docs-theme-builder]');
  await studio.getByRole('navigation', { name: 'Customize theme' }).getByRole('button', { name: 'Components', exact: true }).click();
  await studio.getByLabel('Component', { exact: true }).selectOption('SideNav');
  for (const theme of ['Light', 'Dark']) {
    // Theme Studio deliberately stores independent overrides for each appearance.
    await studio.getByRole('radiogroup', { name: 'Builder editing appearance' }).getByRole('radio', { name: theme, exact: true }).check();
    for (const [property, value] of [['navigation-font-size', '1.25rem'], ['navigation-current-font-weight', '800'], ['navigation-icon-size', '1.5rem']]) {
      await studio.getByLabel('Component theme property').selectOption(property);
      await studio.getByLabel('Component property value').fill(value);
      await studio.getByRole('button', { name: 'Apply property' }).click();
    }
    await studio.getByRole('radiogroup', { name: 'Preview appearance' }).getByRole('radio', { name: theme, exact: true }).check();
    const preview = studio.locator('[data-vf-docs-theme-preview="' + theme.toLowerCase() + '"]');
    const nav = preview.getByRole('navigation', { name: 'Workspace sections' });
    const toggle = preview.getByRole('checkbox', { name: 'Bottom navigation' });
    if (!(await toggle.isChecked())) await toggle.check();
    await expect(nav).toHaveAttribute('data-vf-layout', 'bottom');
    await expect(nav.getByRole('link', { name: 'Overview' })).toHaveCSS('font-size', '20px');
    for (const dir of ['LTR', 'RTL']) {
      await studio.getByRole('radiogroup', { name: 'Preview direction' }).getByRole('radio', { name: dir }).check();
      for (const width of ['Flexible', '320px']) {
        await studio.getByRole('radiogroup', { name: 'Preview viewport' }).getByRole('radio', { name: width, exact: true }).check();
        for (const name of ['Overview', 'Projects', 'Settings']) {
          const link = nav.getByRole('link', { name });
          await link.click();
          await expect(link).toHaveAttribute('aria-current', 'page');
          await expect(link).toHaveCSS('font-weight', '800');
          await assertAlignedRows(nav);
        }
      }
    }
    const path = testInfo.outputPath('theme-studio-bottom-' + theme.toLowerCase() + '.png');
    await nav.screenshot({ path, animations: 'disabled' });
    await testInfo.attach('theme-studio-bottom-' + theme.toLowerCase(), { path, contentType: 'image/png' });
  }
});

test('Native documentation bottom-navigation preview is insulated from prose spacing', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/native-web/components/side-nav/');
  const nav = page.getByRole('navigation', { name: 'Mobile destinations' });
  await expect(nav).toBeVisible();
  await nav.evaluate(node => {
    node.style.setProperty('--vf-navigation-font-size', '1.25rem');
    node.style.setProperty('--vf-navigation-current-font-weight', '800');
    node.style.setProperty('--vf-navigation-icon-size', '1.5rem');
    node.querySelectorAll('[data-vf-side-nav-label]')[1].textContent = 'Project management';
  });
  for (const width of [1440, 480, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const theme of ['light', 'dark']) {
      await page.locator('html').evaluate((root, value) => root.setAttribute('data-vf-theme', value), theme);
      for (const dir of ['ltr', 'rtl']) {
        await page.locator('html').evaluate((root, direction) => { root.dir = direction; }, dir);
        await nav.getByRole('link').evaluateAll(links => links.forEach((link, index) => {
          if (index === 1) link.setAttribute('aria-current', 'page');
          else link.removeAttribute('aria-current');
        }));
        await assertAlignedRows(nav);
      }
    }
  }
  const path = testInfo.outputPath('native-docs-bottom-wrapped.png');
  await nav.screenshot({ path, animations: 'disabled' });
  await testInfo.attach('native-docs-bottom-wrapped', { path, contentType: 'image/png' });
});
