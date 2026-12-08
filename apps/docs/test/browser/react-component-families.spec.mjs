import { test, expect } from '@playwright/test';
import { compileFrameworkDocumentation } from '../../../../tooling/docs/framework-documentation.mjs';

test('Button family discovery uses real React guides and preserves distinct API references', async ({ page }) => {
  const routes = ['components/button/', 'components/toggle-button/', 'patterns/button-group/', 'components/toggle-group/', 'components/split-button/'];
  for (const route of routes) {
    await page.goto('/next/react/' + route);
    if (route === 'components/button/') await page.getByRole('tab', { name: 'Usage', exact: true }).click();
    const family = page.getByRole('navigation', { name: 'Button family' });
    await expect(family).toBeVisible();
    await expect(family.getByRole('listitem')).toHaveCount(5);
    await expect(family.getByRole('link')).toHaveCount(4);
    await expect(family.getByText(/\(current\)/)).toHaveCount(1);
    const hrefs = await family.getByRole('link').evaluateAll(links => links.map(link => link.href));
    for (const target of routes.filter(target => target !== route)) {
      expect(hrefs.some(href => new URL(href).pathname.endsWith('/next/react/' + target))).toBe(true);
    }
  }
  await page.goto('/next/react/components/button/');
  await page.getByRole('tab', { name: 'Usage', exact: true }).click();
  const toggleLink = page.getByRole('navigation', { name: 'Button family' }).locator('a[href="../toggle-button/"]');
  await expect(toggleLink).toHaveAccessibleName(/^Explore Toggle ?Button$/i);
  await toggleLink.focus();
  await expect(toggleLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/components\/toggle-button\/$/);
});

test('Button family Studio switches actual component adapters and pattern examples', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/button/');
  const studio = page.locator('[data-vf-docs-family-studio]');
  const choices = studio.getByRole('group', { name: 'Button capability', exact: true });
  const choice = unit => choices.locator('[data-vf-docs-capability="' + unit + '"]');
  const choose = async unit => {
    await choice(unit).click();
    await expect(choice(unit)).toHaveAttribute('aria-pressed', 'true');
    await expect(choices.locator('[aria-pressed="true"]')).toHaveCount(1);
  };
  await expect(choice('component:button')).toBeEnabled();
  await expect(choice('component:button')).toHaveAttribute('aria-pressed', 'true');
  await expect(choices.getByRole('button')).toHaveCount(5);
  await choice('component:toggle-button').focus();
  await page.keyboard.press('Enter');
  await expect(choice('component:toggle-button')).toBeFocused();
  await expect(choice('component:toggle-button')).toHaveAttribute('aria-pressed', 'true');
  for (const id of ['toggle-button', 'toggle-group', 'split-button', 'button']) {
    await choose('component:' + id);
    await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveCount(1);
    await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveAttribute('data-vf-docs-has-measurement', '');
    await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/' + id);
  }
  await choose('component:split-button');
  await choices.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('button-family-split-desktop.png') });
  await expect(studio.locator('[data-vf-docs-component-measurements="component:split-button"]')).toBeVisible();
  await studio.getByRole('button', { name: 'Inspect measurements', exact: true }).click();
  await studio.locator('.vf-docs-measurement-frame').screenshot({ path: testInfo.outputPath('button-family-split-measurement-desktop.png') });
  await choose('pattern:button-group');
  await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveCount(0);
  await expect(studio.getByLabel('Pattern example')).toBeEnabled();
  await studio.getByLabel('Pattern example').selectOption('button-group/vertical');
  await expect(studio.locator('[data-vf-docs-family-pattern-example]')).toHaveAttribute('data-vf-docs-family-pattern-example', 'button-group/vertical');
  await expect(studio.locator('iframe')).toHaveAttribute('src', /examples\/button-group\/vertical\//);
  await studio.getByText('View checked-in React source', { exact: true }).click();
  await expect(studio.locator('pre')).toContainText('@vyrnforge/react/button');
  await page.setViewportSize({ width: 320, height: 900 });
  await choose('component:toggle-button');
  await choices.scrollIntoViewIfNeeded();
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/toggle-button');
  await page.screenshot({ path: testInfo.outputPath('button-family-toggle-mobile.png') });
  await expect(studio.locator('[data-vf-docs-component-measurements="component:toggle-button"]')).toBeVisible();
  await studio.getByRole('button', { name: 'Inspect measurements', exact: true }).click();
  await studio.locator('.vf-docs-measurement-frame').screenshot({ path: testInfo.outputPath('button-family-toggle-measurement-mobile.png') });
});

test('React primary family navigation retains deep links and distinct API links', async ({ page }) => {
  await page.goto('/next/react/components/button/');
  const nav = page.getByRole('navigation', { name: 'Documentation', exact: true });
  await expect(nav.getByRole('link', { name: 'Button', exact: true })).toHaveAttribute('aria-current', 'page');
  for (const id of ['toggle-button', 'toggle-group', 'split-button']) {
    await expect(nav.locator('a[href="../' + id + '/"]')).toHaveCount(0);
    await expect(nav.locator('a[href="../../api/components/' + id + '/"]')).toBeVisible();
  }
  await expect(nav.locator('a[href="../../patterns/button-group/"]')).toHaveCount(0);
  await page.goto('/next/react/components/toggle-group/');
  await expect(nav.locator('a[aria-current="page"]')).toHaveText('Toggle Group');
  await expect(nav.getByRole('link', { name: 'Button', exact: true })).toHaveAttribute('href', '../button/');
  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('toggle group');
  await expect(page.locator('[data-vf-docs-react-results]').getByRole('link', { name: 'ToggleGroup', exact: true })).toBeVisible();
});

test('Dialog and anchored overlay families reuse the real specialized Studios', async ({ page }, testInfo) => {
  for (const family of [
    { root: 'dialog', label: 'Dialog', members: ['dialog', 'alert-dialog', 'drawer', 'backdrop'] },
    { root: 'popover', label: 'Anchored overlay', members: ['popover', 'tooltip', 'preview-card'] },
  ]) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/next/react/components/' + family.root + '/');
    const studio = page.locator('[data-vf-docs-family-studio]');
    const select = studio.getByLabel(family.label + ' capability', { exact: true });
    await expect(select).toBeEnabled();
    await expect(select.locator('option')).toHaveCount(family.members.length);
    await expect(select).toHaveValue('component:' + family.root);
    for (const id of family.members) {
      await select.selectOption('component:' + id);
      await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveCount(1);
      await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveAttribute('data-vf-docs-has-measurement', '');
      await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/' + id);
      if (id !== family.root) {
        await expect(studio.locator('a[href="../' + id + '/"]')).toBeVisible();
      }
    }
    await select.scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath(family.root + '-family-desktop.png') });
    await studio.locator('.vf-docs-measurement-frame').screenshot({ path: testInfo.outputPath(family.root + '-family-specimen-desktop.png') });
    await page.setViewportSize({ width: 320, height: 900 });
    await select.selectOption('component:' + family.root);
    await select.scrollIntoViewIfNeeded();
    await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/' + family.root);
    const bounds = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    expect(bounds.scroll).toBeLessThanOrEqual(bounds.client + 1);
    await page.screenshot({ path: testInfo.outputPath(family.root + '-family-mobile.png') });
    await studio.locator('.vf-docs-measurement-frame').screenshot({ path: testInfo.outputPath(family.root + '-family-specimen-mobile.png') });
  }
});

test('Input family reuses native and specialized field Studios without changing selection APIs', async ({ page }, testInfo) => {
  const ids = ['input', 'textarea', 'text-field', 'password-field', 'search-field', 'number-field', 'otp-field'];
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/input/');
  const studio = page.locator('[data-vf-docs-family-studio]');
  const select = studio.getByLabel('Input and field capability', { exact: true });
  await expect(select).toBeEnabled();
  await expect(select).toHaveValue('component:input');
  await expect(select.locator('option')).toHaveCount(ids.length);
  for (const id of ids) {
    await select.selectOption('component:' + id);
    await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveCount(1);
    await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveAttribute('data-vf-docs-has-measurement', '');
    await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/' + id);
    if (id !== 'input') await expect(studio.locator('a[href="../' + id + '/"]')).toBeVisible();
  }
  await select.selectOption('component:password-field');
  await select.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('input-family-desktop.png') });
  await studio.locator('.vf-docs-measurement-frame').screenshot({ path: testInfo.outputPath('input-family-password-specimen.png') });
  await page.setViewportSize({ width: 320, height: 900 });
  await select.selectOption('component:text-field');
  await select.scrollIntoViewIfNeeded();
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/text-field');
  const bounds = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(bounds.scroll).toBeLessThanOrEqual(bounds.client + 1);
  await page.screenshot({ path: testInfo.outputPath('input-family-mobile.png') });
  await studio.locator('.vf-docs-measurement-frame').screenshot({ path: testInfo.outputPath('input-family-text-field-specimen.png') });
  await page.goto('/next/react/components/password-field/');
  await expect(page.locator('[data-vf-docs-family-studio]')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Input and field family', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Documentation', exact: true }).locator('a[aria-current="page"]')).toHaveText('Password Field');
});

test('Collection selection family preserves real native, popup, editable and in-place Studios', async ({ page }, testInfo) => {
  const ids = ['native-select', 'select', 'combobox', 'multi-select', 'listbox'];
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/native-select/');
  const studio = page.locator('[data-vf-docs-family-studio]');
  const choice = studio.getByLabel('Collection selection capability', { exact: true });
  await expect(choice).toBeEnabled();
  await expect(choice).toHaveValue('component:native-select');
  await expect(choice.locator('option')).toHaveCount(ids.length);
  for (const id of ids) {
    await choice.selectOption('component:' + id);
    await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveCount(1);
    await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveAttribute('data-vf-docs-has-measurement', '');
    await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/' + id);
    if (id !== 'native-select') await expect(studio.locator('a[href="../' + id + '/"]')).toBeVisible();
  }
  await choice.selectOption('component:combobox');
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('Autocomplete');
  await choice.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('collection-family-autocomplete-desktop.png') });
  await studio.locator('.vf-docs-measurement-frame').screenshot({ path: testInfo.outputPath('collection-family-autocomplete-specimen.png') });
  await page.setViewportSize({ width: 320, height: 900 });
  await choice.selectOption('component:listbox');
  await choice.scrollIntoViewIfNeeded();
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/listbox');
  const bounds = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(bounds.scroll).toBeLessThanOrEqual(bounds.client + 1);
  await page.screenshot({ path: testInfo.outputPath('collection-family-listbox-mobile.png') });
  await studio.locator('.vf-docs-measurement-frame').screenshot({ path: testInfo.outputPath('collection-family-listbox-specimen.png') });
  await page.goto('/next/react/components/combobox/');
  await expect(page.locator('[data-vf-docs-family-studio]')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Collection selection family', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Selection and customization' })).toBeVisible();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Documentation', exact: true }).locator('a[aria-current="page"]')).toHaveAttribute('href', './');
});

test('Choice controls family retains real native controls and executable group patterns', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/checkbox/');
  const studio = page.locator('[data-vf-docs-family-studio]');
  const choice = studio.getByLabel('Choice controls capability', { exact: true });
  await expect(choice).toBeEnabled();
  await expect(choice.locator('option')).toHaveCount(6);
  for (const id of ['checkbox', 'radio', 'switch', 'segmented-control']) {
    await choice.selectOption('component:' + id);
    await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveAttribute('data-vf-docs-has-measurement', '');
    await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/' + id);
    await studio.locator('.vf-docs-measurement-frame').screenshot({ path: testInfo.outputPath('choice-' + id + '-desktop.png') });
  }
  for (const id of ['checkbox-group', 'radio-group']) {
    await choice.selectOption('pattern:' + id);
    await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveCount(0);
    await expect(studio.getByLabel('Pattern example', { exact: true })).toBeEnabled();
    await expect(studio.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts allow-forms');
    await expect(studio.frameLocator('iframe').locator('input[type="radio"], input[type="checkbox"]').first()).toBeVisible();
    await studio.locator('iframe').screenshot({ path: testInfo.outputPath(id + '-desktop.png') });
  }
  await page.setViewportSize({ width: 320, height: 900 });
  await choice.selectOption('component:switch');
  await choice.scrollIntoViewIfNeeded();
  const bounds = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(bounds.scroll).toBeLessThanOrEqual(bounds.client + 1);
  await page.screenshot({ path: testInfo.outputPath('choice-family-mobile.png') });
  await studio.locator('.vf-docs-measurement-frame').screenshot({ path: testInfo.outputPath('choice-switch-mobile.png') });
  await page.goto('/next/react/components/radio/');
  await expect(page.locator('[data-vf-docs-family-studio]')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Choice controls family', exact: true })).toBeVisible();
});

test('Range and rating family is loaded from the same Studio model without a dedicated guide renderer', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/slider/');
  const studio = page.locator('[data-vf-docs-family-studio]');
  const capability = studio.getByLabel('Range and rating capability', { exact: true });
  await expect(capability).toBeEnabled();
  await expect(capability.locator('option')).toHaveCount(3);
  for (const id of ['slider','range-slider','rating']) {
    await capability.selectOption('component:' + id);
    await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveCount(1);
    await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/' + id);
    await studio.locator('.vf-docs-measurement-frame').screenshot({ path: testInfo.outputPath('metadata-' + id + '.png') });
  }
  await page.goto('/next/react/components/rating/');
  await expect(page.locator('[data-vf-docs-family-studio]')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Range and rating family', exact: true })).toBeVisible();
});

test('Remaining family Studios are driven by existing real recipes and focused guides', async ({ page }, testInfo) => {
  test.setTimeout(180_000);
  const model = compileFrameworkDocumentation('react');
  for (const id of ["menus-toolbar","file-selection","disclosure","destination-navigation","feedback","loading-progress","tags-indicators","layout","media-identity","typography"]) {
    const family = model.componentFamilies.find(entry => entry.id === id);
    const canonical = family.members.find(member => member.unit === family.canonical);
    await page.goto('/next/react/' + canonical.route);
    const studio = page.locator('[data-vf-docs-family-studio]');
    const chooser = studio.getByRole('combobox', { name: family.label.replace(/ family$/, '') + ' capability' });
    await expect(chooser, id).toBeEnabled();
    const expected = family.members.filter(member => member.pageKind === 'showcase');
    await expect(chooser.locator('option')).toHaveCount(expected.length);
    await expect(chooser).toHaveValue(family.canonical);
    const guidance = page.getByRole('navigation', { name: family.label, exact: true });
    await expect(guidance.getByRole('listitem')).toHaveCount(family.members.length);
    for (const member of expected) {
      await chooser.selectOption(member.unit);
      const owner = model.publicCatalog.find(unit => unit.kind + ':' + unit.id === member.unit);
      if (owner.studio.configuration) {
        const playground = studio.locator('[data-vf-docs-component-playground]');
        await expect(playground).toHaveCount(1);
        await expect(playground.getByRole('region', { name: 'Generated React usage' })).toContainText(owner.publicEntrypoints[0]);
      } else {
        await expect(studio.locator('[data-vf-docs-family-pattern-example] iframe')).toBeVisible();
      }
    }
    await chooser.selectOption(family.canonical);
    await chooser.scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath(id + '-family-desktop.png') });
    await page.setViewportSize({width:320,height:900});
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await page.setViewportSize({width:1440,height:1000});
  }
});
