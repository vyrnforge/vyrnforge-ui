import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../tooling/testing/accessibility.mjs';

test('component Insights follows the active owner, preserves existing tabs and supports responsive reading', async ({page},testInfo)=>{
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/button/#studio-insights');
  const studio=page.locator('[data-vf-docs-family-studio]');
  const tab=studio.getByRole('tab',{name:'Insights',exact:true});
  await expect(tab).toHaveAttribute('aria-selected','true');
  const panel=studio.getByRole('tabpanel',{name:'Insights'});
  await expect(panel.locator('[data-vf-docs-component-insights="component:button"]')).toBeVisible();
  const knowledge=studio.locator('[data-vf-docs-studio-knowledge]');
  await expect(knowledge).toHaveAttribute('data-vf-docs-knowledge-view','insights');
  await expect(knowledge.locator(':scope > [data-vf-docs-preview-panel]')).toBeHidden();
  await expect(knowledge.locator(':scope > .vf-docs-workspace-inspector')).toBeHidden();
  const geometry=await panel.evaluate(el=>({panel:el.getBoundingClientRect().width,workspace:el.parentElement.getBoundingClientRect().width}));
  expect(geometry.panel).toBeGreaterThan(geometry.workspace*.98);
  // The analytics chrome must use the consumer's semantic accent, not the
  // documentation shell's independent lavender palette.
  const accentRoles=await knowledge.evaluate(el=>{
    const style=getComputedStyle(el);return {chrome:style.getPropertyValue('--vf-docs-selection').trim(),accent:style.getPropertyValue('--vf-color-accent-background').trim()};
  });
  expect(accentRoles.accent).not.toBe('');
  expect(accentRoles.chrome).toBe(accentRoles.accent);
  await expect(panel.getByRole('link',{name:'Overview',exact:true})).toHaveAttribute('aria-current','location');
  await expect(panel.getByRole('heading',{name:'Framework availability',exact:true})).toBeVisible();
  await expect(panel.getByRole('heading',{name:'Consumer bundle scenarios',exact:true})).toBeVisible();
  await expect(panel.getByRole('heading',{name:'Implementation history',exact:true})).toBeVisible();
  await expect(panel.getByText('Declared surfaces',{exact:true})).toBeVisible();
  const headline = panel.locator('[data-vf-docs-size-headline]');
  await expect(headline.getByText('JavaScript · gzip',{exact:true})).toBeVisible();
  await expect(headline.getByText('CSS · gzip',{exact:true})).toBeVisible();
  const values = await headline.locator('.vf-docs-insight-value').allTextContents();
  expect(values).toHaveLength(3);
  expect(Number(values[0].replace(/[^0-9]/g,''))).toBeGreaterThan(0);
  expect(Number(values[2].replace(/[^0-9]/g,''))).toBeGreaterThan(0);
  const exact=await headline.locator('.vf-docs-insight-metric dd > span:last-child').allTextContents();
  console.info('PUBLIC_INSIGHTS_BUTTON_DEFAULT '+JSON.stringify({values,exact}));
  await expect(panel.getByText(/Documentation-build preview/).first()).toBeVisible();
  const format=panel.getByRole('combobox',{name:'Output format',exact:true});
  await expect(format).toHaveValue('gzip');
  await format.selectOption('brotli');
  await expect(headline.getByText('JavaScript · brotli',{exact:true})).toBeVisible();
  const scenario=panel.getByRole('combobox',{name:'Import scenario',exact:true});
  const root=await scenario.locator('option').filter({hasText:'Package root'}).filter({hasText:'Representative export'}).filter({hasText:'Selected peers external'}).filter({hasNotText:'Non-minified'}).first().getAttribute('value');
  expect(root).not.toBeNull();
  await scenario.selectOption(root);
  const comparison=panel.getByRole('region',{name:'Compatible import comparison'});
  await expect(comparison).toBeVisible();
  await expect(comparison.locator('.vf-docs-insight-finding')).toContainText('less CSS via subpath');
  const observed=await comparison.locator('meter').evaluateAll(elements=>elements.map(element=>({label:element.getAttribute('aria-label'),value:element.value,max:element.max})));
  expect(observed).toHaveLength(4);
  expect(observed[0].max).toBe(observed[1].max);
  expect(observed[2].max).toBe(observed[3].max);
  console.info('PUBLIC_INSIGHTS_BUTTON_BROTLI_COMPARISON '+JSON.stringify(observed));
  await format.selectOption('gzip');
  await expect(panel.getByText('Exact measured fixture',{exact:true})).toBeVisible();
  await expect(panel.getByRole('region',{name:'Dependency intelligence'})).toContainText('Raw emitted output');
  await expect(panel.getByRole('region',{name:'Source architecture'})).toContainText('Exclusive authored ownership');
  await expect(panel.getByRole('table',{name:'Component bundle observations'})).toContainText('subpath');
  await expect(panel.getByRole('table',{name:'Component bundle observations'})).toContainText('root');
  await expect(panel.getByRole('link',{name:'Compare library-wide insights'})).toHaveAttribute('href',/insights\/$/);
  await expectNoAxeViolations(page,{include:'[data-vf-docs-component-insights="component:button"]'});
  await panel.getByRole('link',{name:'Source architecture',exact:true}).click();
  await expect(panel.getByRole('link',{name:'Source architecture',exact:true})).toHaveAttribute('aria-current','location');
  await panel.getByRole('link',{name:'Overview',exact:true}).click();
  await panel.locator('.vf-docs-insight-adoption').screenshot({path:testInfo.outputPath('button-insights-overview-desktop-light.png'),animations:'disabled'});
  await panel.screenshot({path:testInfo.outputPath('button-insights-desktop-light.png'),animations:'disabled'});
  await studio.screenshot({path:testInfo.outputPath('button-insights-workspace-desktop-light.png'),animations:'disabled'});
  await tab.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(studio.getByRole('tab',{name:'Standards',exact:true})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(studio.getByRole('tabpanel',{name:'Standards'})).toBeVisible();
  await expect(knowledge.locator(':scope > [data-vf-docs-preview-panel]')).toBeVisible();
  await expect(knowledge.locator(':scope > .vf-docs-workspace-inspector')).toBeVisible();
  const choices=studio.getByRole('group',{name:'Button capability',exact:true});
  await choices.locator('[data-vf-docs-capability="component:toggle-button"]').click();
  await studio.getByRole('tab',{name:'Insights',exact:true}).click();
  await expect(studio.getByRole('tabpanel',{name:'Insights'}).locator('[data-vf-docs-component-insights="component:toggle-button"]')).toBeVisible();
  await expect(studio.locator('[data-vf-docs-component-insights="component:button"]')).toHaveCount(0);
  await choices.locator('[data-vf-docs-capability="pattern:button-group"]').click();
  await expect(studio.getByRole('tab',{name:'Insights',exact:true})).toHaveCount(0);
  // A same-document hash navigation intentionally preserves the active family member.
  // Reload the focused Button route to verify its independent mobile entry state.
  await page.reload();
  await page.setViewportSize({width:390,height:844});
  await expect(page.getByRole('tabpanel',{name:'Insights'}).locator('[data-vf-docs-component-insights="component:button"]')).toBeVisible();
  await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await page.locator('.vf-docs-workspace-header-tools > summary').click();
  await page.getByLabel('Theme',{exact:true}).selectOption('dark');
  await page.locator('.vf-docs-workspace-header-tools > summary').click();
  await expect(page.locator('html')).toHaveAttribute('data-vf-theme','dark');
  await expectNoAxeViolations(page,{include:'[data-vf-docs-component-insights="component:button"]'});
  await page.locator('[data-vf-docs-component-insights="component:button"]').screenshot({path:testInfo.outputPath('button-insights-mobile-dark.png'),animations:'disabled'});
});

test('Native Web component guide contains the same owner-scoped Insights without scripting',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  try {
    const page=await context.newPage();
    await page.goto('/next/native-web/components/button/');
    const section=page.locator('[data-vf-docs-component-insights="component:button"]');
    await expect(section).toBeVisible();
    await expect(section.getByRole('heading',{name:/button insights/i})).toBeVisible();
    await expect(section.getByText('Declared surfaces',{exact:true})).toBeVisible();
    const values=await section.locator('[data-vf-docs-size-headline] .vf-docs-insight-value').allTextContents();
    expect(values).toHaveLength(3);
    expect(Number(values[1].replace(/[^0-9]/g,''))).toBeGreaterThan(0);
    expect(Number(values[2].replace(/[^0-9]/g,''))).toBeGreaterThan(0);
    await expect(section.getByText(/Documentation-build preview/).first()).toBeVisible();
    await expect(page.getByRole('link',{name:'Insights',exact:true})).toHaveAttribute('href',/#component-insights/);
    await expect(section.getByRole('link',{name:'Compare library-wide insights'})).toHaveAttribute('href',/insights\/$/);
    await page.goto('/next/native-web/patterns/button-group/');
    await expect(page.locator('[data-vf-docs-component-insights]')).toHaveCount(0);
  } finally { await context.close(); }
});

test('Native Web enhances selection with the same public scenario model',async({page})=>{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error') errors.push(message.text());});
  await page.goto('/next/native-web/components/button/');
  const section=page.locator('[data-vf-docs-component-insights="component:button"]');
  const script=section.locator('script[type="module"][src]');
  const scriptUrl=new URL(await script.getAttribute('src'),page.url()).href;
  const response=await page.request.get(scriptUrl);
  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toMatch(/javascript/);
  await expect(section.locator('[data-vf-insight-controls]')).toBeVisible();
  expect(errors).toEqual([]);
  await expect(section.getByRole('combobox',{name:'Output format',exact:true})).toBeVisible();
  await section.getByRole('combobox',{name:'Integration',exact:true}).selectOption('react');
  await section.getByRole('combobox',{name:'Output format',exact:true}).selectOption('brotli');
  await expect(section.locator('[data-vf-docs-size-headline]')).toContainText('JavaScript · brotli');
  await expect(section.locator('[data-vf-insight-result]')).toContainText('Exact measured fixture');
  await expect(section.locator('[data-vf-insight-dependencies]')).toContainText('Raw emitted output');
});

test('cross-integration comparison exposes actual measurements and missing peer closure honestly',async({page})=>{
  await page.goto('/next/react/components/button/#studio-insights');
  const panel=page.getByRole('tabpanel',{name:'Insights'}).locator('[data-vf-docs-component-insights="component:button"]');
  const integration=panel.getByRole('combobox',{name:'Integration',exact:true});
  const headline=panel.locator('[data-vf-docs-size-headline]');
  for(const surface of ['angular','vue']){
    await integration.selectOption(surface);
    const exact=await headline.locator('.vf-docs-insight-metric dd > span:last-child').first().textContent();
    expect(Number(exact.replace(/[^0-9]/g,''))).toBeGreaterThan(0);
    const scenario=panel.getByRole('combobox',{name:'Import scenario',exact:true});
    const absent=await scenario.locator('option').filter({hasText:'Peers included'}).first().getAttribute('value');
    expect(absent).not.toBeNull();
    await scenario.selectOption(absent);
    await expect(headline.locator('.vf-docs-insight-value').first()).toHaveText('Unavailable');
    await expect(panel.locator('[data-vf-insight-status="missing"]')).toHaveText('Not measured');
  }
  await expect(panel.getByRole('table',{name:'Framework observations'})).toContainText('Angular');
  await expect(panel.getByRole('table',{name:'Framework observations'})).toContainText('Vue');
});
