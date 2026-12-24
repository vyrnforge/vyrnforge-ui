import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../tooling/testing/accessibility.mjs';
async function openPreviewOptions(studio) {
  const settings = studio.getByRole('button', { name: 'Preview environment settings', exact: true });
  if (await settings.count()) {
    if (await settings.getAttribute('aria-expanded') !== 'true') await settings.click();
    return;
  }
  const options = studio.locator('[data-vf-docs-preview-options]');
  if (await options.count() && await options.getAttribute('open') === null) await options.locator(':scope > summary').click();
}
async function chooseConfigurationRadio(scope, name) {
  const radio = scope.getByRole('radio', { name, exact: true });
  const label = radio.locator('xpath=ancestor::label[@data-vf-segmented-control-item or contains(@class,"vf-docs-choice-card")][1]');
  if (await label.count()) {
    await label.click();
    await expect(radio).toBeChecked();
  } else await radio.check();
}

test('Button loading replaces only the loading slot and preserve the accessible name', async ({ page }) => {
  await page.goto('/next/react/components/button/');
  const studio = page.locator('[data-vf-docs-component-playground="Button"]');
  const scenario = studio.getByRole('combobox', { name: 'Scenario', exact: true });
  const button = studio.getByRole('region', { name: 'Button preview' }).getByRole('button', { name: 'Save changes' });
  const width = await button.evaluate(node => node.offsetWidth);
  await expect(scenario).toHaveCount(0);
  await studio.getByRole('switch', { name: 'Loading', exact: true }).click();
  await expect(button.locator('[data-vf-action-content]')).toHaveCSS('opacity', '0');
  await expect(button.locator('[data-vf-action-loader]')).toBeVisible();
  await expect(button).toBeEnabled();
  expect(await button.evaluate(node => node.offsetWidth)).toBe(width);
  await studio.getByRole('switch', { name: 'Leading artwork', exact: true }).check();
  await expect(button.locator('[data-vf-action-content]')).toHaveCSS('opacity', '1');
  await expect(button.locator('[data-vf-action-leading-content]')).toHaveCSS('opacity', '0');
  await expect(button.locator('[data-vf-action-leading] [data-vf-action-loader]')).toBeVisible();
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('loading');
});

test('Button playground keeps configuration, interaction and generated usage synchronized', async ({ page }) => {
  await page.goto('/next/react/components/button/');
  const playground = page.locator('[data-vf-docs-component-playground="Button"]');
  const preview = playground.getByRole('region', { name: 'Button preview' });
  const button = preview.getByRole('button', { name: 'Save changes' });
  const code = playground.getByRole('region', { name: 'Generated React usage' });
  await playground.getByRole('button', { name: 'Variant Solid', exact: true }).click();
  await page.getByRole('option', { name: 'Outline', exact: true }).click();
  await chooseConfigurationRadio(playground, 'Large (lg)');
  await expect(button).toHaveAttribute('data-vf-variant', 'outline');
  await expect(button).toHaveAttribute('data-vf-size', 'lg');
  await expect(code).toContainText('variant="outline"');
  const intrinsic = await button.evaluate(node => node.offsetWidth);
  await playground.getByRole('switch', { name: 'Full width' }).check();
  await expect(code).toContainText('width="full"');
  await expect.poll(() => button.evaluate(node => node.offsetWidth)).toBeGreaterThan(intrinsic);
  await button.focus();
  await button.press('Space');
  await expect(preview.getByRole('status')).toHaveText('Activations: 1');
  await playground.getByRole('switch', { name: 'Loading', exact: true }).click();
  await playground.getByRole('switch', { name: 'Disabled', exact: true }).click();
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute('aria-busy', 'true');
  await playground.getByRole('button', { name: 'Reset playground' }).click();
  await expect(button).toBeEnabled();
  await expect(code).toContainText('variant="solid"');
  await expect(preview.getByRole('status')).toBeEmpty();
});

test('Playground preserves source and reflows at narrow widths with clipboard denied', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: () => Promise.reject(new Error('denied')),
    } });
  });
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto('/next/react/components/button/');
  const playground = page.locator('[data-vf-docs-component-playground="Button"]');
  await expect(playground.getByRole('button', { name: 'Copy code' })).toBeEnabled();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await playground.screenshot({ path: testInfo.outputPath('playground-mobile-light.png') });
  await page.evaluate(() => { document.documentElement.dataset.vfTheme = 'dark'; });
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await playground.screenshot({ path: testInfo.outputPath('playground-mobile-dark.png') });
  await playground.getByRole('button', { name: 'Copy code' }).click();
  await expect(playground.getByRole('region', { name: 'Generated React usage' }).locator('pre')).toBeFocused();
  await expect(playground.getByText('Source selected. Use your device copy command.')).toBeVisible();
  await expect(playground).toBeVisible();
  expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await playground.screenshot({ path: testInfo.outputPath('playground-mobile-copy-fallback.png') });
});

test('Component playground reuses a saved Studio draft', async ({ page }) => {
  await page.goto('/next/react/foundations/theme-builder/');
  const studio = page.locator('[data-vf-docs-theme-builder]');
  await studio.locator('[data-vf-docs-builder-palette]').selectOption('teal');
  await studio.getByRole('button', { name: 'Save local draft' }).click();
  await page.goto('/next/react/components/button/');
  const playground = page.locator('[data-vf-docs-component-playground="Button"]');
  const preview = playground.getByRole('region', { name: 'Button preview' });
  await openPreviewOptions(playground);
  await playground.getByRole('button', { name: 'Load Studio theme' }).click();
  await expect(playground.getByLabel('Playground theme')).toHaveValue('light');
  const canvas = preview.locator('.vf-docs-playground-canvas');
  await expect.poll(() => canvas.evaluate(node => getComputedStyle(node).getPropertyValue('--vf-color-accent-background').trim())).toBe('#0f766e');
  await playground.getByLabel('Playground theme').selectOption('dark');
  await expect.poll(() => canvas.evaluate(node => getComputedStyle(node).getPropertyValue('--vf-color-accent-background').trim())).toBe('#5eead4');
  await expect(playground.getByRole('region', { name: 'Generated React usage' })).toContainText('Save changes');
});

test('Direct family properties, callbacks, reset and sensitive-event redaction stay synchronized', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/button/');
  const studio = page.locator('[data-vf-docs-component-studio]');
  await expect(studio.getByRole('combobox', { name: 'Property group' })).toHaveCount(0);
  await expect(studio.getByRole('searchbox', { name: 'Find properties' })).toHaveCount(0);
  await expect(studio.getByRole('radiogroup', { name: 'Presentation', exact: true })).toHaveCount(0);
  await expect(studio.getByRole('textbox',{ name:'Label',exact:true })).toBeVisible();
  await studio.getByRole('textbox',{name:'Label',exact:true}).fill('Publish');
  const preview = studio.getByRole('region',{name:'Button preview'});
  const code = studio.getByRole('region',{name:'Generated React usage'});
  await expect(preview.getByRole('button',{name:'Publish'})).toBeVisible();
  await expect(code).toContainText('Publish');
  await expect(studio.getByRole('radio',{name:'Large (lg)',exact:true})).toBeVisible();
  await expect(studio.getByRole('radiogroup',{name:'Size',exact:true})).toHaveCount(1);
  await expect(studio.getByRole('radiogroup',{name:'FAB shape'})).toHaveCount(0);
  await preview.getByRole('button',{name:'Publish'}).click();
  await studio.getByRole('tablist',{name:'Playground sections'}).getByRole('tab',{name:'Events',exact:true}).click();
  await expect(studio.getByRole('table', {name:'Preview events'})).toContainText('onClick');
  await studio.getByRole('button',{name:'Clear events'}).click();
  await expect(studio.getByText('Interact with the preview to see callbacks.')).toBeVisible();
  await studio.getByRole('button', { name: 'Focus the preview' }).click();
  await expect(preview).toBeFocused();
  await preview.getByRole('button',{name:'Publish'}).click();
  await expect(studio.getByRole('table',{name:'Preview events'}).locator('time')).toHaveCount(1);
  await expect(studio.getByRole('columnheader',{name:'Time'})).toBeVisible();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({path:testInfo.outputPath('shared-event-history-desktop.png')});
  await page.setViewportSize({width:390,height:844});
  await expect.poll(() => page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({path:testInfo.outputPath('shared-event-history-mobile.png')});
  await page.setViewportSize({width:1440,height:1000});
  await studio.getByRole('tablist',{name:'Playground sections'}).getByRole('tab',{name:'Playground',exact:true}).click();
  await studio.getByRole('combobox',{name:'Quick preview appearance'}).selectOption('dark');
  await chooseConfigurationRadio(studio.getByRole('radiogroup',{name:'Quick preview width'}), '320 px');
  await openPreviewOptions(studio);
  await expect(studio.getByRole('combobox',{name:'Preview appearance',exact:true})).toHaveCount(0);
  await expect(studio.getByRole('combobox',{name:'Preview width',exact:true})).toHaveCount(0);
  await expect(studio.getByRole('combobox',{name:'Preview direction',exact:true})).toHaveCount(0);
  await studio.getByRole('combobox',{name:'Quick preview direction'}).selectOption('rtl');
  await expect(preview.locator('.vf-docs-studio-viewport')).toHaveAttribute('dir','rtl');
  await expect(studio.getByRole('button',{name:'Reset preview environment'})).toBeEnabled();
  await expect(studio.getByRole('combobox',{name:'Scenario'})).toHaveCount(0);
  await expect(preview.locator('.vf-docs-studio-viewport')).toHaveAttribute('data-vf-theme','dark');
  await expect(code).not.toContainText(/ThemeScope|320px/);
  const choices = page.getByRole('group', { name: 'Button capability', exact: true });
  await choices.getByRole('button',{name:'FAB',exact:true}).click();
  await studio.getByRole('switch',{name:'Extended FAB',exact:true}).check();
  await expect(preview.locator('[data-vf-fab]')).toBeVisible();
  await expect(code).toContainText('extended');
  await expect(preview.locator('.vf-docs-studio-viewport')).toHaveAttribute('dir','rtl');
  await expect(preview.locator('.vf-docs-studio-viewport')).toHaveAttribute('data-vf-theme','dark');
  await openPreviewOptions(studio);
  await studio.getByRole('button',{name:'Reset preview environment'}).click();
  await expect(preview.locator('.vf-docs-studio-viewport')).not.toHaveAttribute('dir','rtl');
  await expect(code).toContainText('extended');
  await expect(studio.getByRole('switch', { name: 'Trailing artwork', exact: true })).toBeVisible();
  await studio.getByRole('button',{name:'Reset playground'}).click();
  await expect(preview.locator('[data-vf-fab]')).toBeVisible();
  await expect(choices.getByRole('button', { name: 'FAB', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(studio.getByRole('switch', { name: 'Extended FAB', exact: true })).not.toBeChecked();
  await expect(studio.getByRole('switch', { name: 'Trailing artwork', exact: true })).toHaveCount(0);
  await choices.getByRole('button', { name: 'Button', exact: true }).click();
  await expect(preview.getByRole('button',{name:'Save changes'})).toBeVisible();
  await page.setViewportSize({width:1440,height:1000});
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({path:testInfo.outputPath('studio-button-desktop.png')});
  await page.goto('/next/react/components/text-field/');
  const textStudio = page.locator('[data-vf-docs-component-studio]');
  await textStudio.getByRole('combobox',{name:'Scenario',exact:true}).selectOption('Password');
  const input = textStudio.getByRole('region',{name:'TextField preview'}).locator('input[type=password]');
  await input.fill('never record this');
  await textStudio.getByRole('tab',{name:'Events',exact:true}).click();
  await expect(textStudio.getByRole('table', {name:'Preview events'})).toContainText('onChange');
  await expect(textStudio.getByRole('table', {name:'Preview events'})).not.toContainText('never record this');
  await textStudio.getByRole('tab',{name:'Playground',exact:true}).click();
  await textStudio.getByRole('combobox',{name:'Scenario',exact:true}).selectOption('Auto-expanding message');
  await expect(textStudio.locator('[data-vf-textarea]')).toBeVisible();
  await expect(textStudio.getByRole('region',{name:'Generated React usage'})).toContainText('autosize');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await textStudio.screenshot({path:testInfo.outputPath('studio-textfield-desktop.png')});
});

test('Studio relationships expose real destinations without replacing the live preview', async ({page,request},testInfo)=>{
  test.setTimeout(90_000);
  for(const id of ['button','combobox']){
    await page.setViewportSize({width:1440,height:1000});
    await page.goto('/next/react/components/'+id+'/');
    const playground=page.locator('[data-vf-docs-component-playground]');
    const relationships=playground.getByRole('region',{name:'Component relationships'});
    if (id === 'button') await expect(relationships).toHaveCount(0);
    else {
      await playground.getByRole('tab',{name:'API',exact:true}).click();
      await expect(relationships).toBeVisible();
    }
    await expect(playground.getByRole('region',{name:/ preview$/})).toHaveCount(1);
    await expect(playground.getByRole('region',{name:'Live measurements'})).toBeVisible();
    if (id === 'button') await expect(playground.getByRole('region',{name:'Generated React usage'})).toBeVisible();
    const response=await request.get('/next/react/components/'+id+'/relationships.json');
    expect(response.ok()).toBe(true);
    const payload=await response.json();
    expect(payload.unit).toBe('component:'+id);
    const hrefs=await relationships.getByRole('link').evaluateAll(links=>links.map(link=>link.href));
    expect(hrefs).toHaveLength(payload.componentRelations.length);
    for(const href of hrefs) {
      const url=new URL(href);
      if(url.origin===new URL(page.url()).origin) expect((await request.get(url.pathname)).ok(), href).toBe(true);
      else {
        expect(url.origin).toBe('https://github.com');
        expect(url.pathname).toMatch(/^\/vyrnforge\/vyrnforge-ui\/tree\/main\/product\/(?:components|patterns)\/.+\/(?:react|web)\/$/);
      }
    }
    if(id==='button'){
      expect(payload.componentRelations).toEqual([]);
      await expect(relationships).toHaveCount(0);
      await expect(playground.getByRole('region',{name:'Button preview'}).getByRole('button',{name:'Save changes'})).toBeVisible();
    }
    if(id==='combobox'){
      expect(payload.componentRelations.map(edge=>edge.target).sort()).toEqual(['component:chip','component:icon','component:tag-group','component:text-field','pattern:loading']);
      for(const target of ['components/chip','components/icon','patterns/loading','components/text-field']) expect(hrefs.filter(href=>href.endsWith('/'+target+'/'))).toHaveLength(1);
      expect(hrefs.filter(href=>href.endsWith('/tag-group/') || href.endsWith('/tag-group/react/'))).toHaveLength(1);
      await playground.getByRole('tab',{name:'Playground',exact:true}).click();
      await expect(playground.getByRole('region',{name:'Generated React usage'})).toBeVisible();
      const editor=playground.getByRole('region',{name:'Combobox preview'}).getByRole('combobox',{name:'Country'});
      await editor.click();
      await expect(page.getByRole('listbox',{name:'Country'})).toBeVisible();
      await editor.press('Escape');
      await expect(page.getByRole('listbox',{name:'Country'})).toBeHidden();
    }
    if (id === 'combobox') await playground.getByRole('tab',{name:'API',exact:true}).click();
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1' && id !== 'button') await relationships.screenshot({path:testInfo.outputPath(id+'-relationships-desktop.png'),animations:'disabled'});
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await playground.screenshot({path:testInfo.outputPath(id+'-playground-measurements-desktop.png'),animations:'disabled'});
    await page.setViewportSize({width:375,height:900});
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    if (id === 'button') await expect(relationships).toHaveCount(0);
    else await expect(relationships).toBeVisible();
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await playground.screenshot({path:testInfo.outputPath(id+'-playground-measurements-mobile.png'),animations:'disabled'});
  }
});

test('Button visual editors retain keyboard selection, help and preview environment parity', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/button/');
  const studio = page.locator('[data-vf-docs-developer-studio]');
  const reset = studio.getByRole('button', { name: 'Reset playground' });
  await expect(reset).toBeEnabled();
  await expect(reset).toHaveText('Reset');
  const defaultSize = studio.getByRole('radiogroup', { name: 'Size', exact: true }).getByRole('radio', { name: 'Default', exact: true });
  await expect(defaultSize).toBeChecked();
  await expect(defaultSize.locator('..')).toContainText('Auto');
  await expect(studio.locator('.vf-docs-quick-controls')).toHaveCount(0);
  await expect(studio.getByRole('region', { name: 'Properties', exact: true }).getByRole('radiogroup', { name: 'Size', exact: true })).toHaveCount(1);
  const variant = studio.getByRole('button', { name: /^Variant / });
  await expect(variant).toHaveAccessibleName('Variant Solid');
  await variant.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(variant).toHaveAccessibleName('Variant Soft');
  const source = studio.getByRole('region', { name: 'Generated React usage' });
  await expect(source).toContainText('variant="soft"');
  const before = await source.innerText();
  const theme = studio.getByRole('combobox', { name: 'Quick preview appearance' });
  await expect(theme).toHaveValue('inherit');
  await theme.selectOption('dark');
  await expect(studio.locator('.vf-docs-studio-viewport')).toHaveAttribute('data-vf-theme', 'dark');
  await expect(source).toHaveText(before);
  await expect(variant).toHaveAccessibleDescription(/Controls the visual emphasis/);
  const help = studio.getByRole('button', { name: 'Help for Variant', exact: true });
  const tooltip = studio.getByRole('tooltip', { name: /Controls the visual emphasis/ });
  const beforeHelp = await variant.boundingBox();
  await help.focus();
  await expect(tooltip).toBeVisible();
  expect(await variant.boundingBox()).toEqual(beforeHelp);
  await page.keyboard.press('Escape');
  await expect(tooltip).toBeHidden();
  await expect(help).toBeFocused();
  await reset.focus();
  await help.hover();
  await expect(tooltip).toBeVisible();
  expect(await variant.boundingBox()).toEqual(beforeHelp);
  await page.keyboard.press('Escape');
  await expect(tooltip).toBeHidden();
  await help.click();
  await expect(tooltip).toBeVisible();
  expect(await variant.boundingBox()).toEqual(beforeHelp);
  await page.keyboard.press('Escape');
  await expect(tooltip).toBeHidden();
  await expect(studio.locator('.vf-docs-inspector-help')).toHaveCount(0);
  await reset.focus();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('button-visual-editor-desktop.png'), fullPage: true });
  await page.getByRole('group', { name: 'Button capability', exact: true }).getByRole('button', { name: 'FAB', exact: true }).click();
  await expect(studio.getByRole('radiogroup', { name: 'FAB shape' })).toBeVisible();
  await chooseConfigurationRadio(studio.getByRole('radiogroup', { name: 'FAB shape' }), 'round');
  await expect(source).toContainText('shape="round"');
  await expect(studio.getByRole('region', { name: 'Button preview' }).locator('[data-vf-fab]')).toHaveAttribute('data-vf-fab-shape', 'round');
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 375, height: 900 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await expectNoAxeViolations(page, { include: '[data-vf-docs-developer-studio]', tags: ['wcag2a', 'wcag2aa', 'wcag21aa'] });
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({ path: testInfo.outputPath('button-visual-editor-fab-mobile.png') });
});



test('Button native type inspector exercises actual submit and reset semantics', async ({ page }) => {
  await page.goto('/next/react/components/button/');
  const studio = page.locator('[data-vf-docs-component-playground="Button"]');
  const type = studio.getByRole('combobox', { name: 'Native type' });
  const preview = studio.getByRole('region', { name: 'Button preview' });
  const action = preview.getByRole('button', { name: 'Save changes' });
  const tabs = studio.getByRole('tablist', { name: 'Playground sections' });
  await expect(type).toHaveValue('button');
  await expect(studio.locator('.vf-docs-property-filters')).toHaveCount(0);
  await type.selectOption('submit');
  await expect(action).toHaveAttribute('type', 'submit');
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('type="submit"');
  await preview.getByRole('textbox', { name: 'Form value' }).fill('Edited');
  await action.click();
  await tabs.getByRole('tab', { name: 'Events' }).click();
  await expect(studio.getByRole('table', { name: 'Preview events' })).toContainText('onSubmit');
  await type.selectOption('reset');
  await expect(action).toHaveAttribute('type', 'reset');
  await preview.getByRole('textbox', { name: 'Form value' }).fill('Another');
  await action.click();
  await expect(preview.getByRole('textbox', { name: 'Form value' })).toHaveValue('Example');
  await expect(studio.getByRole('table', { name: 'Preview events' })).toContainText('onReset');
  await tabs.getByRole('tab', { name: 'Playground' }).click();
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('type="reset"');
  await studio.getByRole('button', { name: 'Reset playground' }).click();
  await expect(type).toHaveValue('button');
  await expect(preview.getByRole('textbox', { name: 'Form value' })).toHaveCount(0);
});


test('OTPField Studio renders rounded slots with native input, grouping and active state', async ({page},testInfo)=>{
  for(const viewport of [{width:1440,height:1000},{width:375,height:900}]){
    await page.setViewportSize(viewport);
    await page.goto('/next/react/components/otp-field/');
    const studio=page.locator('[data-vf-docs-family-studio]');
    const input=studio.getByRole('textbox',{name:'Example verification code',exact:true});
    const host=input.locator('..');
    const layer=host.locator('[data-vf-otp-field-slots]');
    const slots=layer.locator('[data-vf-otp-field-slot]');
    await expect(input).toHaveCount(1);
    await expect(input).toHaveAttribute('maxlength','6');
    await expect(input).toHaveAttribute('autocomplete','one-time-code');
    await expect(layer).toBeVisible();
    await expect(slots).toHaveCount(6);
    await expect(slots.first()).toHaveCSS('border-top-left-radius',/[1-9]/);
    await input.fill('048');
    await input.press('End');
    await expect(slots.nth(3)).toHaveAttribute('data-vf-active','');
    await expect(layer.locator('[data-vf-filled]')).toHaveCount(3);
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await host.screenshot({path:testInfo.outputPath('otp-rounded-active-'+viewport.width+'.png'),animations:'disabled'});
    await input.fill('001234');
    await expect(input).toHaveValue('001234');
    await input.press('End');
    expect(await input.evaluate(el=>el.scrollLeft)).toBeLessThanOrEqual(1);
    await input.evaluate(el=>{
      el.setAttribute('data-vf-otp-field-layout','grouped');
      el.setAttribute('data-vf-otp-field-groups','2,2,2');
    });
    await expect(layer.locator('[data-vf-group-start]')).toHaveCount(3);
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await host.screenshot({path:testInfo.outputPath('otp-grouped-'+viewport.width+'.png'),animations:'disabled'});
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  }
});


// Representative documentation adapters: multiline source, sensitive event
// redaction, and numeric callbacks. Product-owned specs cover the native
// editors; dedicated Studio tests cover TextField, SearchField and OTPField.
for (const [id, viewport] of [
  ['textarea', {width:1440,height:1000}],
  ['password-field', {width:375,height:900}],
  ['number-field', {width:1440,height:1000}],
]) {
  test('Input family focused workspace: ' + id, async ({page,request},testInfo) => {
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    await page.goto('/next/react/components/'+id+'/');
    const studio=page.locator('[data-vf-docs-family-studio]');
    await expect(studio).toHaveAttribute('data-vf-docs-family-rail','');
    await expect(studio.locator('[data-vf-docs-capability]')).toHaveCount(7);
    await expect(studio.locator('[data-vf-docs-capability="component:'+id+'"]')).toHaveAttribute('aria-pressed','true');
    await expect(studio.locator('[data-vf-docs-preview-header]')).toHaveCount(1);
    await expect(studio.getByRole('radiogroup',{name:'Quick preview width'})).toHaveCount(1);
    const source=studio.getByRole('region',{name:'Generated React usage'});
    await expect(source).toContainText('@vyrnforge/react/'+id);
    const scenario=studio.getByRole('combobox',{name:'Scenario',exact:true});
    const preview=studio.getByRole('region',{name:/ preview$/});
    if(viewport.width<400){
      await chooseConfigurationRadio(studio.getByRole('radiogroup',{name:'Quick preview appearance'}),'Dark preview');
      await chooseConfigurationRadio(studio.getByRole('radiogroup',{name:'Quick preview direction'}),'RTL');
      await expect(preview.locator('.vf-docs-studio-viewport')).toHaveAttribute('dir','rtl');
      await expect(preview.locator('.vf-docs-studio-viewport')).toHaveAttribute('data-vf-theme','dark');
    }
    let callback='onChange',payload='"length":12';
    const privateValue='sample-secret';
    if(id==='textarea'){
      await scenario.selectOption('Auto-expanding notes');
      const input=preview.getByRole('textbox',{name:'Notes',exact:true});
      await input.fill(privateValue);
      payload='"length":'+privateValue.length;
      await expect(source).toContainText('autosize');
    } else if(id==='password-field'){
      const input=preview.getByLabel('Example password',{exact:true});
      await expect(input).toHaveAttribute('type','password');
      await input.fill(privateValue);
      await preview.getByRole('button',{name:'Show password',exact:true}).click();
      await expect(input).toHaveAttribute('type','text');
      await expect(input).toHaveValue(privateValue);
      callback='onVisibleChange';payload='"visible":true';
    } else {
      await scenario.selectOption('Quantity');
      const input=preview.getByRole('spinbutton',{name:'Quantity',exact:true});
      await expect(input).toHaveValue('1');
      await preview.getByRole('button',{name:'Increase Quantity',exact:true}).click();
      await expect(input).toHaveValue('2');
      callback='onValueChange';payload='"hasValue":true';
      await expect(studio.getByRole('checkbox',{name:'Right to left',exact:true})).toHaveCount(0);
    }
    await studio.getByRole('tab',{name:'Events',exact:true}).click();
    const events=studio.getByRole('table',{name:'Preview events'});
    await expect(events).toContainText(callback);
    await expect(events).toContainText(payload);
    await expect(events).not.toContainText(privateValue);
    await expect(events).not.toContainText('Preview value changed');
    await studio.getByRole('tab',{name:'API',exact:true}).click();
    await studio.getByText('Runnable examples',{exact:true}).click();
    const example=studio.getByRole('list',{name:'Runnable examples'}).getByRole('link').first();
    await expect(example).toBeVisible();
    const examplePath = new URL(await example.getAttribute('href'), page.url()).pathname;
    expect((await request.get(examplePath)).ok(), examplePath).toBe(true);
    await studio.getByRole('tab',{name:'Playground',exact:true}).click();
    await studio.getByRole('button',{name:'Reset playground'}).click();
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath(id+'-input-workspace-'+viewport.width+'.png')});
  });
}


// Native selection and managed Autocomplete represent the distinct consumer
// event paths. Select popup binding and MultiSelect summaries have dedicated
// Studio integration cases; collection semantics belong to product tests.
for (const [id, viewport] of [
  ['native-select', {width:1440,height:1000}],
  ['combobox', {width:375,height:900}],
]) {
  test('Collection family focused workspace: '+id,async({page,request},testInfo)=>{
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    await page.goto('/next/react/components/'+id+'/');
    const studio=page.locator('[data-vf-docs-family-studio]');
    const preview=studio.getByRole('region',{name:/ preview$/});
    await expect(studio).toHaveAttribute('data-vf-docs-family-rail','');
    await expect(studio.locator('[data-vf-docs-capability]')).toHaveCount(5);
    await expect(studio.locator('[data-vf-docs-capability="component:'+id+'"]')).toHaveAttribute('aria-pressed','true');
    await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('@vyrnforge/react/'+id);
    await expect(studio.getByRole('radiogroup',{name:'Quick preview width'})).toHaveCount(1);
    if(viewport.width<400){
      await chooseConfigurationRadio(studio.getByRole('radiogroup',{name:'Quick preview appearance'}),'Dark preview');
      await chooseConfigurationRadio(studio.getByRole('radiogroup',{name:'Quick preview direction'}),'RTL');
    }
    const scenario=studio.getByRole('combobox',{name:'Scenario',exact:true});
    let event='onValueChange',payload='"value":"sg"';
    await page.mouse.move(0,0);
    if(id==='native-select'){
      await scenario.selectOption('Selected country');
      const control=preview.getByRole('combobox',{name:'Country',exact:true});
      await expect(control).toHaveValue('id');
      await control.selectOption('sg');
      await expect(control).toHaveValue('sg');
      event='onChange';
    }else{
      await scenario.selectOption('Advanced list');
      const input=preview.getByRole('combobox',{name:'Country',exact:true});
      await input.click();
      const options=preview.getByRole('listbox',{name:'Country',exact:true});
      await expect(options.getByRole('option')).toHaveCount(2);
      if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath(id+'-collection-open-'+viewport.width+'.png')});
      await input.press('Escape');
      await expect(options).toBeHidden();
      await scenario.selectOption('Managed creation');
      await input.fill('Nova');
      await preview.getByRole('option',{name:'Create "Nova"'}).click();
      const dialog=preview.getByRole('dialog',{name:'Create country'});
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button',{name:'Approve and create'}).click();
      await expect(dialog).toBeHidden();
      await expect(input).toHaveValue('Nova');
      event='Create approved';payload='"optionCount":4';
    }
    await studio.getByRole('tab',{name:'Events',exact:true}).click();
    const events=studio.getByRole('table',{name:'Preview events'});
    await expect(events).toContainText(event);
    await expect(events).toContainText(payload);
    await expect(events).not.toContainText('Preview value changed');
    await studio.getByRole('tab',{name:'API',exact:true}).click();
    await studio.getByText('Runnable examples',{exact:true}).click();
    const example=studio.getByRole('list',{name:'Runnable examples'}).getByRole('link').first();
    await expect(example).toBeVisible();
    const examplePath = new URL(await example.getAttribute('href'), page.url()).pathname;
    expect((await request.get(examplePath)).ok(), examplePath).toBe(true);
    await studio.getByRole('tab',{name:'Playground',exact:true}).click();
    await studio.getByRole('button',{name:'Reset playground'}).click();
    await page.mouse.move(0,0);
    await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath(id+'-collection-workspace-'+viewport.width+'.png')});
  });
}

test('Tabs uses the shared compact workspace with single property and direction ownership', async ({page}, testInfo) => {
  test.setTimeout(120_000);
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/tabs/');
  const studio=page.locator('[data-vf-docs-component-playground="Tabs"]');
  const preview=studio.getByRole('region',{name:'Tabs preview'});
  const root=preview.locator('[data-vf-tabs-root]');
  const source=studio.getByRole('region',{name:'Generated React usage'});
  const properties=studio.getByRole('region',{name:'Properties',exact:true});
  await expect(studio.getByRole('button',{name:'Copy code'})).toBeEnabled();
  await expect(studio.locator('[data-vf-docs-preview-header]')).toHaveCount(1);
  await expect(studio.locator('[data-vf-docs-preview-panel]')).toHaveCount(1);
  await expect(studio.getByRole('tablist',{name:'Playground sections'}).getByRole('tab')).toHaveText(['Playground','Events','API','CSS','Standards','Insights']);
  for (const name of ['Orientation','Appearance','Size']) {
    await expect(properties.getByRole('radiogroup',{name,exact:true})).toHaveCount(1);
    await expect(studio.getByRole('group',{name:'Measurement '+name,exact:true})).toHaveCount(0);
  }
  await chooseConfigurationRadio(properties.getByRole('radiogroup',{name:'Size',exact:true}),'Large (lg)');
  await expect(root.locator('[data-vf-tabs-list]')).toHaveAttribute('data-vf-tabs-size','lg');
  await expect(source).toContainText('data-vf-tabs-size="lg"');
  await studio.getByRole('button',{name:'Inspect measurements',exact:true}).click();
  await expect(studio.getByRole('radiogroup',{name:'Size',exact:true})).toHaveCount(1);
  await expect(studio.getByRole('group',{name:'Measurement Size',exact:true})).toHaveCount(0);
  await studio.getByRole('button',{name:'Inspect measurements',exact:true}).click();
  const direction=studio.getByRole('radiogroup',{name:'Quick preview direction',exact:true});
  await expect(direction).toHaveCount(1);
  await expect(studio.getByRole('radiogroup',{name:'Direction',exact:true})).toHaveCount(0);
  await expect(studio.getByRole('combobox',{name:'Direction',exact:true})).toHaveCount(0);
  await expect(studio.getByRole('combobox',{name:'Preview direction',exact:true})).toHaveCount(0);
  const overview=preview.getByRole('tab',{name:'Overview',exact:true});
  const billing=preview.getByRole('tab',{name:'Billing',exact:true});
  const security=preview.getByRole('tab',{name:'Security',exact:true});
  await chooseConfigurationRadio(direction,'RTL');
  await expect(root).toHaveAttribute('dir','rtl');
  await overview.focus();
  await overview.press('ArrowLeft');
  await expect(billing).toBeFocused();
  await expect(billing).toHaveAttribute('aria-selected','true');
  await billing.press('ArrowRight');
  await expect(overview).toBeFocused();
  await expect(overview).toHaveAttribute('aria-selected','true');
  await expect(source).not.toContainText('dir="rtl"');
  await page.mouse.move(1,1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({path:testInfo.outputPath('tabs-compact-rtl-desktop.png'),animations:'disabled'});
  await studio.getByRole('tab',{name:'Events',exact:true}).click();
  const events=studio.getByRole('table',{name:'Preview events'});
  await expect(events).toContainText('onValueChange');
  await expect(events).not.toContainText('Preview value changed');
  await studio.getByRole('tab',{name:'Playground',exact:true}).click();
  await chooseConfigurationRadio(direction,'LTR');
  await expect(root).toHaveAttribute('dir','ltr');
  await overview.focus();
  await overview.press('ArrowRight');
  await expect(billing).toBeFocused();
  await billing.press('ArrowRight');
  await expect(security).toBeFocused();
  await properties.getByRole('combobox',{name:'Scenario',exact:true}).selectOption({label:'Manual activation'});
  await overview.focus();
  await overview.press('ArrowRight');
  await expect(billing).toBeFocused();
  await expect(overview).toHaveAttribute('aria-selected','true');
  await billing.press('Enter');
  await expect(billing).toHaveAttribute('aria-selected','true');
  await chooseConfigurationRadio(direction,'Page direction');
  await page.evaluate(()=>{document.documentElement.dir='rtl';});
  await expect(root).toHaveAttribute('dir','rtl');
  await page.evaluate(()=>{document.documentElement.dir='ltr';});
  await expect(root).toHaveAttribute('dir','ltr');
  await chooseConfigurationRadio(direction,'RTL');
  await chooseConfigurationRadio(studio.getByRole('radiogroup',{name:'Quick preview appearance',exact:true}),'Dark preview');
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('tabs-compact-dark-rtl-mobile.png'),fullPage:true,animations:'disabled'});
});

test('TextField uses one editing mode and only applicable row controls', async ({page}, testInfo) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/text-field/');
  const studio=page.locator('[data-vf-docs-component-playground="TextField"]');
  const properties=studio.getByRole('region',{name:'Properties',exact:true});
  const preview=studio.getByRole('region',{name:'TextField preview'});
  const source=studio.getByRole('region',{name:'Generated React usage'});
  const mode=properties.getByRole('group',{name:'Editing mode',exact:true});
  await expect(mode).toHaveCount(1);
  await expect(properties.getByRole('checkbox',{name:'Multiline',exact:true})).toHaveCount(0);
  await expect(properties.getByRole('checkbox',{name:'Autosize',exact:true})).toHaveCount(0);
  await expect(preview.locator('input[data-vf-input]')).toBeVisible();
  await expect(properties.getByRole('combobox',{name:'Type',exact:true})).toBeVisible();
  await chooseConfigurationRadio(mode,'Multiline');
  const textarea=preview.locator('textarea[data-vf-textarea]');
  await expect(textarea).toBeVisible();
  await expect(textarea).toHaveAttribute('rows','3');
  await expect(properties.getByRole('combobox',{name:'Type',exact:true})).toHaveCount(0);
  await expect(properties.getByRole('group',{name:'Rows',exact:true})).toHaveCount(1);
  await expect(properties.getByRole('radiogroup',{name:'Minimum rows',exact:true})).toHaveCount(0);
  await expect(source).toContainText('multiline');
  await chooseConfigurationRadio(mode,'Autosize');
  await expect(textarea).toBeVisible();
  await expect(properties.getByRole('group',{name:'Rows',exact:true})).toHaveCount(0);
  await expect(properties.getByRole('radiogroup',{name:'Minimum rows',exact:true})).toHaveCount(1);
  await expect(properties.getByRole('radiogroup',{name:'Maximum rows',exact:true})).toHaveCount(1);
  await expect(source).toContainText('autosize');
  await expect(source).not.toContainText('multiline');
  await textarea.fill('First line\nSecond line\nThird line');
  await page.mouse.move(0,0);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({path:testInfo.outputPath('textfield-single-editing-mode.png'),animations:'disabled'});
  await studio.getByRole('button',{name:'Reset playground'}).click();
  await expect(preview.locator('input[data-vf-input]')).toBeVisible();
  await expect(mode.getByRole('radio',{name:'Single line',exact:true})).toBeChecked();
});

test('RangeSlider exposes supported bounds and endpoint names and keeps real range inputs and usage synchronized', async ({page}, testInfo) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/range-slider/');
  const studio=page.locator('[data-vf-docs-family-studio]');
  await expect(studio.locator('[data-vf-docs-capability="component:range-slider"]')).toHaveAttribute('aria-pressed','true');
  const properties=studio.getByRole('region',{name:'Properties',exact:true});
  const preview=studio.getByRole('region',{name:/ preview$/});
  const source=studio.getByRole('region',{name:'Generated React usage'});
  await properties.getByRole('combobox',{name:'Scenario',exact:true}).selectOption({label:'Signed interval'});
  const lower=preview.getByRole('slider',{name:'Lower temperature'});
  const upper=preview.getByRole('slider',{name:'Upper temperature'});
  await expect(lower).toHaveAttribute('min','-20');
  await expect(upper).toHaveAttribute('max','50');
  await expect(lower).toHaveValue('-10');
  await expect(upper).toHaveValue('30');
  await lower.focus();
  await lower.press('ArrowRight');
  await expect(lower).toHaveValue('-5');
  await expect(properties.getByRole('spinbutton',{name:'Lower value',exact:true})).toHaveValue('-5');
  await expect(source).toContainText('min={-20}');
  await expect(source).toContainText('max={50}');
  await expect(source).toContainText('defaultValue={[-5,30]}');
  await properties.getByRole('textbox',{name:'Upper endpoint label',exact:true}).fill('Upper limit');
  await expect(preview.getByRole('slider',{name:'Upper limit'})).toBeVisible();
  await expect(source).toContainText('endLabel="Upper limit"');
  await expect(properties.getByRole('radiogroup',{name:'Size',exact:true})).toHaveCount(0);
  await page.mouse.move(1,1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({path:testInfo.outputPath('range-slider-applicable-bounds.png'),animations:'disabled'});
  await studio.getByRole('button',{name:'Reset playground'}).click();
  await expect(preview.getByRole('slider',{name:'Minimum price'})).toHaveValue('20');
  await expect(preview.getByRole('slider',{name:'Maximum price'})).toHaveValue('80');
});

test('Slider tooltip and Rating input options only appear when applicable', async ({page},testInfo) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/slider/');
  let studio=page.locator('[data-vf-docs-component-playground="Slider"]');
  let properties=studio.getByRole('region',{name:'Properties',exact:true});
  const tooltip=properties.getByRole('radiogroup',{name:'Value tooltip',exact:true});
  await expect(tooltip).toHaveCount(1);
  await expect(properties.getByText('Tooltip placement',{exact:true})).toHaveCount(0);
  await expect(properties.getByRole('radiogroup',{name:'Tooltip size',exact:true})).toHaveCount(0);
  await chooseConfigurationRadio(tooltip,'always');
  await expect(properties.getByText('Tooltip placement',{exact:true})).toBeVisible();
  await expect(properties.getByText('Percent format',{exact:true})).toBeVisible();
  await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText("display: 'always'");
  await chooseConfigurationRadio(tooltip,'off');
  await expect(properties.getByText('Tooltip placement',{exact:true})).toHaveCount(0);
  await expect(studio.getByRole('region',{name:'Generated React usage'})).not.toContainText(/\btooltip(?:=|\s)/);
  await page.goto('/next/react/components/rating/');
  studio=page.locator('[data-vf-docs-component-playground="Rating"]');
  properties=studio.getByRole('region',{name:'Properties',exact:true});
  await properties.getByRole('combobox',{name:'Scenario',exact:true}).selectOption({label:'Review score'});
  for(const name of ['Precision','Clearable','Controlled usage','Controlled usage source','Disabled']) await expect(properties.getByText(name,{exact:true})).toHaveCount(0);
  const preview=studio.getByRole('region',{name:'Rating preview'});
  await expect(preview.getByRole('img',{name:'Product quality: 4.5 out of 5'})).toBeVisible();
  await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('value={4.5}');
  await page.mouse.move(1,1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({path:testInfo.outputPath('rating-readonly-applicable-properties.png'),animations:'disabled'});
  await studio.getByRole('button',{name:'Reset playground'}).click();
  await expect(properties.getByText('Precision',{exact:true})).toBeVisible();
});

test('OTPField and SearchField expose only relevant native input composition options', async ({page},testInfo) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/otp-field/');
  let studio=page.locator('[data-vf-docs-family-studio]');
  let properties=studio.getByRole('region',{name:'Properties',exact:true});
  let source=studio.getByRole('region',{name:'Generated React usage'});
  let scenario=properties.getByRole('combobox',{name:'Scenario',exact:true});
  await expect(properties.getByRole('textbox',{name:'Group lengths',exact:true})).toHaveCount(0);
  await scenario.selectOption({label:'Three groups of two'});
  await expect(properties.getByRole('textbox',{name:'Group lengths',exact:true})).toHaveValue('2,2,2');
  await expect(studio.getByRole('textbox',{name:'Example verification code',exact:true})).toHaveAttribute('data-vf-otp-field-groups','2,2,2');
  await scenario.selectOption({label:'Continuous editor'});
  await expect(properties.getByRole('textbox',{name:'Group lengths',exact:true})).toHaveCount(0);
  await expect(properties.getByText('Empty position marker',{exact:true})).toHaveCount(0);
  await expect(source).not.toContainText(/data-vf-otp-field-(groups|marker)=/);
  await page.goto('/next/react/components/search-field/');
  studio=page.locator('[data-vf-docs-family-studio]');
  properties=studio.getByRole('region',{name:'Properties',exact:true});
  source=studio.getByRole('region',{name:'Generated React usage'});
  scenario=properties.getByRole('combobox',{name:'Scenario',exact:true});
  await scenario.selectOption({label:'Read-only query'});
  const preview=studio.getByRole('region',{name:/ preview$/});
  const input=preview.getByRole('searchbox',{name:'Search projects',exact:true});
  await expect(input).toHaveAttribute('readonly','');
  await expect(input).toHaveValue('forge');
  await expect(preview.getByRole('button',{name:'Clear search',exact:true})).toHaveCount(0);
  await expect(properties.getByText('Clear action',{exact:true})).toHaveCount(0);
  await expect(source).toContainText('readOnly');
  await expect(source).not.toContainText('SearchFieldClear');
  await page.mouse.move(1,1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({path:testInfo.outputPath('search-field-readonly-applicable.png'),animations:'disabled'});
  await studio.getByRole('button',{name:'Reset playground'}).click();
  await expect(preview.getByRole('button',{name:'Clear search',exact:true})).toBeVisible();
});

test('Standalone ColorPicker preview exposes independent density and appearance controls', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/color-picker/');
  const studio = page.locator('[data-vf-docs-component-playground]').filter({ has: page.locator('[data-vf-color-picker-root]') });
  await expect(studio).toHaveCount(1);
  const scope = studio.locator('.vf-docs-studio-viewport');
  const density = studio.getByRole('combobox', { name: 'Preview density', exact: true });
  const appearance = studio.getByRole('combobox', { name: 'Preview appearance', exact: true });
  const direction = studio.getByRole('combobox', { name: 'Preview direction', exact: true });
  const native = scope.locator('input[data-vf-color-picker-input]');
  const hex = scope.getByRole('textbox', { name: 'Color value', exact: true });
  const source = studio.getByRole('region', { name: 'Generated React usage' });
  await expect(density).toBeEnabled();
  const originalSource = await source.locator('pre').innerText();
  await density.selectOption('comfortable');
  await appearance.selectOption('light');
  await expect(scope).toHaveAttribute('data-vf-density', 'comfortable');
  await expect(scope).toHaveAttribute('data-vf-theme', 'light');
  await expect(native).toHaveCSS('min-height', '40px');
  await scope.screenshot({ path: testInfo.outputPath('color-picker-comfortable-light.png'), animations: 'disabled' });
  await density.selectOption('compact');
  await appearance.selectOption('dark');
  await direction.selectOption('rtl');
  await expect(scope).toHaveAttribute('data-vf-density', 'compact');
  await expect(scope).toHaveAttribute('data-vf-theme', 'dark');
  await expect(scope).toHaveCSS('direction', 'rtl');
  await expect(native).toHaveCSS('min-height', '32px');
  await expect(hex).toHaveCSS('min-height', '32px');
  expect(await source.locator('pre').innerText()).toBe(originalSource);
  await page.setViewportSize({ width: 320, height: 900 });
  await hex.fill('#abcdef');
  await expect(native).toHaveValue('#abcdef');
  await expect(source).toContainText('#abcdef');
  expect(await scope.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  expect(await page.locator('html').evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  await scope.screenshot({ path: testInfo.outputPath('color-picker-compact-dark-rtl.png'), animations: 'disabled' });
  await density.selectOption('inherit');
  await expect(scope).not.toHaveAttribute('data-vf-density', 'compact');
  await expect(native).toHaveValue('#abcdef');
});
