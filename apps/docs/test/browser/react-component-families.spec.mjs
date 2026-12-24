import { test, expect } from '@playwright/test';

test('Button family Studio switches actual component and composition recipes', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/button/');
  const studio = page.locator('[data-vf-docs-family-studio]');
  const choices = studio.getByRole('group', { name: 'Button capability', exact: true });
  const choice = unit => choices.locator('[data-vf-docs-capability="' + unit + '"]');
  const choose = async unit => {
    await choice(unit).click();
    await expect(choice(unit)).toHaveAttribute('aria-pressed', 'true');
    await expect(choices.locator('[aria-pressed="true"]')).toHaveCount(1);
    await expect(studio.getByRole('link', { name: /Read the focused guide for|Open guide/i })).toHaveCount(0);
    await expect(studio.locator('[data-vf-docs-preview-header]')).toHaveCount(1);
    await expect(studio.locator('[data-vf-docs-preview-panel]')).toHaveCount(1);
    await expect(studio.getByRole('radiogroup', { name: 'Quick preview width' })).toHaveCount(1);
    await expect(studio.getByRole('combobox', { name: 'Quick preview appearance' })).toHaveCount(1);
  };
  await expect(choice('component:button')).toBeEnabled();
  await expect(studio).toHaveAttribute('data-vf-docs-family-rail', '');
  await expect(choice('component:button')).toHaveAttribute('aria-pressed', 'true');
  await expect(choice('component:button')).toHaveAccessibleName('Button');
  await expect(choice('component:button')).toHaveAccessibleDescription(/\S+/);
  await expect(choices.locator('[data-vf-action-leading] svg')).toHaveCount(await choices.getByRole('button').count());
  const fab = choices.getByRole('button', { name: 'FAB', exact: true });
  await fab.click();
  await expect(fab).toHaveAttribute('aria-pressed', 'true');
  await expect(choice('component:button')).toHaveAttribute('aria-pressed', 'false');
  await expect(studio.locator('[data-vf-fab]')).toBeVisible();
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('Fab');
  await expect(studio.getByRole('radiogroup', { name: 'Presentation', exact: true })).toHaveCount(0);
  const fabSize = studio.getByRole('radiogroup', { name: 'Size', exact: true });
  await expect(fabSize.getByRole('radio')).toHaveCount(3);
  await fabSize.getByRole('radio', { name: 'Large (lg)' }).check();
  await expect(studio.locator('[data-vf-fab]')).toHaveCSS('height', '64px');
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('size="lg"');
  const fabType = studio.getByRole('combobox', { name: 'Native type' });
  await expect(fabType).toHaveValue('button');
  await fabType.selectOption('reset');
  await expect(studio.locator('[data-vf-fab]')).toHaveAttribute('type','reset');
  const formValue = studio.getByRole('textbox',{name:'Form value'});
  await formValue.fill('Edited FAB form');
  await studio.locator('[data-vf-fab]').click();
  await expect(formValue).toHaveValue('Example');
  await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('type="reset"');
  await fabType.selectOption('button');
  await expect(formValue).toHaveCount(0);
  await expect(studio.getByRole('radiogroup', { name: 'FAB shape' })).toBeVisible();
  const fabUsage = studio.getByRole('region', { name: 'Generated React usage' });
  await expect(fabUsage).not.toContainText('elevation=');
  await studio.getByRole('button', { name: /^Elevation/ }).click();
  await page.getByRole('listbox', { name: 'Elevation' }).getByRole('option', { name: 'None', exact: true }).click();
  await expect(fabUsage).toContainText('elevation="none"');
  await expect(studio.locator('[data-vf-fab]')).toHaveCSS('box-shadow', 'none');
  await expect(studio.getByRole('combobox', { name: 'Property group' })).toHaveCount(0);
  await expect(studio.getByRole('textbox', { name: 'Placement offset' })).toBeVisible();
  await studio.getByRole('button', { name: 'Reset playground' }).click();
  await expect(fab).toHaveAttribute('aria-pressed', 'true');
  await expect(studio.locator('[data-vf-fab]')).toBeVisible();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('button-family-fab-direct-desktop.png') });
  await choice('component:button').click();
  await expect(choice('component:button')).toHaveAttribute('aria-pressed', 'true');
  await expect(studio.locator('[data-vf-fab]')).toHaveCount(0);
  await expect(choice('component:button')).toHaveAccessibleDescription(/Immediate actions/);
  const rail = studio.locator('.vf-docs-family-rail');
  await expect(rail).toBeVisible();
  await page.setViewportSize({ width: 1600, height: 1000 });
  await expect(studio).toHaveCSS('display', 'grid');
  const [railBox, canvasBox] = await Promise.all([
    rail.boundingBox(),
    studio.locator('[data-vf-docs-component-playground]').boundingBox(),
  ]);
  expect(railBox && canvasBox).toBeTruthy();
  expect(canvasBox.y).toBeGreaterThanOrEqual(railBox.y + railBox.height - 1);
  const size = studio.locator('[data-vf-docs-measurement-size]');
  await expect(size).toBeVisible();
  await expect(size).toHaveText(/\d+(\.\d+)? × \d+(\.\d+)? CSS px/);
  const quick = studio.getByRole('region', { name: 'Properties', exact: true });
  const disabled = quick.getByRole('switch', { name: 'Disabled', exact: true });
  const loading = quick.getByRole('switch', { name: 'Loading', exact: true });
  const specimen = studio.getByRole('region', { name: 'Button preview' }).getByRole('button', { name: 'Save changes', exact: true });
  const settings = studio.getByRole('button', { name: 'Preview environment settings', exact: true });
  await settings.click();
  const environment = studio.getByRole('dialog', { name: 'Preview environment settings', exact: true });
  await expect(environment).toBeVisible();
  await environment.getByRole('combobox', { name: 'Preview density' }).selectOption('compact');
  await page.keyboard.press('Escape');
  await expect(environment).toBeHidden();
  await expect(studio.locator('.vf-docs-studio-viewport')).toHaveAttribute('data-vf-density', 'compact');
  await studio.getByRole('button', { name: 'Reset preview environment' }).click();
  await expect(studio.locator('.vf-docs-studio-viewport')).not.toHaveAttribute('data-vf-density', 'compact');
  await loading.focus();
  await page.keyboard.press('Space');
  await expect(loading).toBeChecked();
  await expect(specimen).toHaveAttribute('aria-busy', 'true');
  await loading.press('Space');
  await expect(loading).not.toBeChecked();
  await disabled.focus();
  await page.keyboard.press('Space');
  await expect(specimen).toBeDisabled();
  await expect(disabled).toBeChecked();
  await disabled.press('Space');
  await expect(specimen).toBeEnabled();
  await studio.getByRole('button', { name: 'Reset playground' }).click();
  const beforeFocus = await studio.boundingBox();
  await page.getByRole('button', { name: 'Focus mode', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Documentation', exact: true })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Show navigation' })).toBeFocused();
  await expect.poll(async () => (await studio.boundingBox())?.width ?? 0).toBeGreaterThan(beforeFocus.width);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('button-family-focus-desktop.png') });
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.getByRole('heading', { name: 'Quick start', exact: true })).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(specimen).toBeInViewport();
  const usage = studio.getByRole('region', { name: 'Generated React usage' });
  await expect(usage).toBeInViewport();
  await expect.poll(() => usage.evaluate(node => node.getBoundingClientRect().top)).toBeLessThan(820);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('button-family-reference-size-desktop.png') });
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.getByRole('button', { name: 'Show navigation' }).click();
  await expect(page.getByRole('navigation', { name: 'Documentation', exact: true })).toBeVisible();
  await studio.scrollIntoViewIfNeeded();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('button-family-rail-desktop.png') });
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({ path: testInfo.outputPath('button-family-rail-workspace.png') });
  const headerTools = page.locator('.vf-docs-workspace-header-tools');
  await headerTools.locator(':scope > summary').click();
  const theme = page.getByLabel('Theme', { exact: true });
  await theme.selectOption('dark');
  await headerTools.locator(':scope > summary').click();
  await expect(page.locator('html')).toHaveAttribute('data-vf-theme', 'dark');
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  const rtlRail = await rail.boundingBox(), rtlCanvas = await studio.locator('[data-vf-docs-component-playground]').boundingBox();
  expect(rtlRail && rtlCanvas).toBeTruthy();
  expect(rtlCanvas.y).toBeGreaterThanOrEqual(rtlRail.y + rtlRail.height - 1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({ path: testInfo.outputPath('button-family-rail-dark-rtl.png') });
  await headerTools.locator(':scope > summary').click();
  await theme.selectOption('light');
  await headerTools.locator(':scope > summary').click();
  await page.evaluate(() => { document.documentElement.dir = 'ltr'; });
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await studio.scrollIntoViewIfNeeded();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('button-family-rail-tablet.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(specimen).toBeInViewport();
  await expect.poll(() => specimen.evaluate(node => node.getBoundingClientRect().bottom)).toBeLessThanOrEqual(844);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('button-family-reference-size-mobile.png'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  expect(await choices.getByRole('button').count()).toBeGreaterThan(1);
  await choice('component:toggle-button').focus();
  await page.keyboard.press('Enter');
  await expect(choice('component:toggle-button')).toBeFocused();
  await expect(choice('component:toggle-button')).toHaveAttribute('aria-pressed', 'true');
  for (const id of ['toggle-button', 'split-button']) {
    await choose('component:' + id);
    await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveCount(1);
    await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveAttribute('data-vf-docs-has-measurement', '');
    await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/' + id);
  }
  await choose('component:split-button');
  await choices.scrollIntoViewIfNeeded();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('button-family-split-desktop.png') });
  await expect(studio.locator('[data-vf-docs-component-measurements="component:split-button"]')).toBeVisible();
  const splitProperties = studio.getByRole('region', { name: 'Properties', exact: true });
  const splitPreview = studio.getByRole('region', { name: 'Split Button preview' });
  await expect(studio.getByRole('region', { name: 'Preview controls' })).toHaveCount(0);
  await splitProperties.getByRole('switch', { name: 'Disable primary action' }).click();
  await expect(splitPreview.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
  await expect(splitPreview.getByRole('button', { name: 'More save options' })).toBeEnabled();
  await splitProperties.getByRole('switch', { name: 'Disable menu trigger' }).click();
  await expect(splitPreview.getByRole('button', { name: 'More save options' })).toBeDisabled();
  await studio.getByRole('button', { name: 'Reset playground' }).click();
  await expect(splitPreview.getByRole('button', { name: 'Save', exact: true })).toBeEnabled();
  await expect(splitPreview.getByRole('button', { name: 'More save options' })).toBeEnabled();
  await expect(splitPreview.getByRole('status')).toBeEmpty();
  await splitPreview.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(splitPreview.getByRole('status')).toHaveText('Save');
  await studio.getByRole('tab', { name: 'Events', exact: true }).click();
  await expect(studio.getByRole('table', { name: 'Preview events' })).toContainText('onClick');
  await studio.getByRole('tab', { name: 'Playground', exact: true }).click();
  await studio.getByRole('button', { name: 'Reset playground' }).click();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('button-family-split-direct-desktop.png') });
  await studio.getByRole('button', { name: 'Inspect measurements', exact: true }).click();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.locator('.vf-docs-measurement-frame').screenshot({ path: testInfo.outputPath('button-family-split-measurement-desktop.png') });
  await choose('pattern:button-group');
  const groupStudio = studio.locator('[data-vf-docs-component-playground="Button Group"]');
  await expect(groupStudio).toBeVisible();
  const groupPreview = groupStudio.getByRole('region', { name: 'Button Group preview' });
  const group = groupPreview.getByRole('group', { name: 'Document actions' });
  await expect(group).toHaveAttribute('data-vf-button-group', '');
  await expect(group.getByRole('button', { name: 'Bookmark' })).toBeDisabled();
  const patternSource = groupStudio.getByRole('region', { name: 'Generated React usage' });
  await expect(patternSource).toContainText('@vyrnforge/react/button');
  await expect(patternSource).not.toContainText('createRoot');
  await expect(groupStudio.locator('iframe')).toHaveCount(0);
  await expect(groupStudio.getByRole('region', { name: 'Preview controls' })).toHaveCount(0);
  await expect(groupStudio.getByRole('region', { name: 'Properties' }).getByRole('radiogroup', { name: 'Size', exact: true })).toBeVisible();
  await expect(groupStudio.getByRole('button', { name: 'Inspect measurements' })).toHaveCount(0);
  await expect(groupStudio.locator('[data-vf-docs-preview-header]')).toBeVisible();
  await expect(groupStudio.getByRole('button', { name: 'Copy code' })).toBeEnabled();
  await expect(groupStudio.getByRole('tablist', { name: 'Playground sections' }).getByRole('tab')).toHaveText(['Playground', 'Events', 'API', 'CSS', 'Standards']);
  await groupStudio.getByText('Vertical', { exact: true }).click();
  await expect(group).toHaveAttribute('data-vf-button-group-orientation', 'vertical');
  await expect(group).toHaveCSS('flex-direction', 'column');
  await expect(patternSource).toContainText('data-vf-button-group-orientation="vertical"');
  await groupStudio.getByRole('button', { name: 'Edit item 1: Edit', exact: true }).click();
  await groupStudio.getByRole('textbox', { name: 'Label', exact: true }).fill('Rename');
  const rename = group.getByRole('button', { name: 'Rename' });
  await expect(rename).toBeVisible();
  await expect(patternSource).toContainText('Rename');
  const groupSize = groupStudio.getByRole('radiogroup',{name:'Size',exact:true});
  await expect(groupSize).toHaveCount(1);
  await groupSize.getByRole('radio',{name:'Large (lg)',exact:true}).locator('xpath=ancestor::label[1]').click();
  for (const button of await group.getByRole('button').all()) await expect(button).toHaveAttribute('data-vf-size','lg');
  await expect(patternSource).toContainText('size="lg"');
  await groupSize.getByRole('radio',{name:'Default',exact:true}).locator('xpath=ancestor::label[1]').click();
  await groupStudio.getByRole('button', { name: 'Edit item 3: Bookmark', exact: true }).click();
  await groupStudio.getByRole('checkbox', { name: 'Disabled', exact: true }).uncheck();
  await groupStudio.getByText('Toggle', { exact: true }).click();
  const bookmark = group.getByRole('button', { name: 'Bookmark' });
  await expect(bookmark).toHaveAttribute('aria-pressed', 'false');
  await rename.focus();
  await page.keyboard.press('Tab');
  await expect(group.getByRole('button', { name: 'Copy', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(bookmark).toBeFocused();
  await page.keyboard.press('Space');
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
  await expect(bookmark).toBeFocused();
  await expect(patternSource).toContainText('@vyrnforge/react/toggle-button');
  await groupStudio.getByRole('button', { name: 'Move item 3 up', exact: true }).click();
  await expect(groupStudio.getByRole('button', { name: 'Edit item 2: Bookmark', exact: true })).toBeFocused();
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
  await expect(group.getByRole('button').nth(1)).toHaveAccessibleName('Bookmark');
  await groupStudio.getByRole('button', { name: 'Add item', exact: true }).click();
  await expect(groupStudio.getByRole('button', { name: 'Edit item 4: New action', exact: true })).toBeFocused();
  await groupStudio.getByRole('textbox', { name: 'Label', exact: true }).fill('Export');
  await expect(group.getByRole('button', { name: 'Export' })).toBeVisible();
  await expect(patternSource).toContainText('Export');
  await groupStudio.getByRole('button', { name: 'Remove item 4', exact: true }).click();
  await expect(group.getByRole('button', { name: 'Export' })).toHaveCount(0);
  await expect(groupStudio.getByRole('button', { name: 'Edit item 3: Copy', exact: true })).toBeFocused();
  await groupStudio.getByRole('tab', { name: 'Events', exact: true }).click();
  await expect(groupStudio.getByRole('table', { name: 'Preview events' })).toContainText('onPressedChange');
  await groupStudio.getByRole('tab', { name: 'Playground', exact: true }).click();
  await groupStudio.getByText('Separate', { exact: true }).click();
  await expect(group).not.toHaveAttribute('data-vf-button-group');
  await expect(patternSource).not.toContainText('data-vf-button-group');
  await groupStudio.getByRole('button', { name: 'Reset playground' }).click();
  await expect(group.getByRole('button', { name: 'Edit' })).toBeVisible();
  await expect(group.getByRole('button', { name: 'Bookmark' })).toBeDisabled();
  await groupStudio.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('button-family-pattern-clean-desktop.png') });
  await page.setViewportSize({ width: 320, height: 900 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await choose('component:toggle-button');
  const [mobileRail, mobileCanvas] = await Promise.all([
    rail.boundingBox(),
    studio.locator('[data-vf-docs-component-playground]').boundingBox(),
  ]);
  expect(mobileRail && mobileCanvas).toBeTruthy();
  expect(mobileCanvas.y).toBeGreaterThanOrEqual(mobileRail.y + mobileRail.height - 1);
  await choices.scrollIntoViewIfNeeded();
  await expect(choices).toHaveCSS('flex-wrap', 'nowrap');
  await expect(choices).toHaveCSS('overflow-x', 'auto');
  await expect.poll(() => choices.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  await expect(choice('component:toggle-button')).toHaveAccessibleDescription(/\S+/);
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/toggle-button');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({ path: testInfo.outputPath('button-family-toggle-mobile.png') });
  await expect(studio.locator('[data-vf-docs-component-measurements="component:toggle-button"]')).toBeVisible();
  await studio.getByRole('button', { name: 'Inspect measurements', exact: true }).click();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.locator('.vf-docs-measurement-frame').screenshot({ path: testInfo.outputPath('button-family-toggle-measurement-mobile.png') });

  // Compare the shared template at the same desktop viewport across every
  // capability. Differences in actual component geometry are intentional.
  await page.setViewportSize({ width: 1440, height: 1000 });
  const template = studio.locator('[data-vf-docs-component-playground]');
  for (const [unit, name] of [['component:button', 'button'], ['component:toggle-button', 'toggle-button'], ['pattern:button-group', 'button-group'], ['component:toggle-group', 'toggle-group'], ['component:split-button', 'split-button'], ['fab', 'fab']]) {
    if (unit === 'fab') await fab.click();
    else await choose(unit);
    await expect(template.locator('[data-vf-docs-preview-header]')).toHaveCount(1);
    await expect(template.locator('[data-vf-docs-preview-panel]')).toHaveCSS('grid-area', 'preview');
    await expect(template.locator('.vf-docs-workspace-inspector')).toHaveCSS('grid-area', 'config');
    await expect(template.getByRole('radiogroup', { name: 'Quick preview width' })).toHaveCount(1);
    await expect(template.getByRole('combobox', { name: 'Quick preview appearance' })).toHaveCount(1);
    await expect(template.getByRole('combobox', { name: 'Quick preview direction' })).toHaveCount(1);
    await expect(template.getByRole('region', { name: 'Properties' })).toHaveCount(1);
    await expect(template.getByRole('region', { name: 'Preview controls' })).toHaveCount(0);
    await expect(template.locator('[data-vf-docs-preview-options]')).toHaveCount(0);
    await expect(template.locator('[data-vf-docs-preview-header]').getByRole('button', { name: 'Preview environment settings' })).toHaveCount(1);
    await expect(template.getByRole('tablist', { name: 'Playground sections' }).getByRole('tab')).toHaveText(['Playground', 'Events', 'API', 'CSS', 'Standards', ...(unit === 'pattern:button-group' ? [] : ['Insights'])]);
    await expect(template.getByRole('region', { name: 'Generated React usage' })).toHaveCount(1);
    await page.mouse.move(0, 0);
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await template.screenshot({ path: testInfo.outputPath('shared-template-' + name + '-desktop.png') });
  }
});

test('React primary family navigation retains deep links and distinct API links', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.goto('/next/react/components/button/');
  const nav = page.getByRole('navigation', { name: 'Documentation', exact: true });
  await expect(nav.getByRole('link', { name: 'Button', exact: true })).toHaveAttribute('aria-current', 'page');
  await nav.getByRole('button', { name: 'API Reference', exact: true }).click();
  for (const id of ['toggle-button', 'toggle-group', 'split-button']) {
    await expect(nav.locator('a[href="../' + id + '/"]')).toHaveCount(0);
    await expect(nav.locator('a[href="../../api/components/' + id + '/"]')).toBeVisible();
  }
  await expect(nav.locator('a[href="../../patterns/button-group/"]')).toHaveCount(0);
  await page.goto('/next/react/components/toggle-button/');
  const toggleGuide = page.locator('[data-vf-docs-react-toggle]');
  await expect(toggleGuide.getByRole('tablist', { name: 'Playground sections' }).getByRole('tab')).toHaveText(['Playground', 'Events', 'API', 'CSS', 'Standards', 'Insights']);
  await expect(page.getByRole('navigation', { name: 'On this page' })).toHaveCount(0);
  const studio = toggleGuide.locator('[data-vf-docs-component-playground="ToggleButton"]');
  const artwork = studio.getByRole('radiogroup', { name: 'Artwork', exact: true });
  await expect(artwork).toHaveAttribute('data-vf-docs-compact-choice', '');
  await expect(artwork.getByRole('radio', { name: 'Text', exact: true })).toBeChecked();
  await studio.getByRole('radiogroup', { name: 'Artwork', exact: true }).getByRole('radio', { name: 'Icon only', exact: true }).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
  await expect(studio.getByRole('switch', { name: 'Show leading icon' })).toHaveCount(0);
  await studio.getByRole('region', { name: 'ToggleButton preview' }).getByRole('button', { name: 'Bookmark article' }).click();
  await expect(studio.getByRole('switch', { name: 'Pressed' })).toBeChecked();
  // Editor selection is independent of the specimen's pressed appearance.
  await expect(artwork.getByRole('radio', { name: 'Icon only', exact: true })).toBeChecked();
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('useState(true)');
  await expect(toggleGuide.getByRole('link', { name: /Read the focused guide for|Open guide/i })).toHaveCount(0);
  await studio.getByRole('tab', { name: 'Events', exact: true }).click();
  await expect(studio.getByRole('table', { name: 'Preview events' }).locator('tbody tr')).toHaveCount(1);
  await expect(studio.getByRole('table', { name: 'Preview events' })).toContainText('onPressedChange');
  await studio.getByRole('tab', { name: 'Playground', exact: true }).click();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({ path: testInfo.outputPath('toggle-button-workspace-desktop.png') });
  await studio.getByRole('radio', { name: 'Uncontrolled', exact: true }).check();
  const toggleSpecimen = studio.getByRole('region', { name: 'ToggleButton preview' }).getByRole('button', { name: 'Bookmark article' });
  const toggleSource = studio.getByRole('region', { name: 'Generated React usage' });
  await expect(toggleSpecimen).toHaveAttribute('aria-pressed', 'true');
  await expect(toggleSource).toContainText('defaultPressed');
  await expect(toggleSource).not.toContainText('pressed={pressed}');
  await toggleSpecimen.focus();
  await toggleSpecimen.press('Space');
  await expect(toggleSpecimen).toHaveAttribute('aria-pressed', 'false');
  await expect(toggleSpecimen).toBeFocused();
  await expect(studio.getByRole('switch', { name: 'Pressed' })).not.toBeChecked();
  await studio.getByRole('switch', { name: 'Pressed' }).click();
  await expect(toggleSpecimen).toHaveAttribute('aria-pressed', 'true');
  await studio.getByRole('button', { name: 'Reset playground' }).click();
  await expect(studio.getByRole('radio', { name: 'Controlled', exact: true })).toBeChecked();
  await expect(toggleSource).toContainText('pressed={pressed}');
  const nativeType=studio.getByRole('combobox',{name:'Native type',exact:true});
  await expect(nativeType).toHaveValue('button');
  await nativeType.selectOption('reset');
  const formValue=studio.getByRole('textbox',{name:'Form value',exact:true});
  await formValue.fill('Edited toggle form');
  await expect(toggleSpecimen).toHaveAttribute('type','reset');
  await toggleSpecimen.click();
  await expect(formValue).toHaveValue('Example');
  await expect(toggleSpecimen).toHaveAttribute('aria-pressed','true');
  await expect(toggleSource).toContainText('type="reset"');
  await nativeType.selectOption('submit');
  await expect(toggleSpecimen).toHaveAttribute('type','submit');
  await toggleSpecimen.click();
  await expect(toggleSource).toContainText('type="submit"');
  await studio.getByRole('tab',{name:'Events',exact:true}).click();
  await expect(studio.getByRole('table',{name:'Preview events'})).toContainText('onSubmit');
  await studio.getByRole('tab',{name:'Playground',exact:true}).click();
  await nativeType.selectOption('button');
  await expect(formValue).toHaveCount(0);
  await artwork.getByRole('radio',{name:'With icon',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
  await studio.getByRole('switch',{name:'Trailing icon',exact:true}).click();
  await expect.poll(()=>toggleSpecimen.evaluate(node=>node.lastChild?.nodeType===Node.ELEMENT_NODE)).toBe(true);
  const trailingSource=await toggleSource.textContent();
  expect(trailingSource.indexOf('Bookmark article',trailingSource.indexOf('<ToggleButton'))).toBeLessThan(trailingSource.indexOf('<Icon icon=',trailingSource.indexOf('<ToggleButton')));
  await studio.getByRole('button',{name:'Reset playground'}).click();
  await expect(studio.getByRole('switch',{name:'Trailing icon',exact:true})).toHaveCount(0);

  await expect(toggleGuide.locator('[data-vf-docs-studio-example]')).toHaveCount(0);
  expect((await page.request.get('/next/react/examples/toggle-button/basic/')).status()).toBe(404);
  await page.goto('/next/react/components/toggle-group/');
  const groupGuide = page.locator('[data-vf-docs-react-toggle-group]');
  await expect(groupGuide.getByRole('tablist', { name: 'Playground sections' })).toBeVisible();
  const groupStudio = groupGuide.locator('[data-vf-docs-component-playground="ToggleGroup"]');
  const groupPreview = groupStudio.getByRole('region', { name: 'ToggleGroup preview' });
  await expect(groupStudio.getByRole('textbox', { name: 'Selected values' })).toHaveCount(0);
  await expect(groupStudio.getByRole('radio', { name: 'None', exact: true })).toHaveCount(0);
  await expect(groupStudio.getByRole('checkbox', { name: 'Day selected' })).toHaveCount(0);
  const day = groupPreview.getByRole('button', { name: 'Day', exact: true });
  await day.focus();
  await day.press('Space');
  await expect(day).toHaveAttribute('aria-pressed', 'false');
  const multiple = groupStudio.getByRole('radio', { name: 'Multiple', exact: true });
  await multiple.focus();
  await multiple.press('Space');
  await expect(groupStudio.getByRole('checkbox', { name: 'Week selected' })).toHaveCount(0);
  await expect(day).toHaveAttribute('aria-pressed', 'false');
  await day.click();
  await groupPreview.getByRole('button', { name: 'Week', exact: true }).click();
  await expect(groupPreview.getByRole('button', { name: 'Week', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(groupStudio.getByRole('region', { name: 'Generated React usage' })).toContainText('["day","week"]');
  await groupPreview.getByRole('button', { name: 'Day', exact: true }).click();
  await expect(day).toHaveAttribute('aria-pressed', 'false');
  await expect(groupStudio.getByRole('region', { name: 'Generated React usage' })).toContainText('["week"]');
  await groupStudio.getByRole('button', { name: 'Edit item 3: Month', exact: true }).click();
  await groupStudio.getByRole('checkbox', { name: 'Disabled', exact: true }).check();
  await expect(groupPreview.getByRole('button', { name: 'Month', exact: true })).toBeDisabled();
  await expect(groupStudio.locator('.vf-docs-measurement-metric-strip')).toHaveCount(0);
  await groupStudio.getByRole('tab', { name: 'Events', exact: true }).click();
  await expect(groupStudio.getByRole('table', { name: 'Preview events' }).locator('tbody tr')).toHaveCount(4);
  await groupStudio.getByRole('combobox', { name: 'Filter callbacks' }).selectOption('onValueChange');
  await expect(groupStudio.getByRole('table', { name: 'Preview events' }).locator('tbody tr')).toHaveCount(4);
  await groupStudio.getByRole('combobox', { name: 'Filter callbacks' }).selectOption('');
  await expect(groupStudio.getByRole('columnheader', { name: 'Observed payload' })).toBeVisible();
  await expect(groupStudio.getByRole('table', { name: 'Preview events' }).locator('tbody tr').first()).toContainText('["week"]');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await groupStudio.screenshot({ path: testInfo.outputPath('toggle-group-event-history-desktop.png') });
  await expect(groupStudio.getByRole('table', { name: 'Preview events' })).not.toContainText('Preview value changed');
  await groupStudio.getByRole('tab', { name: 'Playground', exact: true }).click();
  await groupStudio.getByRole('button', { name: 'Edit item 2: Week', exact: true }).click();
  await groupStudio.getByRole('textbox', { name: 'Value', exact: true }).fill('weekly');
  await expect(groupPreview.getByRole('button', { name: 'Week', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(groupStudio.getByRole('region', { name: 'Generated React usage' })).toContainText('["weekly"]');
  await groupStudio.getByRole('button', { name: 'Move item 2 up', exact: true }).click();
  await expect(groupPreview.getByRole('button').first()).toHaveAccessibleName('Week');
  await expect(groupPreview.getByRole('button').first()).toHaveAttribute('aria-pressed','true');
  await groupStudio.getByRole('button', { name: 'Add item', exact: true }).click();
  await groupStudio.getByRole('textbox', { name: 'Label', exact: true }).fill('Year');
  await groupStudio.getByRole('textbox', { name: 'Value', exact: true }).fill('year');
  await groupPreview.getByRole('button', { name: 'Year', exact: true }).click();
  await expect(groupStudio.getByRole('region', { name: 'Generated React usage' })).toContainText('["weekly","year"]');
  await groupStudio.getByRole('radio', { name: 'Single', exact: true }).focus();
  await groupStudio.getByRole('radio', { name: 'Single', exact: true }).press('Space');
  await expect(groupPreview.getByRole('button', { name: 'Week', exact: true })).toHaveAttribute('aria-pressed','true');
  await expect(groupPreview.getByRole('button', { name: 'Year', exact: true })).toHaveAttribute('aria-pressed','false');
  await groupStudio.getByRole('button', { name: 'Remove item 4', exact: true }).click();
  await expect(groupPreview.getByRole('button', { name: 'Year', exact: true })).toHaveCount(0);
  await groupStudio.getByRole('button', { name: 'Inspect measurements', exact: true }).click();
  await expect(groupStudio.locator('.vf-docs-measurement-metric-strip')).toBeVisible();
  await groupStudio.getByRole('button', { name: 'Inspect measurements', exact: true }).click();
  await groupStudio.getByRole('button', { name: 'Reset playground' }).click();
  await expect(groupPreview.getByRole('button', { name: 'Day', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(groupPreview.getByRole('button', { name: 'Month', exact: true })).toBeEnabled();
  const controlled=groupStudio.getByRole('switch',{name:'Controlled usage',exact:true});
  const groupSource=groupStudio.getByRole('region',{name:'Generated React usage'});
  await expect(controlled).not.toBeChecked();
  await expect(groupSource).toContainText('defaultValue=');
  await controlled.click();
  await expect(groupSource).toContainText('value={value}');
  await expect(groupSource).toContainText('onValueChange={setValue}');
  await expect(groupSource).not.toContainText('defaultValue=');
  await groupPreview.getByRole('button',{name:'Week',exact:true}).click();
  await expect(groupPreview.getByRole('button',{name:'Week',exact:true})).toHaveAttribute('aria-pressed','true');
  await controlled.click();
  await expect(groupPreview.getByRole('button',{name:'Week',exact:true})).toHaveAttribute('aria-pressed','true');
  await groupPreview.getByRole('button',{name:'Week',exact:true}).focus();
  await groupPreview.getByRole('button',{name:'Week',exact:true}).press('Space');
  await expect(groupPreview.getByRole('button',{name:'Week',exact:true})).toHaveAttribute('aria-pressed','false');
  await expect(groupPreview.getByRole('button',{name:'Week',exact:true})).toBeFocused();
  await expect(groupSource).toContainText('defaultValue={""}');
  const required=groupStudio.getByRole('switch',{name:'Keep one selected',exact:true});
  await expect(required).toHaveCount(0);
  await controlled.click();
  await required.click();
  await expect(day).toHaveAttribute('aria-pressed','true');
  await day.click();
  await expect(day).toHaveAttribute('aria-pressed','true');
  await expect(groupSource).toContainText('if (next) setValue(next)');
  await groupStudio.getByRole('button',{name:'Edit item 2: Week',exact:true}).click();
  const focusableDisabled=groupStudio.getByRole('checkbox',{name:'Focusable disabled',exact:true});
  await focusableDisabled.check();
  const week=groupPreview.getByRole('button',{name:'Week',exact:true});
  await expect(week).toHaveAttribute('aria-disabled','true');
  await expect(week).not.toHaveAttribute('disabled');
  await week.focus();
  await week.press('Space');
  await expect(week).toBeFocused();
  await expect(week).toHaveAttribute('aria-pressed','false');
  await expect(day).toHaveAttribute('aria-pressed','true');
  await expect(groupSource).toContainText('aria-disabled={true}');
  await groupStudio.getByRole('checkbox',{name:'Disabled',exact:true}).check();
  await expect(focusableDisabled).toHaveCount(0);
  await expect(week).toHaveAttribute('disabled','');
  await expect(groupSource).not.toContainText('aria-disabled={true}');
  await groupStudio.getByRole('button',{name:'Reset playground'}).click();
  await page.setViewportSize({ width: 375, height: 900 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await groupGuide.locator('[data-vf-docs-component-playground="ToggleGroup"]').screenshot({ path: testInfo.outputPath('toggle-group-workspace-mobile.png') });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await groupGuide.getByRole('tab', { name: 'API', exact: true }).click();
  await expect(groupGuide.getByRole('link', { name: 'ToggleGroup public React API' })).toBeVisible();
  const apiTable = groupGuide.getByRole('table', { name: 'Public API declarations' });
  await expect(apiTable).toContainText('onValueChange');
  await groupGuide.getByRole('searchbox', { name: 'Find API declarations' }).fill('onValueChange');
  await expect(apiTable).toContainText('onValueChange');
  await expect(apiTable).not.toContainText('defaultValue');
  await groupGuide.getByRole('searchbox', { name: 'Find API declarations' }).fill('');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await groupStudio.screenshot({ path: testInfo.outputPath('shared-reference-api-desktop.png') });
  await groupGuide.getByRole('tab', { name: 'CSS', exact: true }).click();
  const groupCss = groupGuide.getByRole('tabpanel', { name: 'CSS' });
  await expect(groupCss.locator('[data-vf-docs-measurement-metric="Border box"]')).toHaveText(/\d+(\.\d+)? × \d+(\.\d+)? CSS px/);
  await groupCss.getByRole('tab', { name: 'Surface', exact: true }).click();
  await expect(groupCss.getByRole('table', { name: 'Observed CSS values' })).toBeVisible();
  await expect(groupCss.locator('[data-vf-docs-measurement-property="background-color"]')).not.toHaveText('—');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await groupStudio.screenshot({ path: testInfo.outputPath('shared-reference-css-desktop.png') });
  await groupGuide.getByRole('tab', { name: 'Standards', exact: true }).click();
  await expect(groupGuide.getByRole('table', { name: 'WCAG requirements' })).toBeVisible();
  await expect(groupGuide.getByText('These mappings are not a conformance claim.', {exact:false})).toBeVisible();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await groupStudio.screenshot({ path: testInfo.outputPath('shared-reference-standards-desktop.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  const mobileStandards = groupStudio.getByRole('table', { name: 'WCAG requirements' });
  await expect(mobileStandards.getByRole('columnheader', { name: 'Criterion' })).toHaveCSS('white-space', 'nowrap');
  await expect(mobileStandards.locator('tbody tr').first().locator('td').first().locator('[data-vf-code]')).toHaveCSS('white-space', 'nowrap');
  await expect.poll(() => mobileStandards.evaluate(node => node.parentElement.scrollWidth - node.parentElement.clientWidth)).toBeGreaterThan(0);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await groupStudio.screenshot({ path: testInfo.outputPath('shared-reference-standards-mobile.png') });
  await page.setViewportSize({ width: 1440, height: 1000 });
  expect((await page.request.get('/next/react/examples/toggle-group/basic/')).status()).toBe(404);
  await page.goto('/next/react/patterns/button-group/');
  const pattern = page.locator('[data-vf-docs-react-button-group]');
  const focusedGroup = pattern.locator('[data-vf-docs-component-playground="Button Group"]');
  await expect(focusedGroup.getByRole('region', { name: 'Generated React usage' })).toBeVisible();
  await expect(focusedGroup.getByRole('tablist', { name: 'Playground sections' }).getByRole('tab')).toHaveText(['Playground', 'Events', 'API', 'CSS', 'Standards']);
  await focusedGroup.getByRole('tab', { name: 'API', exact: true }).click();
  const compositionApi = focusedGroup.getByRole('tabpanel', { name: 'API' });
  await expect(compositionApi.getByRole('heading', { name: 'Composition contract' })).toBeVisible();
  await compositionApi.getByRole('combobox', { name: 'Referenced component API' }).selectOption('component:button');
  await expect(compositionApi.getByRole('link', { name: 'Button public React API' })).toBeVisible();
  await expect(compositionApi.getByRole('table', { name: 'Public API declarations' })).toContainText('ButtonProps');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await focusedGroup.screenshot({ path: testInfo.outputPath('composition-api-desktop.png') });
  await focusedGroup.getByRole('tab', { name: 'CSS', exact: true }).click();
  await expect(focusedGroup.getByRole('table', { name: 'Composition styling hooks' })).toContainText('data-vf-button-group');
  await expect(focusedGroup.getByRole('table', { name: 'Referenced stylesheets' })).toContainText('@vyrnforge/web/styles/button.css');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await focusedGroup.screenshot({ path: testInfo.outputPath('composition-css-desktop.png') });
  await focusedGroup.getByRole('tab', { name: 'Standards', exact: true }).click();
  await expect(focusedGroup.getByRole('tabpanel', { name: 'Standards' })).toContainText('individual names and Tab stops');
  await expect(focusedGroup.getByRole('tabpanel', { name: 'Standards' })).toContainText('do not establish conformance');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await focusedGroup.screenshot({ path: testInfo.outputPath('composition-standards-desktop.png') });
  await focusedGroup.getByRole('tab', { name: 'Playground', exact: true }).click();
  await expect(focusedGroup.getByRole('tab', { name: 'Events', exact: true })).toBeVisible();
  await expect(focusedGroup.locator('iframe')).toHaveCount(0);
  await focusedGroup.getByRole('textbox', { name: 'Group name' }).fill('Document commands');
  await focusedGroup.getByRole('button',{name:'Edit item 1: Edit',exact:true}).click();
  const loading=focusedGroup.getByRole('checkbox',{name:'Loading',exact:true});
  await expect(loading).toBeVisible();
  await expect(focusedGroup.getByRole('checkbox',{name:'Initially pressed',exact:true})).toHaveCount(0);
  await loading.check();
  const edit=focusedGroup.getByRole('group',{name:'Document commands'}).getByRole('button',{name:'Edit',exact:true});
  await expect(edit).toHaveAttribute('aria-busy','true');
  await expect(focusedGroup.getByRole('region',{name:'Generated React usage'})).toContainText('loading');
  await focusedGroup.getByRole('radio',{name:'Toggle',exact:true}).check();
  await expect(loading).toHaveCount(0);
  const initial=focusedGroup.getByRole('checkbox',{name:'Initially pressed',exact:true});
  await initial.check();
  await expect(edit).toHaveAttribute('aria-pressed','true');
  await expect(focusedGroup.getByRole('region',{name:'Generated React usage'})).toContainText('defaultPressed');
  await edit.click();
  await expect(edit).toHaveAttribute('aria-pressed','false');
  await focusedGroup.getByRole('radio',{name:'Button',exact:true}).check();
  await expect(initial).toHaveCount(0);
  await expect(loading).not.toBeChecked();
  await focusedGroup.getByRole('button',{name:'Edit item 1: Edit',exact:true}).click();
  await expect(focusedGroup.getByRole('group', { name: 'Document commands' })).toBeVisible();
  await focusedGroup.getByRole('button', { name: 'Edit item 3: Bookmark', exact: true }).click();
  await focusedGroup.getByRole('button', { name: 'Remove item 3', exact: true }).click();
  await expect(focusedGroup.getByRole('group', { name: 'Document commands' }).getByRole('button')).toHaveCount(2);
  await expect(focusedGroup.getByRole('button', { name: 'Edit item 3: Bookmark', exact: true })).toHaveCount(0);
  await focusedGroup.getByRole('button', { name: 'Edit item 2: Copy', exact: true }).click();
  await expect(focusedGroup.getByRole('button', { name: 'Remove item 2', exact: true })).toBeDisabled();
  await focusedGroup.getByRole('button', { name: 'Edit item 2: Copy', exact: true }).click();
  await focusedGroup.getByRole('radiogroup', { name: 'Artwork' }).getByRole('radio', { name: 'Icon only' }).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
  await expect(focusedGroup.getByRole('group', { name: 'Document commands' }).locator('[data-vf-icon-only]')).toHaveCount(2);
  await expect(focusedGroup.getByRole('region', { name: 'Generated React usage' })).toContainText('aria-label="Edit"');
  await page.mouse.move(0, 0);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('button-group-focused-icon-desktop.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  const mobileSizes = focusedGroup.getByRole('radiogroup', { name: 'Size', exact: true }).locator('[data-vf-segmented-control-item]');
  await expect(mobileSizes).toHaveCount(4);
  await expect.poll(async () => {
    const cards = await mobileSizes.evaluateAll(nodes => nodes.map(node => Math.round(node.getBoundingClientRect().top)));
    return new Set(cards).size === 1;
  }).toBe(true);
  await page.mouse.move(0, 0);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await focusedGroup.screenshot({ path: testInfo.outputPath('button-group-workspace-mobile.png') });
  await page.setViewportSize({ width: 1440, height: 1000 });
  expect((await page.request.get('/next/react/examples/button-group/toggles/')).status()).toBe(404);
  await page.goto('/next/react/components/split-button/');
  const split = page.locator('[data-vf-docs-react-split-button]');
  await expect(split.getByRole('tablist', { name: 'Playground sections' })).toBeVisible();
  await expect(split.getByRole('tablist', { name: 'Playground sections' }).getByRole('tab')).toHaveText(['Playground', 'Events', 'API', 'CSS', 'Standards', 'Insights']);
  const splitStudio = split.locator('[data-vf-docs-component-playground="Split Button"]');
  const splitSpecimen = splitStudio.getByRole('region', { name: 'Split Button preview' });
  await splitStudio.getByRole('textbox', { name: 'Trigger name', exact: true }).fill('Export options');
  await splitStudio.getByRole('textbox', { name: 'Menu name', exact: true }).fill('Export commands');
  await splitStudio.getByRole('button', { name: 'Add item', exact: true }).click();
  await splitStudio.getByRole('textbox', { name: 'Label', exact: true }).fill('Export PDF');
  await splitStudio.getByRole('button', { name: 'Move item 3 up', exact: true }).click();
  const trigger = splitSpecimen.getByRole('button', { name: 'Export options', exact: true });
  await trigger.focus();
  await trigger.press('ArrowDown');
  const menu = splitStudio.getByRole('menu', { name: 'Export commands' });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('menuitem').nth(1)).toHaveAccessibleName('Export PDF');
  await menu.getByRole('menuitem', { name: 'Export PDF' }).click();
  await expect(splitSpecimen.getByRole('status')).toHaveText('Export PDF');
  await expect(trigger).toBeFocused();
  await expect(splitStudio.getByRole('region', { name: 'Generated React usage' })).toContainText('Export PDF');
  await splitStudio.getByRole('tab', { name: 'Events', exact: true }).click();
  await expect(splitStudio.getByRole('table', { name: 'Preview events' })).toContainText('onSelect');
  await splitStudio.getByRole('tab', { name: 'Playground', exact: true }).click();
  await splitStudio.getByRole('checkbox', { name: 'Disabled', exact: true }).check();
  await trigger.click();
  await expect(menu.getByRole('menuitem', { name: 'Export PDF' })).toHaveAttribute('aria-disabled','true');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await splitStudio.getByRole('button', { name: 'Remove item 2', exact: true }).click();
  await expect(splitStudio.getByRole('region', { name: 'Generated React usage' })).not.toContainText('Export PDF');
  await splitStudio.getByRole('button', { name: 'Reset playground' }).click();
  const splitNativeType=splitStudio.getByRole('combobox',{name:'Native type',exact:true});
  await splitNativeType.selectOption('reset');
  const primary=splitSpecimen.getByRole('button',{name:'Save',exact:true});
  const splitFormValue=splitStudio.getByRole('textbox',{name:'Form value',exact:true});
  await splitFormValue.fill('Edited split form');
  await primary.click();
  await expect(splitFormValue).toHaveValue('Example');
  await expect(primary).toHaveAttribute('type','reset');
  const resetTrigger=splitSpecimen.getByRole('button',{name:'More save options',exact:true});
  await expect(resetTrigger).toHaveAttribute('type','button');
  await splitNativeType.selectOption('submit');
  await primary.click();
  await splitStudio.getByRole('tab',{name:'Events',exact:true}).click();
  await expect(splitStudio.getByRole('table',{name:'Preview events'})).toContainText('onSubmit');
  await splitStudio.getByRole('tab',{name:'Playground',exact:true}).click();
  await splitNativeType.selectOption('button');
  await expect(splitFormValue).toHaveCount(0);
  await splitStudio.getByRole('radiogroup',{name:'Artwork',exact:true}).getByRole('radio',{name:'With icon',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
  await splitStudio.getByRole('switch',{name:'Trailing icon',exact:true}).click();
  await expect(primary.locator('svg')).toHaveCount(1);
  await splitStudio.getByRole('button',{name:'Edit item 1: Save as copy',exact:true}).click();
  await splitStudio.getByRole('textbox',{name:'Description',exact:true}).fill('Create a second document');
  await splitStudio.getByRole('textbox',{name:'Shortcut label',exact:true}).fill('Ctrl+D');
  await splitStudio.getByRole('checkbox',{name:'Destructive tone',exact:true}).check();
  await resetTrigger.focus();
  await resetTrigger.press('ArrowDown');
  const edited=splitStudio.getByRole('menuitem',{name:'Save as copy',exact:true});
  await expect(edited).toHaveAccessibleDescription('Create a second document');
  await expect(edited).toHaveAttribute('data-vf-menu-tone','danger');
  await expect(edited).toContainText('Ctrl+D');
  await expect(edited).toHaveAttribute('type','button');
  await page.keyboard.press('Escape');
  await expect(resetTrigger).toBeFocused();
  const splitCode=splitStudio.getByRole('region',{name:'Generated React usage'});
  await expect(splitCode).toContainText('aria-description="Create a second document"');
  await expect(splitCode).toContainText('data-vf-menu-tone="danger"');
  await expect(splitCode).toContainText('Ctrl+D');
  await splitStudio.getByRole('button',{name:'Reset playground'}).click();
  await page.mouse.move(0,0);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await splitStudio.screenshot({ path: testInfo.outputPath('split-button-collection-desktop.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await splitStudio.screenshot({ path: testInfo.outputPath('split-button-collection-mobile.png') });
  await page.setViewportSize({ width: 1440, height: 1000 });
  expect((await page.request.get('/next/react/examples/split-button/basic/')).status()).toBe(404);
  await page.goto('/next/react/components/toggle-group/');
  await expect(nav.locator('a[aria-current="page"]')).toHaveText('Button family');
  await expect(nav.getByRole('link', { name: 'Button', exact: true })).toHaveAttribute('href', '../button/');
  await expect(page.locator('[data-vf-docs-capability="component:toggle-group"]')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('toggle group');
  await expect(page.locator('[data-vf-docs-react-results]').getByRole('link', { name: 'ToggleGroup', exact: true })).toBeVisible();
});


// An integrated inspector owns one full-width slot, even when a legacy
// two-column workbench would cross its 58rem container breakpoint.
test('shared compact inspector consumes its track at every workspace width', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto('/next/react/components/button/');
  const studio = page.locator('[data-vf-docs-family-studio]');
  const choices = studio.getByRole('group', { name: 'Button capability', exact: true });
  const inspector = studio.locator('.vf-docs-workspace-inspector');
  const properties = inspector.getByRole('region', { name: 'Properties', exact: true });
  const metrics = async () => inspector.evaluate(node => {
    const region = node.querySelector('.vf-docs-playground-configuration');
    const outer = node.getBoundingClientRect();
    const inner = region.getBoundingClientRect();
    const style = getComputedStyle(region);
    const shell = getComputedStyle(node);
    const padding = parseFloat(style.paddingInlineStart) + parseFloat(style.paddingInlineEnd);
    const border = parseFloat(shell.borderInlineStartWidth) + parseFloat(shell.borderInlineEndWidth);
    const fields = [...region.querySelectorAll('.vf-docs-direct-properties > fieldset > .vf-docs-playground-field')];
    return { outer: outer.width, inner: inner.width, border, padding, gap: style.gap,
      fieldWidths: fields.map(field => field.getBoundingClientRect().width),
      cardTracks: [...region.querySelectorAll('.vf-docs-choice-cards')].map(cards => getComputedStyle(cards).gridTemplateColumns),
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  const evidence = [];
  const check = async (name, width, mode) => {
    await expect(properties).toBeVisible();
    await expect(inspector.locator(':scope > .vf-docs-playground-configuration')).toHaveCount(1);
    await expect(inspector.locator('.vf-docs-playground-workbench')).toHaveCount(0);
    const m = await metrics();
    expect(Math.abs(m.outer - m.border - m.inner)).toBeLessThanOrEqual(1);
    expect(m.fieldWidths.length).toBeGreaterThan(0);
    for (const fieldWidth of m.fieldWidths) expect(Math.abs(m.inner - m.padding - fieldWidth)).toBeLessThanOrEqual(1);
    expect(m.documentOverflow).toBeLessThanOrEqual(1);
    const size = properties.getByRole('radiogroup', { name: 'Size', exact: true });
    if (await size.count()) {
      await expect(size).toHaveAttribute('data-vf-docs-compact-choice', '');
      const items = await size.locator('[data-vf-segmented-control-item]').evaluateAll(nodes =>
        nodes.map(node => ({ top: Math.round(node.getBoundingClientRect().top), height: node.getBoundingClientRect().height })));
      expect(items.length).toBeGreaterThan(1);
      expect(new Set(items.map(item => item.top)).size).toBe(1);
      for (const item of items) {
        expect(item.height).toBeGreaterThanOrEqual(24);
        expect(item.height).toBeLessThanOrEqual(44);
      }
    }
    if (name === 'Button Group') {
      for (const label of ['Orientation', 'Spacing']) {
        const group = properties.getByRole('radiogroup', { name: label, exact: true });
        const itemRows = await group.locator('[data-vf-segmented-control-item]').evaluateAll(items =>
          items.map(item => Math.round(item.getBoundingClientRect().top)));
        expect(itemRows).toHaveLength(2);
        expect(new Set(itemRows).size).toBe(1);
      }
      for (const label of ['Button variant', 'Artwork']) {
        const rows = await properties.getByRole('radiogroup', { name: label, exact: true }).locator('[data-vf-segmented-control-item]')
          .evaluateAll(cards => cards.map(card => Math.round(card.getBoundingClientRect().top)));
        expect(rows).toHaveLength(3);
        expect(new Set(rows).size).toBe(1);
      }
    }
    evidence.push({ name, width, mode, ...m });
  };
  const names = ['Button', 'FAB', 'ToggleButton', 'ToggleGroup', 'Button Group', 'SplitButton'];
  for (const width of [1440, 1600, 1920, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width < 400 ? 844 : 1000 });
    for (const name of names) {
      const choice = choices.getByRole('button', { name, exact: true });
      await choice.click();
      await expect(choice).toHaveAttribute('aria-pressed', 'true');
      await check(name, width, 'light-ltr');
      if ([1600, 390].includes(width)) {
        await page.mouse.move(0, 0);
        if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({ path: testInfo.outputPath('inspector-' + name.toLowerCase().replaceAll(' ', '-') + '-' + width + '.png') });
      }
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('button', { name: 'Focus mode', exact: true }).click();
  await choices.getByRole('button', { name: 'Button Group', exact: true }).click();
  await check('Button Group', 1440, 'expanded');
  const header = page.locator('.vf-docs-workspace-header-tools');
  await header.locator(':scope > summary').click();
  await page.getByLabel('Theme', { exact: true }).selectOption('dark');
  await header.locator(':scope > summary').click();
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  for (const name of names) {
    await choices.getByRole('button', { name, exact: true }).click();
    await check(name, 1440, 'expanded-dark-rtl');
  }
  await choices.getByRole('button', { name: 'Button Group', exact: true }).click();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({ path: testInfo.outputPath('inspector-button-group-expanded-dark-rtl.png') });
  await testInfo.attach('shared-inspector-computed-geometry', { body: JSON.stringify(evidence, null, 2), contentType: 'application/json' });
});


// Distant options in bounded native popovers require an actual scroll gesture,
// not the automation runner's implicit scroll of an offscreen top-layer child.
async function chooseDistantStudioOption(page, option) {
  await expect(option).toBeVisible();
  const geometry = () => option.evaluate(node => {
    const popup = node.closest('[role="listbox"]');
    const bounds = popup.getBoundingClientRect();
    const target = node.getBoundingClientRect();
    const left = Math.max(0, bounds.left + popup.clientLeft);
    const right = Math.min(innerWidth, bounds.left + popup.clientLeft + popup.clientWidth);
    const top = Math.max(0, bounds.top + popup.clientTop);
    const bottom = Math.min(innerHeight, bounds.top + popup.clientTop + popup.clientHeight);
    const x = (Math.max(left, target.left) + Math.min(right, target.right)) / 2;
    const y = (Math.max(top, target.top) + Math.min(bottom, target.bottom)) / 2;
    const overlaps = Math.min(right, target.right) > Math.max(left, target.left) &&
      Math.min(bottom, target.bottom) > Math.max(top, target.top);
    const wheelX = (left + right) / 2;
    const wheelY = (top + bottom) / 2;
    return {
      x, y, hit: overlaps && node.contains(document.elementFromPoint(x, y)),
      wheelX, wheelY, wheelInside: right > left && bottom > top &&
        popup.contains(document.elementFromPoint(wheelX, wheelY)),
      scrollTop: popup.scrollTop, scrollHeight: popup.scrollHeight, clientHeight: popup.clientHeight,
      label: node.getAttribute('aria-label'),
      area: getComputedStyle(popup).positionArea,
      maxBlockSize: getComputedStyle(popup).maxBlockSize,
      placementFallbacks: getComputedStyle(popup).positionTryFallbacks,
      popupBounds: bounds.toJSON(), optionBounds: target.toJSON(),
      activeOption: document.activeElement?.getAttribute('aria-label'),
      delta: target.top + target.height / 2 - (top + bottom) / 2,
    };
  });
  let state = await geometry();
  const limit = Math.ceil(state.scrollHeight / Math.max(24, state.clientHeight / 2)) + 2;
  for (let step = 0; step < limit && !state.hit; step++) {
    expect(state.wheelInside, 'the visible popup must own its wheel hit target').toBe(true);
    const delta = Math.sign(state.delta) * Math.min(Math.abs(state.delta), Math.max(24, state.clientHeight / 2));
    expect(Math.abs(delta)).toBeGreaterThan(0);
    const before = state.scrollTop;
    await page.mouse.move(state.wheelX, state.wheelY);
    await page.mouse.wheel(0, delta);
    try {
      await expect.poll(async () => {
        const next = await geometry();
        return next.hit || (next.scrollTop - before) * Math.sign(delta) > 0.5;
      }, { message: 'wheel input must advance the popup toward the distant option' }).toBe(true);
    } catch (error) {
      throw new Error('Distant option wheel progress failed: ' + JSON.stringify({
        before: state, after: await geometry(), delta,
      }), { cause: error });
    }
    state = await geometry();
  }
  expect(state.hit, 'distant option must expose a real pointer hit target').toBe(true);
  await page.mouse.click(state.x, state.y);
  await expect(option).toBeHidden();
}

test('Typography family keeps preview and generated usage synchronized across Text, Code and Kbd', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/next/react/components/text/');
  const studio = page.locator('[data-vf-docs-family-studio]');
  const choices = studio.getByRole('group', { name: 'Typography capability' });
  const properties = studio.getByRole('region', { name: 'Properties', exact: true });
  await expect(page.locator('[data-vf-docs-studio-shell]')).toHaveCount(1);
  await expect(studio.locator('[data-vf-docs-pinned-workspace]')).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'On this page' })).toHaveCount(0);
  await expect(studio).toHaveAttribute('data-vf-docs-family-rail', '');
  await expect(studio.locator('[data-vf-docs-preview-header]')).toHaveCount(1);
  await expect(studio.getByRole('radiogroup', { name: 'Quick preview width' })).toHaveCount(1);
  await expect(studio.locator('[data-vf-docs-preview-options]')).toHaveCount(0);
  await expect(studio.getByRole('tab', { name: 'Events', exact: true })).toHaveCount(0);
  await expect(properties.getByRole('combobox', { name: 'Scenario', exact: true })).toHaveCount(0);
  const style = properties.getByRole('button', { name: /^Text style/ });
  const initialText = studio.locator('[data-vf-docs-specimen-content] [data-vf-text]');
  const normalColor = await initialText.evaluate(node=>getComputedStyle(node).color);
  const tone=properties.getByRole('button',{name:/^Tone/});
  await expect(tone).toContainText('Default');
  const inlineSelects = properties.locator('[data-vf-select-label-placement="inline"]');
  await expect(inlineSelects).toHaveCount(3);
  await expect(inlineSelects.locator('[data-vf-select-label]')).toHaveText(['Text style', 'Tone', 'Semantic element']);
  await expect(tone.locator('[data-vf-docs-tone]')).toHaveAttribute('data-vf-docs-tone', 'inherit');
  await expect(initialText).not.toHaveAttribute('style',/color:/);
  await expect.poll(async()=>Math.abs((await style.boundingBox()).height-(await properties.getByRole('textbox',{name:'Content',exact:true}).boundingBox()).height)).toBeLessThanOrEqual(2);
  await style.click();
  const list = page.getByRole('listbox', { name: 'Text style', exact: true });
  await expect(list).toBeVisible();
  await expect(list.getByRole('group', { name: 'Heading', exact: true })).toBeVisible();
  const heading = list.getByRole('option', { name: 'Heading large', exact: true });
  await expect(heading.locator('[data-vf-text-variant="heading-lg"]')).toBeVisible();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('typography-style-picker-desktop.png'),animations:'disabled'});
  await heading.click();
  await expect(style).toHaveAttribute('aria-expanded', 'false');
  const semantics = properties.getByRole('button', { name: /^Semantic element/ });
  await semantics.click();
  await page.getByRole('option', { name: 'Level 2 heading', exact: true }).click();
  await expect(semantics).toHaveAttribute('aria-expanded','false');
  const preview = studio.locator('[data-vf-docs-specimen-content]');
  await expect(preview.getByRole('heading', { name: 'Readable content' })).toHaveAttribute('data-vf-text-variant','heading-lg');
  await tone.click();
  await page.getByRole('listbox',{name:'Tone',exact:true}).getByRole('option',{name:'Accent',exact:true}).click();
  await expect.poll(()=>initialText.evaluate(node=>getComputedStyle(node).color)).not.toBe(normalColor);
  await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('tone="accent"');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('typography-text-inspector-desktop.png')});
  await page.setViewportSize({width:390,height:844});
  await style.click();
  await expect(list).toBeVisible();
  await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await expect.poll(() => list.evaluate(el => {
    const r = el.getBoundingClientRect();
    return r.height >= 160 && r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1;
  })).toBe(true);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('typography-style-picker-mobile.png'),animations:'disabled'});
  await page.keyboard.press('Escape');
  await expect(style).toBeFocused();
  await page.setViewportSize({width:1440,height:900});
  await properties.getByRole('textbox', { name: 'Content', exact: true }).fill('Typography example');
  await expect(preview.getByRole('heading', { name: 'Typography example' })).toBeVisible();
  const textSource=studio.getByRole('region',{name:'Generated React usage'});
  await expect(textSource).toContainText('Typography example');
  await semantics.click();
  await chooseDistantStudioOption(page, page.getByRole('listbox', { name: 'Semantic element', exact: true }).getByRole('option', { name: 'Figure caption', exact: true }));
  await expect(preview.locator('figure > figcaption')).toHaveText('Typography example');
  await expect(textSource).toContainText('<figure>');
  await tone.click();
  await page.getByRole('listbox',{name:'Tone',exact:true}).getByRole('option',{name:'On accent',exact:true}).click();
  await expect(preview.locator('figcaption')).toHaveAttribute('style',/background-color:/);
  await expect(textSource).toContainText('var(--vf-color-accent-background)');
  await expect(textSource).not.toContainText("from '@vyrnforge/react';");
  await semantics.click();
  await chooseDistantStudioOption(page, page.getByRole('listbox', { name: 'Semantic element', exact: true }).getByRole('option', { name: 'Time', exact: true }));
  await properties.getByRole('textbox',{name:'Machine-readable date or time'}).fill('2026-12-15');
  await expect(preview.locator('time')).toHaveAttribute('datetime','2026-12-15');
  await expect(textSource).toContainText('dateTime="2026-12-15"');
  await tone.click();
  await page.getByRole('listbox',{name:'Tone',exact:true}).getByRole('option',{name:'Default',exact:true}).click();
  await expect(preview.locator('time')).not.toHaveAttribute('style',/color:/);
  await expect(textSource).not.toContainText('tone=');
  await studio.getByRole('tab', { name: 'API', exact: true }).click();
  await expect(studio.getByRole('link', { name: /public React API/ })).toBeVisible();
  await expect(page.getByRole('link',{name:'Read Text usage guide',exact:true})).toHaveCount(0);
  await studio.getByRole('tab', { name: 'Playground', exact: true }).click();
  await choices.locator('[data-vf-docs-capability="component:code"]').click();
  await expect(choices.locator('[aria-pressed="true"]')).toHaveAttribute('data-vf-docs-capability', 'component:code');
  const codeStyle = properties.getByRole('button', { name: /^Text style/ });
  const inlineCode = preview.locator('code[data-vf-code]');
  await expect(inlineCode).not.toHaveAttribute('data-vf-text-variant', /.+/);
  await codeStyle.click();
  await chooseDistantStudioOption(page, page.getByRole('listbox', { name: 'Text style', exact: true }).getByRole('option', { name: 'Body large', exact: true }));
  await expect(inlineCode).toHaveAttribute('data-vf-text-variant', 'body-lg');
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('variant="body-lg"');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('typography-code-role-desktop.png')});
  await properties.getByRole('radio', { name: 'Block', exact: true }).check();
  await expect(codeStyle).toHaveCount(0);
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).not.toContainText('variant=');
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('CodeBlock');
  await expect(preview.locator('pre')).toHaveCount(1);
  await expect(preview.locator('code')).toHaveCount(1);
  await choices.locator('[data-vf-docs-capability="component:kbd"]').click();
  await expect(properties.getByRole('combobox', { name: 'Scenario', exact: true })).toHaveCount(0);
  await properties.getByRole('textbox', { name: 'Key label', exact: true }).fill('Shift');
  await expect(preview.locator('kbd')).toHaveText('Shift');
  await properties.getByRole('button', { name: /^Text style/ }).click();
  await chooseDistantStudioOption(page, page.getByRole('listbox', { name: 'Text style', exact: true })
    .getByRole('option', { name: 'Label medium', exact: true }));
  await expect(preview.locator('kbd')).toHaveAttribute('data-vf-text-variant', 'label-md');
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('variant="label-md"');
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('Shift');
  await properties.getByRole('button', { name: 'Reset playground' }).click();
  await expect(preview.locator('kbd')).toHaveText('Ctrl');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('typography-family-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => preview.evaluate(node => node.getBoundingClientRect().bottom)).toBeLessThanOrEqual(844);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('typography-family-mobile.png'), fullPage: true });
  await studio.getByRole('combobox', { name: 'Quick preview appearance' }).selectOption('dark');
  await studio.getByRole('combobox', { name: 'Quick preview direction' }).selectOption('rtl');
  await expect(studio.locator('.vf-docs-studio-viewport')).toHaveAttribute('dir', 'rtl');
  await expect(studio.locator('.vf-docs-studio-viewport')).toHaveAttribute('data-vf-theme', 'dark');
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({ path: testInfo.outputPath('typography-family-dark-rtl.png') });
  await studio.getByRole('button', { name: 'Reset preview environment' }).click();
  await expect(preview.locator('kbd')).toHaveText('Ctrl');
  await page.goto('/next/react/components/code/');
  await expect(page.locator('[data-vf-docs-studio-shell] [data-vf-docs-pinned-workspace]')).toHaveCount(1);
  await expect(page.locator('[data-vf-docs-capability="component:code"]')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/next/react/components/kbd/');
  await expect(page.locator('[data-vf-docs-studio-shell] [data-vf-docs-pinned-workspace]')).toHaveCount(1);
  await expect(page.locator('[data-vf-docs-capability="component:kbd"]')).toHaveAttribute('aria-pressed', 'true');
});

test('Media family preserves native image semantics and actual Avatar fallback', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/next/react/components/image/');
  const studio = page.locator('[data-vf-docs-family-studio]');
  const choices = studio.getByRole('group', { name: 'Media and identity capability' });
  const properties = studio.getByRole('region', { name: 'Properties', exact: true });
  const preview = studio.locator('[data-vf-docs-specimen-content]');
  const source = studio.getByRole('region', { name: 'Generated React usage' });
  await expect(page.locator('[data-vf-docs-workspace-shell]')).toHaveCount(1);
  await expect(studio).toHaveAttribute('data-vf-docs-family-rail', '');
  const sourcePicker=properties.getByRole('button',{name:/^Image source/});
  await sourcePicker.click();
  await page.getByRole('listbox',{name:'Image source'}).getByRole('option',{name:'Custom URL',exact:true}).click();
  await expect(properties.getByRole('textbox',{name:'Image URL',exact:true})).toBeVisible();
  await expect(properties.getByRole('textbox',{name:'Responsive sources (srcset)',exact:true})).toBeVisible();
  await sourcePicker.click();
  await page.getByRole('listbox',{name:'Image source'}).getByRole('option',{name:'Sample',exact:true}).click();
  await expect(properties.getByRole('textbox',{name:'Image URL',exact:true})).toHaveCount(0);
  await properties.getByRole('textbox', { name: 'Alternative text' }).fill('Landscape example');
  await expect(preview.locator('img')).toHaveAttribute('alt', 'Landscape example');
  await expect(source).toContainText('Landscape example');
  await expect(properties.getByRole('combobox', { name: 'Scenario' })).toHaveCount(0);
  await properties.getByRole('switch', { name: 'Decorative image' }).click();
  await expect(properties.getByRole('textbox',{name:'Alternative text'})).toHaveCount(0);
  await properties.getByRole('radio',{name:'Square (1:1)',exact:true}).check();
  await expect(preview.locator('img')).toHaveCSS('aspect-ratio','1 / 1');
  await expect(preview.locator('img')).not.toHaveAttribute('height');
  await expect(source).not.toContainText(/height=\{\d+\}/);
  await expect(source).toContainText('alt=""');
  await expect.poll(async()=>{const r=await preview.locator('img').boundingBox();return Math.abs(r.width-r.height);}).toBeLessThanOrEqual(2);
  await properties.getByRole('radio',{name:'Contain',exact:true}).check();
  await expect(preview.locator('img')).toHaveCSS('object-fit','contain');
  await expect(source).toContainText('objectFit');
  await expect(properties.getByRole('radiogroup',{name:'Image position'})).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.mouse.move(1,1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('media-image-refined-desktop.png'),fullPage:true,animations:'disabled'});
  await expect(preview.locator('img')).toHaveAttribute('alt', '');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('media-image-mobile.png'),fullPage:true,animations:'disabled'});
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/next/react/components/avatar/');
  await expect(choices.locator('[data-vf-docs-capability="component:avatar"]')).toHaveAttribute('aria-pressed','true');
  await expect(properties.getByRole('combobox',{name:'Scenario'})).toHaveCount(0);
  await properties.getByRole('radio',{name:'Image',exact:true}).check();
  const avatar = preview.locator('[data-vf-avatar]');
  await expect(avatar).toHaveAttribute('data-vf-avatar-appearance', 'image');
  await expect(avatar.locator('img')).toHaveJSProperty('complete', true);
  await expect(source).toContainText('appearance="image"');
  const imageSource=properties.getByRole('button',{name:/^Image source/});
  await imageSource.click();
  await page.getByRole('listbox',{name:'Image source'}).getByRole('option',{name:'Unavailable',exact:true}).click();
  await expect(avatar).toHaveAttribute('data-vf-avatar-appearance', 'letter');
  await expect(avatar).toHaveAccessibleName('Ada Lovelace');
  await properties.getByRole('radio', { name: 'Use icon', exact: true }).check();
  await expect(avatar).toHaveAttribute('data-vf-avatar-appearance', 'icon');
  await expect(source).toContainText('fallback="icon"');
  await studio.getByRole('tab', { name: 'API', exact: true }).click();
  await expect(studio.getByRole('table', { name: 'Public API declarations' })).toContainText('AvatarGroupProps');
  await studio.getByRole('tab', { name: 'Playground', exact: true }).click();
  await properties.getByRole('radio',{name:'Large (lg)',exact:true}).check();
  await expect(avatar).toHaveAttribute('data-vf-avatar-size','lg');
  await properties.getByRole('radio',{name:'Square',exact:true}).check();
  await expect(avatar).toHaveCSS('border-radius','0px');
  await page.keyboard.press('Escape');
  await page.mouse.move(1,1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('media-avatar-refined-desktop.png'),fullPage:true,animations:'disabled'});
  const groupChoice=choices.getByRole('button',{name:'AvatarGroup',exact:true});
  await groupChoice.click();
  await expect(groupChoice).toHaveAttribute('aria-pressed','true');
  await expect(properties.getByRole('radiogroup',{name:'Presentation'})).toHaveCount(0);
  await expect(properties.getByRole('radiogroup',{name:'Avatar content'})).toHaveCount(0);
  const group = preview.getByRole('list', { name: 'Design team' });
  await expect(group.getByRole('listitem')).toHaveCount(4);
  await expect(group.getByRole('img', { name: '+3', exact: true })).toBeVisible();
  const overflowLabel=properties.getByRole('textbox',{name:'Overflow label template',exact:true});
  await overflowLabel.fill('{count} more reviewers');
  await expect(group.getByRole('img',{name:'3 more reviewers',exact:true})).toHaveText('+3');
  await expect(source).toContainText('formatOverflow={(count) => "{count} more reviewers"');
  const limitMembers=properties.getByRole('switch',{name:'Limit visible members',exact:true});
  await expect(limitMembers).toBeChecked();
  await limitMembers.click();
  await expect(properties.getByRole('spinbutton',{name:'Maximum visible members'})).toHaveCount(0);
  await expect(group.getByRole('listitem')).toHaveCount(5);
  await expect(group.getByRole('img',{name:'2 more reviewers',exact:true})).toHaveText('+2');
  await expect(source).not.toContainText('limit={');
  await properties.getByRole('spinbutton',{name:'Additional members'}).fill('0');
  await expect(group.getByRole('listitem')).toHaveCount(4);
  await expect(group.locator('[data-vf-avatar-overflow]')).toHaveCount(0);
  await expect(source).not.toContainText('total={');
  await properties.getByRole('spinbutton',{name:'Additional members'}).fill('2');
  await expect(limitMembers).not.toBeChecked();
  await limitMembers.click();
  await properties.getByRole('spinbutton',{name:'Maximum visible members'}).fill('3');
  await overflowLabel.fill('');
  await expect(group.getByRole('img',{name:'+3',exact:true})).toBeVisible();
  await expect(source).not.toContainText('formatOverflow=');
  await expect(source).toContainText('AvatarGroup');
  await expect(studio.getByRole('button', { name: 'Inspect measurements' })).toHaveCount(0);
  await expect(properties.getByRole('spinbutton', { name: 'Maximum visible members' })).toHaveAttribute('max', '4');
  await expect(properties.getByRole('spinbutton', { name: 'Additional members' })).toHaveValue('2');
  const members = properties.getByRole('group', { name: 'Members', exact: true });
  await members.getByRole('button', { name: 'Edit item 1: Ada Lovelace' }).click();
  await members.getByRole('textbox', { name: 'Member name', exact: true }).fill('Alex Chen');
  await expect(group.getByRole('img', { name: 'Alex Chen' })).toBeVisible();
  await expect(source).toContainText('Alex Chen');
  await expect(studio.getByRole('radiogroup',{name:'Size',exact:true})).toHaveCount(1);
  await expect(members.getByRole('radiogroup',{name:'Size',exact:true})).toHaveCount(0);
  await members.getByRole('button', { name: 'Move item 1 down' }).click();
  await expect(group.getByRole('listitem').first()).toContainText('GH');
  await members.getByRole('button', { name: 'Add item' }).click();
  await expect(source).toContainText('New member');
  await expect(group.getByRole('img', { name: '+4', exact: true })).toBeVisible();
  await expect(source).toContainText('total={7}');
  await properties.getByRole('radio',{name:'Small (sm)',exact:true}).check();
  for (const avatar of await group.locator('[data-vf-avatar]').all()) await expect(avatar).toHaveAttribute('data-vf-avatar-size','sm');
  await properties.getByRole('radio',{name:'Medium gap',exact:true}).check();
  await expect(group).toHaveAttribute('data-vf-avatar-group-spacing','md');
  await page.keyboard.press('Escape');
  await page.mouse.move(1,1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('avatar-group-desktop.png'), fullPage: true,animations:'disabled' });
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('media-avatar-group-refined-mobile.png'),fullPage:true});
  await page.setViewportSize({width:1440,height:900});
  await choices.locator('[data-vf-docs-capability="component:icon"]').click();
  await properties.getByRole('combobox', { name: 'Scenario' }).selectOption('Filled heart');
  await expect(source).toContainText('heartIcon');
  await expect(source).toContainText('Favorite');
  const heart = preview.locator('[data-vf-icon-name="heart"]');
  await expect(properties.getByRole('radio',{name:'Accent',exact:true})).toBeChecked();
  const accentColor = await heart.evaluate(node=>getComputedStyle(node).color);
  await properties.getByRole('radio',{name:'Normal',exact:true}).check();
  await expect.poll(()=>heart.evaluate(node=>getComputedStyle(node).color)).not.toBe(accentColor);
  await expect(source).toContainText('tone="text"');
  await expect(studio.getByRole('tab', { name: 'Events', exact: true })).toHaveCount(0);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('media-family-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await page.evaluate(() => window.scrollTo(0, 0));
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('media-family-mobile.png'), fullPage: true });
});

test('Tags and indicators use purposeful conditional properties and editable collections', async ({page}, testInfo) => {
  test.setTimeout(120_000);
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/next/react/components/badge/');
  const studio=page.locator('[data-vf-docs-family-studio]');
  const choices=studio.getByRole('group',{name:'Tags and indicators capability'});
  const properties=studio.getByRole('region',{name:'Properties',exact:true});
  const preview=studio.locator('[data-vf-docs-specimen-content]');
  const source=studio.getByRole('region',{name:'Generated React usage'});
  const visual = name => properties.getByRole('radio',{name,exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
  const capture = async name => {
    await page.mouse.move(0,0);
    await page.evaluate(() => window.scrollTo(0,0));
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath(name+'-desktop.png'),fullPage:true});
    await page.setViewportSize({width:390,height:844});
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath(name+'-mobile.png'),fullPage:true});
    await page.setViewportSize({width:1440,height:900});
  };
  await capture('badge-studio');
  await visual('Dot');
  await expect(properties.getByRole('spinbutton',{name:'Count',exact:true})).toHaveCount(0);
  await expect(preview.locator('[data-vf-badge]')).toHaveAttribute('data-vf-badge-variant','dot');
  await visual('Text');
  await expect(properties.getByRole('spinbutton',{name:'Maximum display count'})).toHaveCount(0);
  await properties.getByRole('textbox',{name:'Indicator text'}).fill('Beta');
  await expect(preview.locator('[data-vf-badge-indicator]')).toHaveText('Beta');
  await expect(source).toContainText('badgeContent="Beta"');
  await expect(preview.getByRole('button',{name:'Inbox, Beta'})).toBeVisible();
  await visual('Bottom start');
  const badge=preview.locator('[data-vf-badge]');
  const indicator=badge.locator('[data-vf-badge-indicator]');
  await expect(badge).toHaveAttribute('data-vf-badge-horizontal','start');
  await expect(badge).toHaveAttribute('data-vf-badge-vertical','bottom');
  await expect(indicator).toHaveAttribute('aria-hidden','true');
  const horizontalDelta=async()=>{const [a,b]=await Promise.all([badge.boundingBox(),indicator.boundingBox()]);return b.x+b.width/2-(a.x+a.width/2);};
  await expect.poll(horizontalDelta).toBeLessThan(0);
  await page.evaluate(()=>{document.documentElement.dir='rtl';});
  await expect.poll(horizontalDelta).toBeGreaterThan(0);
  await page.evaluate(()=>{document.documentElement.dir='ltr';});
  await visual('Number');
  await properties.getByRole('spinbutton',{name:'Count',exact:true}).fill('127');
  await expect(indicator).toHaveText('99+');
  await expect(preview.getByRole('button',{name:'Inbox, 127 unread messages'})).toBeVisible();
  await choices.locator('[data-vf-docs-capability="component:chip"]').click();
  await properties.getByRole('radio',{name:'Selectable',exact:true}).check();
  const chip=preview.getByRole('button',{name:'Engineering',exact:true});
  await expect(chip).toHaveAttribute('aria-pressed','false');
  await chip.click();
  await expect(chip).toHaveAttribute('aria-pressed','true');
  await expect(source).toContainText('onSelectedChange={setSelected}');
  await visual('Outlined');
  await visual('Avatar');
  await expect(source).toContainText('leading={<Avatar');
  await properties.getByRole('checkbox',{name:'Removable',exact:true}).check();
  const removeChip=preview.getByRole('button',{name:'Remove Engineering'});
  await expect(removeChip).toBeVisible();
  const removeBounds=await removeChip.boundingBox();
  expect(removeBounds.width).toBeGreaterThanOrEqual(24);
  expect(removeBounds.height).toBeGreaterThanOrEqual(24);
  await capture('chip-studio');
  await removeChip.focus();
  await page.keyboard.press('Enter');
  await expect(preview.getByRole('button',{name:'Restore'})).toBeFocused();
  await preview.getByRole('button',{name:'Restore'}).click();
  await expect(chip).toBeFocused();
  await choices.locator('[data-vf-docs-capability="component:tag-group"]').click();
  const group=preview.getByRole('list',{name:'Project tags'});
  await expect(group.getByRole('listitem')).toHaveCount(3);
  await expect(group.locator('[data-vf-chip]')).toHaveCount(3);
  await expect(source).toContainText('onRemove');
  await capture('tag-group-studio');
  await group.getByRole('button',{name:'Remove Design'}).focus();
  await page.keyboard.press('Enter');
  await expect(group.getByRole('button',{name:'Remove Engineering'})).toBeFocused();
  await group.getByRole('button',{name:'Remove Engineering'}).click();
  await group.getByRole('button',{name:'Remove Research'}).click();
  await expect(group.getByRole('listitem')).toHaveCount(0);
  await expect(group).toBeFocused();
  const tags=properties.getByRole('group',{name:'Tags',exact:true});
  await tags.getByRole('button',{name:'Add item'}).click();
  await tags.getByRole('textbox',{name:'Tag label'}).fill('Release ready');
  await expect(group.getByRole('button',{name:'Remove Release ready'})).toBeVisible();
  await expect(source).toContainText('Release ready');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('tags-family-desktop.png'),fullPage:true});
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('tags-family-mobile.png'),fullPage:true});
  await page.goto('/next/react/components/chip/');
  await expect(page.locator('[data-vf-docs-capability="component:chip"]')).toHaveAttribute('aria-pressed','true');
  await page.goto('/next/react/components/tag-group/');
  await expect(page.locator('[data-vf-docs-capability="component:tag-group"]')).toHaveAttribute('aria-pressed','true');
});

// The compact documentation experience ends at the workspace. No appended
// article, example iframe or duplicate navigation, even on focused routes.
test('all admitted component guides end at one Studio and preserve runnable example destinations', async ({page,browser},testInfo) => {
  test.setTimeout(120_000);
  await page.setViewportSize({width:1440,height:900});
  const paths = ['button','toggle-button','toggle-group','split-button','text','code','kbd','image','avatar','icon','badge','chip','tag-group'].map(component=>'components/'+component+'/');
  for (const route of paths) {
    await page.goto('/next/react/'+route);
    const article=page.locator('.vf-docs-compact-component');
    await expect(article).toHaveCount(1);
    await expect(article.locator(':scope > *')).toHaveCount(2);
    await expect(article.locator('.vf-docs-gallery-guidance, .vf-docs-example, iframe')).toHaveCount(0);
    await expect(page.getByRole('navigation',{name:'On this page'})).toHaveCount(0);
    await expect(page.locator('[data-vf-docs-workspace-shell]')).toHaveCount(1);
    await expect(article.locator('[data-vf-docs-studio-knowledge]')).toHaveCount(1);
  }
  await page.goto('/next/react/components/text/');
  const studio=page.locator('[data-vf-docs-family-studio]');
  await studio.getByRole('tab',{name:'API',exact:true}).click();
  await studio.getByText('Runnable examples',{exact:true}).click();
  const example=studio.getByRole('list',{name:'Runnable examples'}).getByRole('link').first();
  await expect(example).toBeVisible();
  const href=await example.getAttribute('href');
  expect(href).toContain('examples/typography/text/');
  await example.click();
  await expect(page).toHaveURL(/examples\/typography\/text\//);
  await page.goto('/next/react/components/text/#react-typography-text-basic');
  await expect(page).toHaveURL(/examples\/typography\/text\/$/);
  await page.goto('/next/react/components/text/');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('studio-only-typography-desktop.png'),fullPage:true});
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('studio-only-typography-mobile.png'),fullPage:true});
  const noJs=await browser.newContext({javaScriptEnabled:false});
  try {
    const fallback=await noJs.newPage();
    await fallback.goto('/next/react/components/text/');
    await expect(fallback.locator('.vf-docs-compact-component > *')).toHaveCount(2);
    await fallback.locator('#studio-api > summary').click();
    await fallback.getByText('Runnable examples',{exact:true}).click();
    await expect(fallback.getByRole('list',{name:'Runnable examples'}).getByRole('link').first()).toBeVisible();
  } finally { await noJs.close(); }
});


test('Modal family shares the compact workspace on every focused route', async ({ page, request }, testInfo) => {
  test.setTimeout(120_000);
  for (const id of ['dialog', 'alert-dialog', 'drawer', 'backdrop']) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/next/react/components/' + id + '/');
    const studio = page.locator('[data-vf-docs-family-studio]');
    await expect(studio).toHaveAttribute('data-vf-docs-family-rail', '');
    await expect(studio.locator('[data-vf-docs-capability="component:' + id + '"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(studio.locator('[data-vf-docs-capability]')).toHaveCount(4);
    await expect(studio.locator('[data-vf-docs-preview-header]')).toHaveCount(1);
    await expect(studio.getByRole('radiogroup', { name: 'Quick preview width' })).toHaveCount(1);
    await expect(studio.getByRole('radiogroup', { name: 'Quick preview appearance' })).toHaveCount(1);
    await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/' + id);
    if (id === 'backdrop') {
      await expect(studio.getByRole('tab', { name: 'Events', exact: true })).toHaveCount(0);
      const action = studio.getByRole('button', { name: 'View statement', exact: true });
      await expect(action).toBeEnabled();
      await action.click();
      await expect(action).toBeFocused();
      await expect(studio.getByRole('dialog')).toHaveCount(0);
    } else {
      const scenario = studio.getByRole('combobox', { name: 'Scenario' });
      await scenario.selectOption('Minimal composition');
      await expect(studio.getByRole('checkbox', { name: 'Header', exact: true })).not.toBeChecked();
      await studio.getByRole('button', { name: 'Reset playground' }).click();
      await expect(studio.getByRole('checkbox', { name: 'Header', exact: true })).toBeChecked();
      const trigger = studio.getByRole('button', { name: 'Open ' + id.replace('-', ' '), exact: true });
      await trigger.click();
      const modal = studio.locator('[data-vf-' + id + '-root]');
      await expect(modal).toBeVisible();
      if (process.env.VF_DOCS_VISUAL_REVIEW === '1') {
        await page.screenshot({ path: testInfo.outputPath('modal-family-' + id + '-open-desktop.png'), animations: 'disabled' });
      }
      await modal.getByRole('button', { name: id === 'alert-dialog' ? 'Cancel' : 'Close', exact: true }).click();
      await expect(modal).toBeHidden();
      await expect(trigger).toBeFocused();
      await studio.getByRole('tab', { name: 'Events', exact: true }).click();
      const events = studio.getByRole('table', { name: 'Preview events' });
      await expect(events.getByRole('row').filter({ hasText: 'onDismissRequest' })).toContainText('"reason":"close-control"');
      await expect(events.getByRole('row').filter({ hasText: 'onOpenChange' })).toContainText('"open":false');
      await studio.getByRole('tab', { name: 'Playground', exact: true }).click();
      if (id === 'dialog') {
        await studio.getByRole('radiogroup', { name:'Initial focus', exact:true }).getByRole('radio',{name:'content',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
        await studio.getByRole('checkbox', { name:'Prevent incidental dismissal', exact:true }).check();
        await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('initialFocusRef={contentRef}');
        await trigger.click();
        await expect(modal.getByRole('group',{name:'Task content',exact:true})).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(modal).toBeVisible();
        await modal.screenshot({path:testInfo.outputPath('dialog-content-focus-dismissal-policy.png'),animations:'disabled'});
        await modal.getByRole('button',{name:'Close',exact:true}).click();
        await expect(modal).toBeHidden();
        await expect(trigger).toBeFocused();
        await studio.getByRole('tab',{name:'Events',exact:true}).click();
        await expect(events).toContainText('"reason":"escape","defaultPrevented":true');
        await studio.getByRole('tab',{name:'Playground',exact:true}).click();
        await studio.getByRole('button',{name:'Reset playground'}).click();
      }
    }
    await studio.getByRole('tab', { name: 'API', exact: true }).click();
    await expect(studio.getByRole('tab', { name: 'API', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect.poll(async () => (await request.get('/next/react/api/components/' + id + '/')).status()).toBe(200);
    await studio.getByText('Runnable examples', { exact: true }).click();
    const example = studio.getByRole('list', { name: 'Runnable examples' }).getByRole('link').first();
    await expect(example).toBeVisible();
    const exampleUrl = new URL(await example.getAttribute('href'), page.url());
    expect((await request.get(exampleUrl.pathname)).ok()).toBe(true);
    await studio.getByRole('tab', { name: 'Playground', exact: true }).click();
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('modal-family-' + id + '-desktop.png'), animations: 'disabled' });
    await page.setViewportSize({ width: 375, height: 900 });
    await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('modal-family-' + id + '-mobile.png'), animations: 'disabled' });
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1' && id !== 'backdrop') {
      await studio.getByRole('radiogroup', { name: 'Quick preview appearance' }).getByRole('radio', { name: 'Dark preview', exact: true }).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      await studio.getByRole('radiogroup', { name: 'Quick preview direction' }).getByRole('radio', { name: 'RTL', exact: true }).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      const trigger = studio.getByRole('button', { name: 'Open ' + id.replace('-', ' '), exact: true });
      await trigger.click();
      const modal = studio.locator('[data-vf-' + id + '-root]');
      await expect(modal).toBeVisible();
      await expect(modal).toHaveCSS('direction', 'rtl');
      await expect(modal.locator('bdi').first()).toHaveCSS('direction', 'ltr');
      await expect(modal.locator('bdi').nth(1)).toHaveCSS('direction', 'ltr');
      await page.screenshot({ path: testInfo.outputPath('modal-family-' + id + '-open-mobile-dark-rtl.png'), animations: 'disabled' });
      await modal.getByRole('button', { name: id === 'alert-dialog' ? 'Cancel' : 'Close', exact: true }).click();
      await expect(modal).toBeHidden();
      await expect(trigger).toBeFocused();
      // A shorter phone viewport forces the realistic details preset to demonstrate
      // bounded body scrolling while the dismissal action stays reachable.
      await page.setViewportSize({ width: 375, height: 640 });
      await studio.getByRole('combobox', { name: 'Scenario' }).selectOption('Scrollable details');
      await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('Retention');
      await trigger.click();
      await expect(modal).toBeVisible();
      const details = modal.getByRole('region', { name: 'Details' });
      const dismiss = modal.getByRole('button', { name: id === 'alert-dialog' ? 'Cancel' : 'Close', exact: true });
      await expect(details).toContainText('Data handling');
      await expect(details.locator('bdi').first()).toHaveCSS('direction', 'ltr');
      await expect.poll(() => details.evaluate(el => el.scrollHeight - el.clientHeight)).toBeGreaterThan(0);
      await expect(dismiss).toBeInViewport();
      await page.screenshot({ path: testInfo.outputPath('modal-family-' + id + '-scroll-top-mobile-dark-rtl.png'), animations: 'disabled' });
      await details.evaluate(el => { el.scrollTop = el.scrollHeight; });
      await expect.poll(() => details.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
      await expect(dismiss).toBeInViewport();
      await page.screenshot({ path: testInfo.outputPath('modal-family-' + id + '-scroll-bottom-mobile-dark-rtl.png'), animations: 'disabled' });
      await dismiss.click();
      await expect(modal).toBeHidden();
      await expect(trigger).toBeFocused();
      await studio.getByRole('button', { name: 'Reset playground' }).click();
    }
    const next = id === 'dialog' ? 'drawer' : 'dialog';
    const capability = studio.locator('[data-vf-docs-capability="component:' + next + '"]');
    await capability.focus();
    await capability.press('Enter');
    await expect(capability).toHaveAttribute('aria-pressed', 'true');
    await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/' + next);
  }
});


// Representative popup and inline command callbacks. Menu shortcut composition
// has a dedicated Studio test; all command keyboard contracts are product-owned.
for (const [id, viewport] of [
  ['context-menu', {width:1440,height:1000}],
  ['toolbar', {width:375,height:900}],
]) {
  test('Command family focused workspace: ' + id, async ({ page, request }, testInfo) => {
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    await page.goto('/next/react/components/' + id + '/');
    const studio = page.locator('[data-vf-docs-family-studio]');
    await expect(studio).toHaveAttribute('data-vf-docs-family-rail', '');
    await expect(studio.locator('[data-vf-docs-capability]')).toHaveCount(4);
    await expect(studio.locator('[data-vf-docs-capability="component:' + id + '"]')).toHaveAttribute('aria-pressed','true');
    await expect(studio.locator('[data-vf-docs-preview-header]')).toHaveCount(1);
    await expect(studio.getByRole('radiogroup',{name:'Quick preview width'})).toHaveCount(1);
    await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('@vyrnforge/react/' + id);
    const scenario = studio.getByRole('combobox',{name:'Scenario',exact:true});
    const preset = id === 'toolbar' ? 'Disabled command' : 'Disabled action';
    await scenario.selectOption(preset);
    const disabled = id === 'toolbar' ? studio.getByRole('switch',{name:'Disable Italic',exact:true}) :
      studio.getByRole('checkbox',{name:'Disable Archive',exact:true});
    await expect(disabled).toBeChecked();
    if (id === 'toolbar') {
      const toolbar = studio.getByRole('region',{name:/ preview$/}).getByRole('toolbar',{name:'Formatting'});
      await expect(toolbar.getByRole('button',{name:'Italic',exact:true})).toBeDisabled();
      const bold = toolbar.getByRole('button',{name:'Bold',exact:true});
      await bold.focus();
      await bold.press('ArrowRight');
      await expect(toolbar.getByRole('button',{name:'Link',exact:true})).toBeFocused();
    }
    await studio.getByRole('button',{name:'Reset playground'}).click();
    await expect(disabled).not.toBeChecked();
    if(viewport.width < 400) {
      await studio.getByRole('radiogroup',{name:'Quick preview appearance'}).getByRole('radio',{name:'Dark preview',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      await studio.getByRole('radiogroup',{name:'Quick preview direction'}).getByRole('radio',{name:'RTL',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
    }
    const preview = studio.getByRole('region',{name:/ preview$/});
    await page.mouse.move(0,0);
    await preview.focus();
    await expect(page.locator('[popover]:popover-open')).toHaveCount(0);
    let trigger, surface, action, eventName, payload;
    if (id === 'toolbar') {
      const toolbar = preview.getByRole('toolbar',{name:'Formatting'});
      await expect(toolbar).toHaveCSS('direction',viewport.width < 400 ? 'rtl' : 'ltr');
      const bold = toolbar.getByRole('button',{name:'Bold',exact:true});
      const italic = toolbar.getByRole('button',{name:'Italic',exact:true});
      await bold.focus();
      await bold.press(viewport.width < 400 ? 'ArrowLeft' : 'ArrowRight');
      await expect(italic).toBeFocused();
      await italic.press('Enter');
      eventName='onClick'; payload='italic';
    } else {
      trigger = preview.getByRole('group',{name:'Project file',exact:true});
      await trigger.focus();
      await trigger.press('Shift+F10');
      surface = preview.getByRole('menu',{name:'File commands',exact:true});
      action = surface.getByRole('menuitem',{name:'Open',exact:true});
      await expect(preview.getByRole('button',{name:'File actions',exact:true})).toBeEnabled();
      eventName='onSelect'; payload='open';
    }
    if (surface) {
      await expect(surface).toBeVisible();
      await expect.poll(()=>surface.evaluate(node=>node.matches(':popover-open'))).toBe(true);
      await expect.poll(()=>surface.evaluate(node=>{
        const rect=node.getBoundingClientRect();
        return rect.left>=-1&&rect.right<=innerWidth+1&&rect.top>=-1&&rect.bottom<=innerHeight+1;
      })).toBe(true);
      if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath(id+'-commands-open-'+viewport.width+'.png')});
      await action.focus();
      await action.press('Enter');
      await expect(surface).toBeHidden();
      await expect(trigger).toBeFocused();
    }
    await studio.getByRole('tab',{name:'Events',exact:true}).click();
    const events=studio.getByRole('table',{name:'Preview events'});
    await expect(events.getByRole('row').filter({hasText:eventName})).toContainText('"action":"'+payload+'"');
    await expect(events).not.toContainText('Preview value changed');
    await studio.getByRole('tab',{name:'API',exact:true}).click();
    await studio.getByText('Runnable examples',{exact:true}).click();
    const example=studio.getByRole('list',{name:'Runnable examples'}).getByRole('link').first();
    await expect(example).toBeVisible();
    const examplePath = new URL(await example.getAttribute('href'), page.url()).pathname;
    expect((await request.get(examplePath)).ok(), examplePath).toBe(true);
    await studio.getByRole('tab',{name:'Playground',exact:true}).click();
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath(id+'-commands-workspace-'+viewport.width+'.png')});
  });
}


// A focused capability can be the last item of an overflowing mobile rail.
// The shared rail must reveal it without moving focus or scrolling the page.
test('Compact capability rail reveals active items on focused routes and resize', async ({page},testInfo)=>{
  await page.setViewportSize({width:375,height:900});
  await page.goto('/next/react/components/toolbar/');
  const studio=page.locator('[data-vf-docs-family-studio]');
  const rail=studio.locator('.vf-docs-capability-explorer');
  const toolbar=rail.locator('[data-vf-docs-capability="component:toolbar"]');
  await expect(toolbar).toBeEnabled();
  await expect(toolbar).toHaveAttribute('aria-pressed','true');
  const visible=()=>rail.evaluate(node=>{
    const item=node.querySelector('[aria-pressed="true"]');
    if(!item)return false;
    const r=item.getBoundingClientRect(),g=node.getBoundingClientRect();
    const left=g.left+node.clientLeft,right=left+node.clientWidth;
    return r.left>=left-1&&r.right<=right+1;
  });
  await expect.poll(visible).toBe(true);
  await page.setViewportSize({width:1440,height:1000});
  await page.setViewportSize({width:375,height:900});
  await expect.poll(visible).toBe(true);
  const menu=rail.locator('[data-vf-docs-capability="component:menu"]');
  await menu.focus();
  await menu.press('Enter');
  await expect(menu).toHaveAttribute('aria-pressed','true');
  await expect(menu).toBeFocused();
  await expect.poll(visible).toBe(true);
  await toolbar.focus();
  await toolbar.press('Enter');
  await expect(toolbar).toBeFocused();
  await expect.poll(visible).toBe(true);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('toolbar-active-rail-mobile.png')});
});


// One native checked callback, one value callback and one embedded form.
// Native choice validation and Switch color binding have separate evidence.
for (const [id, viewport] of [
  ['checkbox', {width:1440,height:1000}],
  ['segmented-control', {width:375,height:900}],
  ['checkbox-group', {width:375,height:900}],
]) {
  test('Choice family focused workspace: '+id, async({page,request},testInfo)=>{
    test.setTimeout(120_000);
    const pattern=id==='checkbox-group';
    await page.setViewportSize(viewport);
    await page.goto('/next/react/'+(pattern?'patterns/':'components/')+id+'/');
    const studio=page.locator('[data-vf-docs-family-studio]');
    await expect(studio).toHaveAttribute('data-vf-docs-family-rail','');
    await expect(studio.locator('[data-vf-docs-capability]')).toHaveCount(6);
    const selected=studio.locator('[data-vf-docs-capability="'+(pattern?'pattern:':'component:')+id+'"]');
    await expect(selected).toHaveAttribute('aria-pressed','true');
    if(pattern){
      const example='checkbox-group/preferences';
      await studio.getByRole('combobox',{name:'Pattern example'}).selectOption(example);
      const frame=studio.frameLocator('iframe[title^="Family pattern:"]');
      const source=studio.getByRole('region',{name:'React example source'});
      await expect(source).toContainText('@vyrnforge/react/checkbox');
      const copy=studio.getByRole('button',{name:'Copy code',exact:true});
      await expect(copy).toBeVisible();
      await expect.poll(()=>copy.evaluate(node=>{
        const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
        while(walker.nextNode()){
          if(walker.currentNode.textContent.trim()==='Copy'){
            const range=document.createRange();
            range.selectNodeContents(walker.currentNode);
            return range.getClientRects().length;
          }
        }
        return 0;
      })).toBe(1);
      await expect.poll(()=>studio.getByRole('tablist',{name:'Playground sections'}).evaluate(list=>{
        const tabs=[...list.querySelectorAll('[role="tab"]')].map(tab=>tab.getBoundingClientRect());
        const bounds=list.getBoundingClientRect();
        return tabs.length===4&&tabs.every((rect,i)=>rect.width>0&&rect.left>=bounds.left-1&&rect.right<=bounds.right+1&&tabs.slice(0,i).every(other=>{
          const verticalGap=Math.max(rect.top-other.bottom,other.top-rect.bottom);
          const horizontalGap=Math.max(rect.left-other.right,other.left-rect.right);
          return verticalGap>=3||horizontalGap>=4;
        }));
      })).toBe(true);
      await frame.getByRole('checkbox',{name:'SMS',exact:true}).check();
      await frame.getByRole('button',{name:'Save preferences',exact:true}).click();
      await expect(frame.getByRole('status')).toContainText('email, sms');
      await frame.getByRole('button',{name:'Reset',exact:true}).click();
      await expect(frame.getByRole('checkbox',{name:'SMS',exact:true})).not.toBeChecked();
      await expect(studio.getByRole('tab',{name:'Events',exact:true})).toHaveCount(0);
      await expect(studio.getByRole('button',{name:'Inspect measurements',exact:true})).toHaveCount(0);
      await studio.getByRole('tab',{name:'API',exact:true}).click();
      await expect(studio.getByText('Composition contract',{exact:true})).toBeVisible();
      await expect(studio.getByText(/no standalone component API/)).toBeVisible();
      await studio.getByRole('combobox',{name:'Referenced component API'}).selectOption('component:checkbox');
      await expect(studio.getByRole('link',{name:/public React API/})).toBeVisible();
    }else{
      const preview=studio.getByRole('region',{name:/ preview$/});
      await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('@vyrnforge/react/'+id);
      const scenario=studio.getByRole('combobox',{name:'Scenario',exact:true});
      if(viewport.width<400){
        await studio.getByRole('radiogroup',{name:'Quick preview appearance'}).getByRole('radio',{name:'Dark preview',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
        await studio.getByRole('radiogroup',{name:'Quick preview direction'}).getByRole('radio',{name:'RTL',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      }
      let callback='onChange',payload='"checked":true';
      if(id==='checkbox'){
        await scenario.selectOption('Mixed selection');
        const control=preview.getByRole('checkbox',{name:'Include a gift receipt',exact:true});
        await expect.poll(()=>control.evaluate(node=>node.indeterminate)).toBe(true);
        await control.focus();
        await control.press('Space');
        await expect(control).toBeChecked();
        await expect.poll(()=>control.evaluate(node=>node.indeterminate)).toBe(false);
      }else{
        await scenario.selectOption('Grid selected');
        const control=preview.getByRole('radio',{name:'Grid',exact:true});
        await expect(control).toBeChecked();
        await control.focus();
        await control.press('ArrowUp');
        await expect(preview.getByRole('radio',{name:'List',exact:true})).toBeChecked();
        callback='onValueChange';payload='"value":"List"';
      }
      await studio.getByRole('tab',{name:'Events',exact:true}).click();
      const events=studio.getByRole('table',{name:'Preview events'});
      await expect(events).toContainText(callback);
      await expect(events).toContainText(payload);
      await expect(events).not.toContainText('Preview value changed');
      await studio.getByRole('tab',{name:'API',exact:true}).click();
    }
    await studio.getByText('Runnable examples',{exact:true}).click();
    const example=studio.getByRole('list',{name:'Runnable examples'}).getByRole('link').first();
    await expect(example).toBeVisible();
    const examplePath = new URL(await example.getAttribute('href'), page.url()).pathname;
    expect((await request.get(examplePath)).ok(), examplePath).toBe(true);
    await studio.getByRole('tab',{name:'CSS',exact:true}).click();
    await expect(studio.getByRole('tabpanel',{name:'CSS',exact:true})).toBeVisible();
    await studio.getByRole('tab',{name:'Standards',exact:true}).click();
    await expect(studio.getByRole('tabpanel',{name:'Standards',exact:true})).toBeVisible();
    await studio.getByRole('tab',{name:'Playground',exact:true}).click();
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath(id+'-choice-workspace-'+viewport.width+'.png')});
  });
}

// Distinct numeric bindings need one representative consumer journey each.
for (const [id, viewport] of [
  ['slider', {width:1440,height:1000}],
  ['range-slider', {width:375,height:900}],
  ['rating', {width:1440,height:1000}],
]) {
  test('Range and rating family focused workspace: '+id, async({page,request},testInfo)=>{
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    await page.goto('/next/react/components/'+id+'/');
    const studio=page.locator('[data-vf-docs-family-studio]');
    await expect(studio).toHaveAttribute('data-vf-docs-family-rail','');
    await expect(studio.locator('[data-vf-docs-capability]')).toHaveCount(3);
    await expect(studio.locator('[data-vf-docs-capability="component:'+id+'"]')).toHaveAttribute('aria-pressed','true');
    const preview=studio.getByRole('region',{name:/ preview$/});
    await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('@vyrnforge/react/'+id);
    if(viewport.width<400){
      await studio.getByRole('radiogroup',{name:'Quick preview appearance'}).getByRole('radio',{name:'Dark preview',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      await studio.getByRole('radiogroup',{name:'Quick preview direction'}).getByRole('radio',{name:'RTL',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
    }
    const scenario=studio.getByRole('combobox',{name:'Scenario',exact:true});
    let callback='onValueChange',payload;
    if(id==='slider'){
      await scenario.selectOption('Stepped with labels');
      const control=preview.getByRole('slider',{name:'Volume',exact:true});
      await control.focus();
      await control.press('Home');
      await expect(control).toHaveValue('0');
      callback='onChange';payload='"value":0';
    }else if(id==='range-slider'){
      await scenario.selectOption('Narrow range');
      const lower=preview.getByRole('slider',{name:'Minimum price',exact:true});
      const upper=preview.getByRole('slider',{name:'Maximum price',exact:true});
      await expect(lower).toHaveValue('40');
      await expect(upper).toHaveValue('60');
      await lower.focus();
      await lower.press('Home');
      await expect(lower).toHaveValue('0');
      await expect(upper).toHaveValue('60');
      payload='"value":[0,60]';
    }else{
      await scenario.selectOption('Half stars');
      const control=preview.getByRole('radio',{name:'4',exact:true});
      await control.focus();
      await control.press('Space');
      await expect(control).toBeChecked();
      payload='"value":4';
    }
    await studio.getByRole('tab',{name:'Events',exact:true}).click();
    const events=studio.getByRole('table',{name:'Preview events'});
    await expect(events).toContainText(callback);
    await expect(events).toContainText(payload);
    await expect(events).not.toContainText('Preview value changed');
    await studio.getByRole('tab',{name:'API',exact:true}).click();
    await studio.getByText('Runnable examples',{exact:true}).click();
    const example=studio.getByRole('list',{name:'Runnable examples'}).getByRole('link').first();
    await expect(example).toBeVisible();
    const examplePath = new URL(await example.getAttribute('href'), page.url()).pathname;
    expect((await request.get(examplePath)).ok(), examplePath).toBe(true);
    await studio.getByRole('tab',{name:'CSS',exact:true}).click();
    await expect(studio.getByRole('tabpanel',{name:'CSS',exact:true})).toBeVisible();
    await studio.getByRole('tab',{name:'Standards',exact:true}).click();
    await expect(studio.getByRole('tabpanel',{name:'Standards',exact:true})).toBeVisible();
    await studio.getByRole('tab',{name:'Playground',exact:true}).click();
    if(id==='rating'){
      await scenario.selectOption('Read-only hearts');
      await expect(preview.getByRole('img',{name:/Product quality/})).toBeVisible();
      await expect(preview.getByRole('radio')).toHaveCount(0);
    }
    if(id==='slider'){
      const invalid=studio.getByRole('region',{name:'Properties',exact:true}).getByRole('checkbox',{name:'Invalid',exact:true});
      await invalid.check();
      const control=preview.getByRole('slider',{name:'Volume',exact:true});
      await expect(control).toHaveAttribute('aria-invalid','true');
      await expect(control).toHaveAccessibleDescription('Choose a permitted value.');
      await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('aria-describedby={errorId}');
      await invalid.uncheck();
      await expect(control).not.toHaveAttribute('aria-invalid','true');
      await expect(control).not.toHaveAttribute('aria-describedby');
    }
    if(id==='range-slider'){
      await scenario.selectOption('Disabled');
      await expect(preview.getByRole('slider',{name:'Minimum price',exact:true})).toBeDisabled();
      await expect(preview.getByRole('slider',{name:'Maximum price',exact:true})).toBeDisabled();
    }
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath(id+'-range-rating-workspace-'+viewport.width+'.png')});
  });
}

// Distinct native and managed file events both need redaction evidence.
for (const [id, viewport] of [
  ['file-input', {width:1440,height:1000}],
  ['file-uploader', {width:375,height:900}],
]) {
  test('File selection family focused workspace: '+id, async({page,request},testInfo)=>{
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    await page.goto('/next/react/components/'+id+'/');
    const studio=page.locator('[data-vf-docs-family-studio]');
    await expect(studio).toHaveAttribute('data-vf-docs-family-rail','');
    await expect(studio.locator('[data-vf-docs-capability]')).toHaveCount(2);
    await expect(studio.locator('[data-vf-docs-capability="component:'+id+'"]')).toHaveAttribute('aria-pressed','true');
    const preview=studio.getByRole('region',{name:/ preview$/});
    const source=studio.getByRole('region',{name:'Generated React usage'});
    await expect(source).toContainText('@vyrnforge/react/'+id);
    if(viewport.width<400){
      await studio.getByRole('radiogroup',{name:'Quick preview appearance'}).getByRole('radio',{name:'Dark preview',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      await studio.getByRole('radiogroup',{name:'Quick preview direction'}).getByRole('radio',{name:'RTL',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
    }
    const scenario=studio.getByRole('combobox',{name:'Scenario',exact:true});
    await scenario.selectOption('Multiple text files');
    const input=preview.getByLabel('Choose files',{exact:true});
    await expect(input).toHaveAttribute('multiple','');
    await expect(input).toHaveAttribute('accept','.txt');
    await expect(source).toContainText('multiple');
    await expect(source).toContainText('accept=".txt"');
    if(id==='file-uploader'){
      const dropzone=preview.getByRole('button',{name:'Choose or drop files',exact:true});
      await dropzone.focus();
      const chooser=page.waitForEvent('filechooser');
      await dropzone.press('Enter');
      await (await chooser).setFiles([{name:'synthetic-alpha.txt',mimeType:'text/plain',buffer:Buffer.from('synthetic-private-content')},{name:'synthetic-beta.txt',mimeType:'text/plain',buffer:Buffer.from('synthetic-private-content')}]);
      await expect(preview.locator('[data-vf-file-uploader-list]')).toContainText('synthetic-alpha.txt');
    }else{
      await input.setInputFiles([{name:'synthetic-alpha.txt',mimeType:'text/plain',buffer:Buffer.from('synthetic-private-content')},{name:'synthetic-beta.txt',mimeType:'text/plain',buffer:Buffer.from('synthetic-private-content')}]);
    }
    await expect.poll(()=>input.evaluate(node=>node.files.length)).toBe(2);
    await studio.getByRole('tab',{name:'Events',exact:true}).click();
    const events=studio.getByRole('table',{name:'Preview events'});
    await expect(events).toContainText(id==='file-input'?'onChange':'onFilesChange');
    await expect(events).toContainText('"count":2');
    await expect(events).not.toContainText('synthetic-alpha.txt');
    await expect(events).not.toContainText('synthetic-private-content');
    await expect(events).not.toContainText('Preview value changed');
    if(id==='file-input') await expect(events).not.toContainText('onFilesChange');
    await studio.getByRole('tab',{name:'API',exact:true}).click();
    await studio.getByText('Runnable examples',{exact:true}).click();
    const example=studio.getByRole('list',{name:'Runnable examples'}).getByRole('link').first();
    await expect(example).toBeVisible();
    const examplePath = new URL(await example.getAttribute('href'), page.url()).pathname;
    expect((await request.get(examplePath)).ok(), examplePath).toBe(true);
    await studio.getByRole('tab',{name:'CSS',exact:true}).click();
    await expect(studio.getByRole('tabpanel',{name:'CSS',exact:true})).toBeVisible();
    await studio.getByRole('tab',{name:'Standards',exact:true}).click();
    await expect(studio.getByRole('tabpanel',{name:'Standards',exact:true})).toBeVisible();
    await studio.getByRole('tab',{name:'Playground',exact:true}).click();
    await scenario.selectOption('Disabled');
    await expect(input).toBeDisabled();
    if(id==='file-uploader') await expect(preview.getByRole('button',{name:'Choose or drop files',exact:true})).toHaveAttribute('aria-disabled','true');
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await scenario.selectOption('Multiple text files');
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath(id+'-file-selection-workspace-'+viewport.width+'.png')});
  });
}

// Retain distinct boolean and collection callback bindings; no repeated viewports.
for (const [id, viewport] of [
  ['disclosure', {width:1440,height:1000}],
  ['accordion', {width:375,height:900}],
]) {
  test('Disclosure family focused workspace: '+id, async({page,request},testInfo)=>{
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    await page.goto('/next/react/components/'+id+'/');
    const studio=page.locator('[data-vf-docs-family-studio]');
    await expect(studio).toHaveAttribute('data-vf-docs-family-rail','');
    await expect(studio.locator('[data-vf-docs-capability]')).toHaveCount(2);
    await expect(studio.locator('[data-vf-docs-capability="component:'+id+'"]')).toHaveAttribute('aria-pressed','true');
    const preview=studio.getByRole('region',{name:/ preview$/});
    const source=studio.getByRole('region',{name:'Generated React usage'});
    await expect(source).toContainText('@vyrnforge/react/'+id);
    if(viewport.width<400){
      await studio.getByRole('radiogroup',{name:'Quick preview appearance'}).getByRole('radio',{name:'Dark preview',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      await studio.getByRole('radiogroup',{name:'Quick preview direction'}).getByRole('radio',{name:'RTL',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
    }
    const scenario=studio.getByRole('combobox',{name:'Scenario',exact:true});
    let callback,payload;
    if(id==='disclosure'){
      await scenario.selectOption('Expanded');
      const trigger=preview.getByRole('button',{name:'Details',exact:true});
      const panel=preview.locator('[data-vf-disclosure-panel]');
      await expect(trigger).toHaveAttribute('aria-expanded','true');
      await expect(panel).toBeVisible();
      await expect(panel).toHaveAttribute('id',await trigger.getAttribute('aria-controls'));
      await expect(source).toContainText('defaultOpen');
      await trigger.focus();
      await trigger.press('Space');
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveAttribute('aria-expanded','false');
      await expect(panel).toBeHidden();
      callback='onOpenChange';payload='"open":false';
    }else{
      await scenario.selectOption('Both sections open');
      const overview=preview.getByRole('button',{name:'Overview',exact:true});
      const details=preview.getByRole('button',{name:'Details',exact:true});
      const panels=preview.locator('[data-vf-accordion-panel]');
      await expect(overview).toHaveAttribute('aria-expanded','true');
      await expect(details).toHaveAttribute('aria-expanded','true');
      await expect(panels.nth(0)).toHaveAttribute('id',await overview.getAttribute('aria-controls'));
      await expect(panels.nth(1)).toHaveAttribute('id',await details.getAttribute('aria-controls'));
      await expect(panels.nth(0)).toBeVisible();
      await expect(panels.nth(1)).toBeVisible();
      await expect(source).toContainText('type="multiple"');
      await expect(studio.getByRole('checkbox',{name:'Collapsible',exact:true})).toHaveCount(0);
      await expect(source).not.toContainText('collapsible');
      await overview.focus();
      await overview.press('ArrowDown');
      await expect(details).toBeFocused();
      await details.press('Space');
      await expect(details).toHaveAttribute('aria-expanded','false');
      await expect(panels.nth(1)).toBeHidden();
      await expect(overview).toHaveAttribute('aria-expanded','true');
      await expect(panels.nth(0)).toBeVisible();
      callback='onValueChange';payload='"value":["Overview"]';
    }
    await studio.getByRole('tab',{name:'Events',exact:true}).click();
    const events=studio.getByRole('table',{name:'Preview events'});
    await expect(events).toContainText(callback);
    await expect(events).toContainText(payload);
    await expect(events).not.toContainText('Preview value changed');
    await studio.getByRole('tab',{name:'API',exact:true}).click();
    await studio.getByText('Runnable examples',{exact:true}).click();
    const example=studio.getByRole('list',{name:'Runnable examples'}).getByRole('link').first();
    await expect(example).toBeVisible();
    const examplePath = new URL(await example.getAttribute('href'), page.url()).pathname;
    expect((await request.get(examplePath)).ok(), examplePath).toBe(true);
    await studio.getByRole('tab',{name:'CSS',exact:true}).click();
    await expect(studio.getByRole('tabpanel',{name:'CSS',exact:true})).toBeVisible();
    await studio.getByRole('tab',{name:'Standards',exact:true}).click();
    await expect(studio.getByRole('tabpanel',{name:'Standards',exact:true})).toBeVisible();
    await studio.getByRole('tab',{name:'Playground',exact:true}).click();
    if(id==='disclosure'){
      await scenario.selectOption('Disabled');
      await expect(preview.getByRole('button',{name:'Details',exact:true})).toBeDisabled();
      await scenario.selectOption('Expanded');
    }else{
      await scenario.selectOption('Collapsible');
      await expect(studio.getByRole('checkbox',{name:'Collapsible',exact:true})).toBeVisible();
      await expect(source).toContainText('collapsible');
      await scenario.selectOption('Both sections open');
    }
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath(id+'-disclosure-workspace-'+viewport.width+'.png')});
  });
}

// Keep distinct navigation binding evidence without re-running both viewports.
for (const [id, viewport] of [
  ['side-nav', {width:375,height:900}],
  ['link', {width:1440,height:1000}],
  ['pagination', {width:1440,height:1000}],
]) {
  test('Destination navigation family focused workspace: '+id, async({page,request},testInfo)=>{
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    await page.goto('/next/react/components/'+id+'/');
    const studio=page.locator('[data-vf-docs-family-studio]');
    await expect(studio).toHaveAttribute('data-vf-docs-family-rail','');
    await expect(studio.locator('[data-vf-docs-capability]')).toHaveCount(3);
    await expect(studio.locator('[data-vf-docs-capability="component:'+id+'"]')).toHaveAttribute('aria-pressed','true');
    const preview=studio.getByRole('region',{name:/ preview$/});
    const source=studio.getByRole('region',{name:'Generated React usage'});
    await expect(source).toContainText('@vyrnforge/react/'+id);
    if(viewport.width<400){
      await studio.getByRole('radiogroup',{name:'Quick preview appearance'}).getByRole('radio',{name:'Dark preview',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      await studio.getByRole('radiogroup',{name:'Quick preview direction'}).getByRole('radio',{name:'RTL',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
    }
    let callback,payload;
    if(id==='side-nav'){
      const scenario=studio.getByRole('combobox',{name:'Scenario',exact:true});
      await scenario.selectOption('Expandable branch');
      const nav=preview.getByRole('navigation',{name:'Workspace',exact:true});
      const projects=nav.getByRole('link',{name:'Projects',exact:true});
      const overview=nav.getByRole('link',{name:'Overview',exact:true});
      await expect(overview).toHaveAttribute('aria-current','page');
      await expect(projects).toBeVisible();
      await expect(projects).toHaveAttribute('href',/^#/);
      await projects.focus();
      await projects.press('Enter');
      await expect(projects).toHaveAttribute('aria-current','page');
      await expect(overview).not.toHaveAttribute('aria-current','page');
      await expect(source).toContainText('href="/projects"');
      callback='Destination selected';payload='"destination":"projects"';
    }else if(id==='link'){
      const link=preview.getByRole('link',{name:'Read details',exact:true});
      await expect(link).toHaveAttribute('href','#studio-link-destination');
      await expect(preview.locator('#studio-link-destination')).toBeVisible();
      await link.focus();
      await link.press('Enter');
      await expect.poll(()=>new URL(page.url()).hash).toBe('#studio-link-destination');
      callback='onClick';payload='"destination":"local fragment"';
    }else{
      const scenario=studio.getByRole('combobox',{name:'Scenario',exact:true});
      await scenario.selectOption('10,000 pages');
      await expect(preview.getByRole('status')).toContainText('Page 5000 of 10000');
      const next=preview.getByRole('link',{name:'Next',exact:true});
      await expect(next).toHaveAttribute('href',/page=5001/);
      await next.focus();
      await next.press('Enter');
      await expect(preview.getByRole('status')).toContainText('Page 5001 of 10000');
      expect(await preview.getByRole('link').count()).toBeLessThan(20);
      callback='Page requested';payload='"page":5001';
    }
    await studio.getByRole('tab',{name:'Events',exact:true}).click();
    const events=studio.getByRole('table',{name:'Preview events'});
    await expect(events).toContainText(callback);
    await expect(events).toContainText(payload);
    await expect(events).not.toContainText('Preview value changed');
    await studio.getByRole('tab',{name:'API',exact:true}).click();
    await studio.getByText('Runnable examples',{exact:true}).click();
    const example=studio.getByRole('list',{name:'Runnable examples'}).getByRole('link').first();
    await expect(example).toBeVisible();
    const examplePath = new URL(await example.getAttribute('href'), page.url()).pathname;
    expect((await request.get(examplePath)).ok(), examplePath).toBe(true);
    await studio.getByRole('tab',{name:'CSS',exact:true}).click();
    await expect(studio.getByRole('tabpanel',{name:'CSS',exact:true})).toBeVisible();
    await studio.getByRole('tab',{name:'Standards',exact:true}).click();
    await expect(studio.getByRole('tabpanel',{name:'Standards',exact:true})).toBeVisible();
    await studio.getByRole('tab',{name:'Playground',exact:true}).click();
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath(id+'-destination-workspace-'+viewport.width+'.png')});
  });
}

test('AppShell standalone integrated workspace retains adaptive composition and source', async({page,request},testInfo)=>{
  test.setTimeout(120_000);
  const verifiedExamplePaths = new Set();
  for(const viewport of [{width:1440,height:1000},{width:375,height:900}]){
    await page.setViewportSize(viewport);
    await page.goto('/next/react/components/app-shell/');
    const studio=page.locator('[data-vf-docs-react-app-shell] [data-vf-docs-component-playground]');
    await expect(studio).toHaveAttribute('data-vf-docs-compact-workspace','');
    await expect(studio).toHaveAttribute('data-vf-docs-playground-canvas-size','wide');
    const family=page.locator('[data-vf-docs-family-studio]');
    await expect(family).toHaveAttribute('data-vf-docs-family-rail','');
    await expect(family.locator('[data-vf-docs-capability]')).toHaveCount(2);
    await expect(family.locator('[data-vf-docs-capability="component:app-shell"]')).toHaveAttribute('aria-pressed','true');
    const preview=studio.getByRole('region',{name:/ preview$/});
    const source=studio.getByRole('region',{name:'Generated React usage'});
    const shell=preview.locator('[data-workspace-reference]');
    await expect(shell).toBeVisible();
    await expect(source).toContainText('@vyrnforge/react/app-shell');
    await expect(studio.getByText('View companion CSS (example.css)',{exact:true})).toBeVisible();
    if(viewport.width<400){
      await studio.getByRole('radiogroup',{name:'Quick preview appearance'}).getByRole('radio',{name:'Dark preview',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      await studio.getByRole('radiogroup',{name:'Quick preview direction'}).getByRole('radio',{name:'RTL',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
    }
    await studio.getByRole('combobox',{name:'Scenario',exact:true}).selectOption('Drawer navigation');
    const opener=shell.getByRole('button',{name:'All destinations',exact:true});
    await opener.focus();
    await opener.press('Enter');
    const dialog=shell.getByRole('dialog',{name:'All workspace destinations'});
    await expect(dialog).toBeVisible();
    await dialog.getByRole('link',{name:'Reports',exact:true}).click();
    await expect(dialog).toBeHidden();
    await expect(shell.getByRole('heading',{name:'Reports',exact:true})).toBeFocused();
    await studio.getByRole('tab',{name:'Events',exact:true}).click();
    const events=studio.getByRole('table',{name:'Preview events'});
    await expect(events).toContainText('Destination changed');
    await expect(events).toContainText('"destination":"reports"');
    await studio.getByRole('tab',{name:'API',exact:true}).click();
    await studio.getByText('Runnable examples',{exact:true}).click();
    const example=studio.getByRole('list',{name:'Runnable examples'}).getByRole('link',{name:/Adaptive workspace/i});
    await expect(example).toBeVisible();
    const examplePath = new URL(await example.getAttribute('href'), page.url()).pathname;
    if (!verifiedExamplePaths.has(examplePath)) {
      expect((await request.get(examplePath)).ok(), examplePath).toBe(true);
      verifiedExamplePaths.add(examplePath);
    }
    await studio.getByRole('tab',{name:'CSS',exact:true}).click();
    await expect(studio.getByRole('tabpanel',{name:'CSS',exact:true})).toBeVisible();
    await studio.getByRole('tab',{name:'Standards',exact:true}).click();
    await expect(studio.getByRole('tabpanel',{name:'Standards',exact:true})).toBeVisible();
    await studio.getByRole('tab',{name:'Playground',exact:true}).click();
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('app-shell-standalone-workspace-'+viewport.width+'.png')});
  }
});

// Keep distinct feedback/embedded recovery workflows. Passive status and
// static banner metadata have source/catalog and product coverage.
for (const [id, viewport] of [
  ['alert', {width:1440,height:1000}],
  ['toast', {width:375,height:900}],
  ['inline-feedback', {width:1440,height:1000}],
  ['empty-state', {width:1440,height:1000}],
  ['feedback-composition', {width:375,height:900}],
]) {
  test('Feedback family focused workspace: '+id, async({page,request},testInfo)=>{
    test.setTimeout(120_000);
    const pattern=['inline-feedback','empty-state','feedback-composition'].includes(id);
    await page.setViewportSize(viewport);
    await page.goto('/next/react/'+(pattern?'patterns/':'components/')+id+'/');
    const studio=page.locator('[data-vf-docs-family-studio]');
    await expect(studio).toHaveAttribute('data-vf-docs-family-rail','');
    await expect(studio.locator('[data-vf-docs-capability]')).toHaveCount(7);
    await expect(studio.locator('[data-vf-docs-capability="'+(pattern?'pattern:':'component:')+id+'"]')).toHaveAttribute('aria-pressed','true');
    if(pattern){
      await studio.getByRole('combobox',{name:'Pattern example'}).selectOption(id+'/basic');
      const frame=studio.frameLocator('iframe[title^="Family pattern:"]');
      const source=studio.getByRole('region',{name:'React example source'});
      const importId=id==='inline-feedback'?'input':id==='empty-state'?'button':'alert';
      await expect(source).toContainText('@vyrnforge/react/'+importId);
      if(id==='inline-feedback'){
        const input=frame.getByRole('textbox',{name:'Email address'});
        await frame.getByRole('button',{name:'Save',exact:true}).click();
        await expect(input).toBeFocused();
        await expect(input).toHaveAttribute('aria-invalid','true');
        await expect(input).toHaveAccessibleDescription('Enter a complete email address.');
        await input.fill('example@example.test');
        await expect(input).not.toHaveAttribute('aria-invalid','true');
      }else if(id==='empty-state'){
        await frame.getByRole('button',{name:'Create report',exact:true}).click();
        await expect(frame.getByRole('status')).toHaveText('Example report created');
      }else{
        await frame.getByRole('button',{name:'Refresh',exact:true}).click();
        const region=frame.getByRole('region',{name:'Account summary'});
        await expect(region).toHaveAttribute('aria-busy','true');
        await frame.getByRole('button',{name:'Simulate failure',exact:true}).click();
        await expect(region).toHaveAttribute('aria-busy','false');
        await expect(frame.getByText('Refresh failed',{exact:true})).toBeVisible();
        await frame.getByRole('button',{name:'Retry',exact:true}).click();
        await frame.getByRole('button',{name:'Complete example',exact:true}).click();
        await expect(frame.getByRole('status')).toHaveText('Account updated');
      }
      await expect(studio.getByRole('tab',{name:'Events',exact:true})).toHaveCount(0);
      await studio.getByRole('tab',{name:'API',exact:true}).click();
      await expect(studio.getByText('Composition contract',{exact:true})).toBeVisible();
      await expect(studio.getByText(/no standalone component API/)).toBeVisible();
    }else{
      const preview=studio.getByRole('region',{name:/ preview$/});
      const source=studio.getByRole('region',{name:'Generated React usage'});
      await expect(source).toContainText('@vyrnforge/react/'+id);
      if(viewport.width<400){
        await studio.getByRole('radiogroup',{name:'Quick preview appearance'}).getByRole('radio',{name:'Dark preview',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
        await studio.getByRole('radiogroup',{name:'Quick preview direction'}).getByRole('radio',{name:'RTL',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      }
      const scenario=studio.getByRole('combobox',{name:'Scenario',exact:true});
      if(id==='alert'){
        await scenario.selectOption('Dismissible warning');
        const alert=preview.locator('[data-vf-alert]');
        await expect(alert).toHaveAttribute('data-vf-feedback-severity','warning');
        await expect(alert.getByRole('alert')).toHaveCount(0);
        await preview.getByRole('button',{name:'Dismiss feedback',exact:true}).press('Enter');
        await expect(alert).toHaveCount(0);
        await expect(preview.getByRole('button',{name:'Restore message',exact:true})).toBeFocused();
        await studio.getByRole('tab',{name:'Events',exact:true}).click();
        await expect(studio.getByRole('table',{name:'Preview events'})).toContainText('onDismiss');
        await studio.getByRole('tab',{name:'Playground',exact:true}).click();
        await scenario.selectOption('Critical announcement');
        await expect(alert.getByRole('alert')).toBeVisible();
        await expect(source).toContainText('announcement="assertive"');
      }else if(id==='toast'){
        await scenario.selectOption('Persistent notification');
        await expect(studio.getByRole('spinbutton',{name:'Duration (ms)',exact:true})).toHaveCount(0);
        await expect(source).toContainText('duration={0}');
        await preview.getByRole('button',{name:'Show notification',exact:true}).press('Enter');
        await expect(preview.getByRole('status')).toContainText('Saved');
        await preview.getByRole('button',{name:'Dismiss notification',exact:true}).press('Enter');
        await expect(preview.locator('[data-vf-toast-root]')).toHaveCount(0);
        await studio.getByRole('tab',{name:'Events',exact:true}).click();
        const events=studio.getByRole('table',{name:'Preview events'});
        await expect(events).toContainText('onOpenChange');
        await expect(events).toContainText('"open":false');
        await studio.getByRole('tab',{name:'Playground',exact:true}).click();
        await preview.getByRole('button',{name:'Show notification',exact:true}).click();
      }
      await studio.getByRole('tab',{name:'API',exact:true}).click();
      await studio.getByText('Runnable examples',{exact:true}).click();
      const example=studio.getByRole('list',{name:'Runnable examples'}).getByRole('link').first();
      await expect(example).toBeVisible();
      const examplePath = new URL(await example.getAttribute('href'), page.url()).pathname;
      expect((await request.get(examplePath)).ok(), examplePath).toBe(true);
    }
    await studio.getByRole('tab',{name:'CSS',exact:true}).click();
    await expect(studio.getByRole('tabpanel',{name:'CSS',exact:true})).toBeVisible();
    await studio.getByRole('tab',{name:'Standards',exact:true}).click();
    await expect(studio.getByRole('tabpanel',{name:'Standards',exact:true})).toBeVisible();
    await studio.getByRole('tab',{name:'Playground',exact:true}).click();
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath(id+'-feedback-workspace-'+viewport.width+'.png')});
  });
}

test('Loading and progress integrated family preserves passive semantics and applicable geometry', async({page},testInfo)=>{
  test.setTimeout(120_000);
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const viewport of [{width:1440,height:1000},{width:375,height:900}]){
    await page.setViewportSize(viewport);
    for(const id of ['loading','progress','skeleton']){
      const pattern=id==='loading';
      await page.goto('/next/react/'+(pattern?'patterns/':'components/')+id+'/');
      const studio=page.locator('[data-vf-docs-family-studio]');
      await expect(studio).toHaveAttribute('data-vf-docs-family-rail','');
      await expect(studio.locator('[data-vf-docs-capability]')).toHaveCount(3);
      await expect(studio.locator('[data-vf-docs-capability="'+(pattern?'pattern:':'component:')+id+'"]')).toHaveAttribute('aria-pressed','true');
      const preview=studio.getByRole('region',{name:/ preview$/});
      const source=studio.getByRole('region',{name:'Generated React usage'});
      const scenario=studio.getByRole('combobox',{name:'Scenario',exact:true});
      await expect(source).toContainText('@vyrnforge/react/'+id);
      await expect(studio.getByRole('tab',{name:'Events',exact:true})).toHaveCount(0);
      if(viewport.width<400){
        await studio.getByRole('radiogroup',{name:'Quick preview appearance'}).getByRole('radio',{name:'Dark preview',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
        await studio.getByRole('radiogroup',{name:'Quick preview direction'}).getByRole('radio',{name:'RTL',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      }
      if(id==='loading'){
        await scenario.selectOption('Dots');
        const indicator=preview.locator('[data-vf-loading-indicator]');
        await expect(indicator).toHaveAttribute('data-vf-loading-variant','dots');
        await expect(indicator).toHaveAttribute('aria-hidden','true');
        await expect(indicator).toHaveCSS('animation-name','none');
        await scenario.selectOption('Custom artwork');
        await expect(indicator).toHaveCount(0);
        await expect(preview.locator('[data-vf-loading-custom] svg')).toBeVisible();
        await expect(source).toContainText('LoadingCustom');
        await expect(source).not.toContainText('size=');
        await expect(studio.getByRole('radiogroup',{name:'Indicator',exact:true})).toHaveCount(0);
      }else if(id==='progress'){
        const progress=preview.getByRole('progressbar',{name:'Uploading file'});
        await scenario.selectOption('Completed');
        await expect(progress).toHaveAttribute('value','100');
        await expect(progress).toHaveAttribute('max','100');
        await expect.poll(()=>progress.evaluate(node=>node.position)).toBe(1);
        await scenario.selectOption('Indeterminate');
        await expect(progress).not.toHaveAttribute('value');
        await expect.poll(()=>progress.evaluate(node=>node.position)).toBe(-1);
        await expect(source).not.toContainText('value=');
      }else{
        await scenario.selectOption('Avatar placeholder');
        const skeleton=preview.locator('[data-vf-skeleton]');
        await expect(skeleton).toHaveAttribute('aria-hidden','true');
        await expect(skeleton).toHaveAttribute('data-vf-skeleton-shape','circle');
        await expect(skeleton).toHaveCSS('width','48px');
        await expect(skeleton).toHaveCSS('height','48px');
        await expect(skeleton).toHaveCSS('animation-name','none');
        await expect(source).not.toContainText('borderRadius');
        await scenario.selectOption('Static block');
        await expect(skeleton).toHaveAttribute('data-vf-skeleton-animation','none');
        await expect(skeleton).toHaveCSS('height','80px');
      }
      await studio.getByRole('tab',{name:'API',exact:true}).click();
      await expect(studio.getByRole('tabpanel',{name:'API',exact:true})).toBeVisible();
      await studio.getByRole('tab',{name:'CSS',exact:true}).click();
      await expect(studio.getByRole('tabpanel',{name:'CSS',exact:true})).toBeVisible();
      await studio.getByRole('tab',{name:'Standards',exact:true}).click();
      await expect(studio.getByRole('tabpanel',{name:'Standards',exact:true})).toBeVisible();
      await studio.getByRole('tab',{name:'Playground',exact:true}).click();
      await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath(id+'-loading-progress-workspace-'+viewport.width+'.png')});
    }
  }
});

test('Layout family distinguishes structural geometry, decorative divider and keyboard separator', async({page},testInfo)=>{
  test.setTimeout(120_000);
  for(const viewport of [{width:1440,height:1000},{width:375,height:900}]){
    await page.setViewportSize(viewport);
    for(const id of ['layout','divider','split-panel']){
      await page.goto('/next/react/components/'+id+'/');
      const studio=page.locator('[data-vf-docs-family-studio]');
      await expect(studio).toHaveAttribute('data-vf-docs-family-rail','');
      await expect(studio.locator('[data-vf-docs-capability]')).toHaveCount(3);
      await expect(studio.locator('[data-vf-docs-capability="component:'+id+'"]')).toHaveAttribute('aria-pressed','true');
      const preview=studio.getByRole('region',{name:/ preview$/});
      const source=studio.getByRole('region',{name:'Generated React usage'});
      const scenario=studio.getByRole('combobox',{name:'Scenario',exact:true});
      await expect(source).toContainText('@vyrnforge/react/'+id);
      if(viewport.width<400){
        await studio.getByRole('radiogroup',{name:'Quick preview appearance'}).getByRole('radio',{name:'Dark preview',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
        await studio.getByRole('radiogroup',{name:'Quick preview direction'}).getByRole('radio',{name:'RTL',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      }
      if(id==='layout'){
        await scenario.selectOption('Vertical rhythm');
        const flow=preview.locator('[data-vf-docs-specimen-content] > [data-vf-flow]');
        await expect(flow).toHaveAttribute('data-vf-flow-direction','block');
        await expect(source).toContainText('<Flow');
        await scenario.selectOption('Intrinsic grid');
        const grid=preview.locator('[data-vf-docs-specimen-content] > [data-vf-auto-grid]');
        await expect(grid).toHaveCSS('display','grid');
        await expect(grid.getByRole('button')).toHaveCount(3);
        await expect(source).toContainText('<AutoGrid');
        await expect(source).not.toContainText('<Flow');
        await expect(studio.getByRole('radiogroup',{name:'Direction',exact:true})).toHaveCount(0);
        await expect(studio.getByRole('button',{name:'Inspect measurements',exact:true})).toHaveCount(0);
        await expect(studio.getByRole('tab',{name:'Events',exact:true})).toHaveCount(0);
      }else if(id==='divider'){
        await scenario.selectOption('Vertical label');
        const line=preview.locator('[data-vf-divider]');
        await expect(line).toHaveAttribute('data-vf-divider-orientation','vertical');
        await expect(line).toContainText('OR');
        await expect(line).not.toHaveAttribute('aria-hidden','true');
        await expect(preview.getByRole('separator')).toHaveCount(0);
        await scenario.selectOption('Decorative line');
        await expect(line).toHaveAttribute('aria-hidden','true');
        await expect(studio.getByRole('tab',{name:'Events',exact:true})).toHaveCount(0);
        await expect(source).not.toContainText('textAlign=');
      }else{
        await scenario.selectOption('Compact primary');
        const handle=preview.getByRole('separator',{name:'Primary pane'});
        await expect(handle).toHaveAttribute('aria-valuenow','25');
        await expect(handle).toHaveAttribute('aria-controls','studio-primary-pane');
        await handle.focus();
        await handle.press('End');
        await expect(handle).toHaveAttribute('aria-valuenow','90');
        await handle.press('Home');
        await expect(handle).toHaveAttribute('aria-valuenow','10');
        await expect(handle).toBeFocused();
        await expect(source).toContainText('defaultSize={10}');
        await studio.getByRole('tab',{name:'Events',exact:true}).click();
        const events=studio.getByRole('table',{name:'Preview events'});
        await expect(events).toContainText('onSizeChange');
        await expect(events).toContainText('"size":10');
        await expect(events).not.toContainText('Preview value changed');
      }
      await studio.getByRole('tab',{name:'API',exact:true}).click();
      await expect(studio.getByRole('tabpanel',{name:'API',exact:true})).toBeVisible();
      await studio.getByRole('tab',{name:'CSS',exact:true}).click();
      await expect(studio.getByRole('tabpanel',{name:'CSS',exact:true})).toBeVisible();
      await studio.getByRole('tab',{name:'Standards',exact:true}).click();
      await expect(studio.getByRole('tabpanel',{name:'Standards',exact:true})).toBeVisible();
      await studio.getByRole('tab',{name:'Playground',exact:true}).click();
      await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath(id+'-layout-workspace-'+viewport.width+'.png')});
    }
  }
});

test('Settings navigation guide uses the verified standalone AppShell example and no invented API', async({page},testInfo)=>{
  test.setTimeout(120_000);
  for(const viewport of [{width:1440,height:1000},{width:375,height:900}]){
    await page.setViewportSize(viewport);
    await page.goto('/next/react/patterns/settings-navigation/');
    const studio=page.locator('[data-vf-docs-family-studio]');
    await expect(studio).toHaveAttribute('data-vf-docs-family-rail','');
    await expect(studio.locator('[data-vf-docs-capability]')).toHaveCount(2);
    await expect(studio.locator('[data-vf-docs-capability="pattern:settings-navigation"]')).toHaveAttribute('aria-pressed','true');
    const link=studio.getByRole('link',{name:'Open standalone example (new tab)',exact:true});
    await expect(link).toHaveAttribute('target','_blank');
    const url=new URL(await link.getAttribute('href'),page.url());
    expect(url.pathname).toContain('/examples/app-shell/settings-navigation/');
    await expect(studio.locator('iframe')).toHaveCount(0);
    await expect(studio.getByRole('region',{name:'React example source'})).toContainText('window.history.pushState');
    await expect(studio.getByRole('tab',{name:'Events',exact:true})).toHaveCount(0);
    await studio.getByRole('tab',{name:'API',exact:true}).click();
    await expect(studio.getByText(/no standalone component API/)).toBeVisible();
    await studio.getByRole('combobox',{name:'Referenced component API'}).selectOption('component:app-shell');
    await expect(studio.getByRole('link',{name:/public React API/})).toBeVisible();
    await studio.getByRole('tab',{name:'Playground',exact:true}).click();
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('settings-navigation-reference-'+viewport.width+'.png')});
    expect((await page.goto(url.href)).ok()).toBe(true);
    await expect(page.getByRole('heading',{name:'Profile settings',exact:true})).toBeVisible();
    const input=page.getByRole('textbox',{name:'Display name',exact:true});
    await input.fill('Avery Review');
    if(viewport.width<400){
      await page.getByRole('button',{name:'Settings navigation',exact:true}).click();
      await page.getByRole('dialog',{name:'Settings navigation'}).getByRole('link',{name:'Security',exact:true}).click();
    }else{
      await page.getByRole('navigation',{name:'Settings',exact:true}).getByRole('link',{name:'Security',exact:true}).click();
    }
    await expect(page.getByRole('heading',{name:'Security settings',exact:true})).toBeVisible();
    await expect(page.getByRole('main')).toBeFocused();
    expect(new URL(page.url()).searchParams.get('route')).toBe('/settings/security');
    await page.goBack();
    await expect(page.getByRole('heading',{name:'Profile settings',exact:true})).toBeVisible();
    await expect(input).toHaveValue('Avery Review');
  }
});

test('Button Group hides inapplicable Button variant for an all-toggle composition', async ({page}, testInfo) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/button/');
  const family=page.locator('[data-vf-docs-family-studio]');
  await family.locator('[data-vf-docs-capability="pattern:button-group"]').click();
  const studio=family.locator('[data-vf-docs-component-playground="Button Group"]');
  const variant=studio.getByRole('radiogroup',{name:'Button variant',exact:true});
  const source=studio.getByRole('region',{name:'Generated React usage'});
  await expect(variant).toHaveCount(1);
  for (const [index,name] of ['Edit','Copy','Bookmark'].entries()) {
    await studio.getByRole('button',{name:'Edit item '+(index+1)+': '+name,exact:true}).click();
    await studio.getByText('Toggle',{exact:true}).click();
  }
  await expect(variant).toHaveCount(0);
  await expect(source).not.toContainText('variant=');
  await expect(source).toContainText('<ToggleButton');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({path:testInfo.outputPath('button-group-all-toggle-appearance.png'),animations:'disabled'});
  await studio.getByRole('button',{name:'Edit item 1: Edit',exact:true}).click();
  // Only the action-type radio's label matches "Button" here.
  await studio.getByRole('radiogroup',{name:'Action type',exact:true}).getByRole('radio',{name:'Button',exact:true}).check();
  await expect(variant).toHaveCount(1);
  await expect(source).toContainText('variant="secondary"');
});

test('Switch Color uses the shared swatch editor with actual checked-track color binding', async ({page}, testInfo) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/switch/');
  const studio=page.locator('[data-vf-docs-family-studio]');
  const color=studio.getByRole('radiogroup',{name:'Color',exact:true});
  const specimen=studio.locator('[data-vf-docs-specimen-content] [data-vf-switch-presentation]');
  const track=specimen.locator('[data-vf-switch-track]');
  await expect(color).toHaveCount(1);
  await expect(color.locator('[data-vf-docs-tone]')).toHaveCount(5);
  await expect(specimen).toHaveAttribute('data-vf-color','accent');
  const before=await track.evaluate(el=>getComputedStyle(el).backgroundColor);
  const success=color.getByRole('radio',{name:'success',exact:true});
  await success.focus();
  await success.press('Space');
  await expect(success).toBeChecked();
  await expect(specimen).toHaveAttribute('data-vf-color','success');
  await expect.poll(()=>track.evaluate(el=>getComputedStyle(el).backgroundColor)).not.toBe(before);
  await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('color="success"');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({path:testInfo.outputPath('switch-shared-color-editor.png'),animations:'disabled'});
  await studio.getByRole('button',{name:'Reset playground'}).click();
  await expect(specimen).toHaveAttribute('data-vf-color','accent');
});


test('Slow embedded pattern examples use local skeletons and keep the editor available', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/patterns/checkbox-group/');
  const studio = page.locator('[data-vf-docs-family-studio]');
  const picker = studio.getByRole('combobox', { name: 'Pattern example' });
  await expect(picker).toBeEnabled();
  const select = await picker.evaluate(node => Array.from(node.options).map(option => option.value).find(value => value !== node.value));
  expect(select).toBeTruthy();
  let release;
  const hold = new Promise(resolve => { release = resolve; });
  let observed = false;
  const intercept = async route => {
    if (route.request().resourceType() === 'document' && route.request().url().includes('/examples/')) {
      observed = true;
      await hold;
    }
    await route.continue();
  };
  await page.route('**/examples/**', intercept);
  try {
    await picker.selectOption(select);
    await studio.locator('iframe[title^="Family pattern:"]').scrollIntoViewIfNeeded();
    const preview = studio.locator('[data-vf-docs-example-feedback="pending"]');
    await expect.poll(() => observed).toBe(true);
    await expect(preview.locator('[data-vf-docs-example-placeholder] [data-vf-skeleton]').first()).toBeVisible();
    await expect(preview.locator('[aria-busy="true"]')).toBeAttached();
    await expect(picker).toHaveValue(select);
    await expect(picker).toBeEnabled();
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('embedded-example-loading.png') });
    release();
    await expect(studio.locator('[data-vf-docs-example-feedback="settled"]')).toBeVisible();
    await expect(studio.locator('[data-vf-docs-example-placeholder]')).toHaveCount(0);
    await expect(picker).toHaveValue(select);
  } finally { release(); await page.unroute('**/examples/**', intercept); }
});


test('Image Studio reflects real slow, successful and failed custom image requests', async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  let release;
  const held=new Promise(resolve=>{release=resolve;});
  await page.route('**/docs-delayed-media.svg',async route=>{
    await held;
    await route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="green"/></svg>'});
  });
  await page.route('**/docs-failed-media.svg',route=>route.abort());
  try {
    await page.goto('/next/react/components/image/');
    const studio=page.locator('[data-vf-docs-family-studio]');
    const properties=studio.getByRole('region',{name:'Properties',exact:true});
    const preview=studio.locator('[data-vf-docs-specimen-content]');
    await properties.getByRole('radio',{name:'Square (1:1)',exact:true}).check();
    await properties.getByRole('button',{name:/^Image source/}).click();
    await page.getByRole('listbox',{name:'Image source'}).getByRole('option',{name:'Custom URL',exact:true}).click();
    const input=properties.getByRole('textbox',{name:'Image URL',exact:true});
    await input.fill('/docs-delayed-media.svg');
    const feedback=preview.locator('[data-vf-docs-image-feedback]');
    await expect(feedback).toHaveAttribute('data-vf-docs-image-feedback','pending');
    await expect(feedback.locator('[aria-busy=true]')).toHaveCount(1);
    await expect(feedback.locator('[data-vf-skeleton]')).toBeVisible();
    await expect(feedback.getByRole('status')).toHaveText('Loading image…');
    release();
    await expect(feedback).toHaveAttribute('data-vf-docs-image-feedback','loaded');
    await expect(feedback.locator('[data-vf-skeleton]')).toHaveCount(0);
    await expect(feedback.locator('[aria-busy=true]')).toHaveCount(0);
    await input.fill('/docs-failed-media.svg');
    await expect(feedback).toHaveAttribute('data-vf-docs-image-feedback','failed');
    await expect(feedback.getByRole('status')).toHaveText('Image could not be loaded.');
    await expect(feedback.locator('[data-vf-skeleton]')).toHaveCount(0);
  } finally {release();}
});
