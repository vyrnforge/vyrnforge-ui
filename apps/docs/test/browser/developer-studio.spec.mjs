import { test, expect } from '@playwright/test';
async function openDeveloperStudio(page, route) {
  await page.goto('/next/react/components/' + route + '/?studio=developer');
  const studio = page.locator('[data-vf-docs-developer-studio]');
  await expect(studio.getByRole('button', { name: 'Copy code' })).toBeEnabled();
  return studio;
}

test('Developer Studio review: Autocomplete advanced list and managed creation', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const studio = await openDeveloperStudio(page, 'combobox');
  const scenario = studio.getByRole('combobox', { name: 'Scenario' });
  await scenario.selectOption('Advanced list');
  const preview = studio.getByRole('region', { name: /preview/i });
  const input = preview.getByRole('combobox', { name: 'Country', exact: true });
  await input.click();
  const listbox = page.getByRole('listbox', { name: 'Country', exact: true });
  await expect(listbox.getByRole('option')).toHaveCount(2);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('developer-studio-autocomplete-open.png') });
  await input.press('Escape');
  await expect(listbox).toBeHidden();
  await scenario.selectOption('Managed creation');
  await input.fill('Nova');
  await page.getByRole('option', { name: 'Create "Nova"' }).click();
  const dialog = page.getByRole('dialog', { name: 'Create country' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Approve and create' }).click();
  await expect(dialog).toBeHidden();
  await expect(input).toHaveValue('Nova');
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('onCreateRequest');
});

test('Developer Studio review: enlarged text, forced colors and RTL preserve controls', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  const studio = await openDeveloperStudio(page, 'button');
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
    document.documentElement.dir = 'rtl';
  });
  await expect(studio.getByRole('button', { name: 'Reset playground' })).toBeVisible();
  await expect(studio.getByRole('button', { name: 'Copy code' })).toBeVisible();
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({ path: testInfo.outputPath('developer-studio-button-enlarged-rtl-forced-colors.png') });
});


test('Developer Studio review: canvas and generated source share a workspace beside properties', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const studio = await openDeveloperStudio(page, 'button');
  const workspace = studio.locator('.vf-docs-preview-workspace');
  const preview = workspace.locator(':scope > .vf-docs-measurement');
  const source = workspace.locator(':scope > .vf-docs-workspace-tab-panel:not([hidden])');
  const properties = workspace.locator(':scope > .vf-docs-workspace-inspector');
  const p = await preview.boundingBox(), s = await source.boundingBox(), c = await properties.boundingBox();
  expect(p && s && c).toBeTruthy();
  expect(Math.abs(p.x - s.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(p.width - s.width)).toBeLessThanOrEqual(1);
  expect(c.x).toBeGreaterThanOrEqual(p.x + p.width - 1);
  expect(s.y).toBeGreaterThanOrEqual(p.y + p.height - 1);
  await studio.getByRole('button', { name: 'Inspect measurements' }).click();
  await expect(preview).toHaveAttribute('data-vf-docs-measurement-inspecting', '');
  const inspected = await preview.boundingBox();
  expect(inspected.width).toBeGreaterThan(p.width);
  await studio.getByRole('button', { name: 'Inspect measurements' }).click();
  await page.setViewportSize({ width: 375, height: 900 });
  const mobilePreview = await preview.boundingBox(), mobileProperties = await properties.boundingBox(), mobileSource = await source.boundingBox();
  expect(mobileProperties.y).toBeGreaterThanOrEqual(mobilePreview.y + mobilePreview.height - 1);
  expect(mobileSource.y).toBeGreaterThanOrEqual(mobileProperties.y + mobileProperties.height - 1);
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});

test('Developer Studio standalone routes share the guide recipes and preserve navigation', async ({ page }) => {
  for (const id of ['button', 'combobox']) {
    await page.goto('/next/react/studio/' + id + '/');
    await expect(page.getByRole('heading', { name: 'Developer Studio', exact: true })).toBeVisible();
    const studio = page.locator('[data-vf-docs-developer-studio]');
    await expect(studio.getByRole('button', { name: 'Copy code' })).toBeEnabled();
    await expect(page.getByRole('navigation', { name: 'Studio components' }).getByRole('link', { name: 'Button', exact: true })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Studio components' }).locator('[aria-current="page"]')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Component guide', exact: true })).toHaveAttribute('href', new RegExp('components/' + id + '/$'));
    const source = await studio.getByRole('region', { name: 'Generated React usage' }).innerText();
    await page.goto('/next/react/components/' + id + '/?studio=developer');
    await expect(page.locator('[data-vf-docs-developer-studio]').getByRole('region', { name: 'Generated React usage' })).toHaveText(source);
  }
});


for (const [route, root, item] of [
  ['toggle-group', '[data-vf-toggle-group-root]', '[data-vf-toggle-group-item]'],
  ['segmented-control', '[data-vf-segmented-control-root]', '[data-vf-segmented-control-item]'],
]) {
  test('Shared Playground group Size: '+route, async ({page}, testInfo) => {
    // SegmentedControl uses its existing guide, not the admitted review workspace.
    if (route === 'segmented-control') await page.goto('/next/react/components/segmented-control/');
    const studio = route === 'segmented-control'
      ? page.locator('[data-vf-docs-component-playground="Segmented Control"]')
      : await openDeveloperStudio(page, route);
    await expect(studio.getByRole('button', {name:'Copy code'})).toBeEnabled();
    const preview = studio.getByRole('region', {name:/preview/i});
    const specimen = preview.locator(root).first();
    const size = studio.getByRole('radiogroup',{name:'Size',exact:true});
    await expect(size).toHaveCount(1);
    const select = async name => {
      const radio = size.getByRole('radio',{name,exact:true});
      await radio.locator('xpath=ancestor::label[1]').click();
      await expect(radio).toBeChecked();
    };
    const height = () => specimen.locator(item).first().evaluate(el=>el.getBoundingClientRect().height);
    await select('Small (sm)');
    await expect(specimen).toHaveAttribute('data-vf-control-size','sm');
    const small = await height();
    await select('Large (lg)');
    await expect(specimen).toHaveAttribute('data-vf-control-size','lg');
    await expect.poll(height).toBeGreaterThan(small);
    await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('data-vf-control-size="lg"');
    await page.screenshot({path:testInfo.outputPath('playground-size-'+route+'.png')});
    await studio.getByRole('button',{name:'Reset playground'}).click();
    await expect(specimen).not.toHaveAttribute('data-vf-control-size',/./);
    await expect(size.getByRole('radio',{name:'Default',exact:true})).toBeChecked();
  });
}

test('ToggleGroup member override uses the same Size editor and preserves group inheritance', async ({page},testInfo)=>{
  const studio=await openDeveloperStudio(page,'toggle-group');
  const size=studio.getByRole('radiogroup',{name:'Size',exact:true});
  await expect(size).toHaveCount(1);
  await size.getByRole('radio',{name:'Large (lg)',exact:true}).locator('xpath=ancestor::label[1]').click();
  await studio.getByRole('button',{name:/Edit item 1: Day/}).click();
  await expect(size).toHaveCount(2);
  const member=studio.getByRole('group',{name:'Properties for item 1: Day',exact:true}).getByRole('radiogroup',{name:'Size',exact:true});
  await expect(member.getByRole('radio',{name:'Default',exact:true})).toBeChecked();
  const defaultRadio=member.getByRole('radio',{name:'Default',exact:true});
  await defaultRadio.focus();
  await page.keyboard.press('ArrowRight');
  await expect(member.getByRole('radio',{name:'Small (sm)',exact:true})).toBeChecked();
  const preview=studio.getByRole('region',{name:/preview/i});
  const root=preview.locator('[data-vf-toggle-group-root]');
  await expect(root).toHaveAttribute('data-vf-control-size','lg');
  await expect(root.locator('[data-vf-toggle-group-item]').first()).toHaveAttribute('data-vf-size','sm');
  await expect(root.locator('[data-vf-toggle-group-item]').nth(1)).not.toHaveAttribute('data-vf-size',/./);
  const minimums=await root.locator('[data-vf-toggle-group-item]').evaluateAll(items=>items.map(item=>parseFloat(getComputedStyle(item).minBlockSize)));
  expect(minimums[0]).toBeLessThan(minimums[1]);
  await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('data-vf-size="sm"');
  await page.mouse.move(0,0);
  await studio.screenshot({path:testInfo.outputPath('playground-size-member-override.png'),animations:'disabled'});
  await member.getByRole('radio',{name:'Default',exact:true}).locator('xpath=ancestor::label[1]').click();
  await expect(root.locator('[data-vf-toggle-group-item]').first()).not.toHaveAttribute('data-vf-size',/./);
});
