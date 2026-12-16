import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { compileFrameworkDocumentation, projectRenderedDocumentationCatalog } from '../../../../tooling/docs/framework-documentation.mjs';

test('React navigation and search share the compiler-derived rendered catalog', async ({ page }) => {
  const manifest = JSON.parse(readFileSync('dist/docs/next/react/site-manifest.json', 'utf8'));
  const model = compileFrameworkDocumentation('react');
  const catalog = projectRenderedDocumentationCatalog(model, manifest.routes.filter(entry => entry.view !== 'unavailable').map(entry => entry.route));
  const guides = catalog.groups.flatMap(group => group.items);
  const secondary = new Set(model.componentFamilies.flatMap(family => family.members.filter(member => member.unit !== family.canonical).map(member => member.route)));
  await page.goto('/next/react/');
  const nav = page.getByRole('navigation', { name: 'Documentation', exact: true });
  for (const topic of guides) {
    const link = nav.locator('a[href="' + topic.route + '"]');
    await expect(link, topic.route).toHaveCount(secondary.has(topic.route) ? 0 : 1);
  }
  for (const topic of catalog.api) {
    await expect(nav.locator('a[href="' + topic.route + '"]'), topic.route).toHaveCount(1);
  }
  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('pagination');
  await expect(page.locator('[data-vf-docs-react-results]').getByRole('link', { name: 'Pagination', exact: true })).toBeVisible();
  await expect(page.locator('[data-vf-docs-react-results]').getByRole('link', { name: 'Pagination API', exact: true })).toBeVisible();
});

test('React URL context and framework-scoped search/theme work without inventing unsupported routes', async ({ page }) => {
  await page.goto('/next/react/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('api');
  const results = page.locator('[data-vf-docs-react-results]');
  await expect(results.getByRole('link', { name: 'Button API', exact: true })).toBeVisible();
  await expect(results.getByRole('link', { name: 'React overview' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.getByRole('searchbox', { name: 'Search React documentation' })).toBeFocused();
  await expect(results).toBeHidden();

  await page.getByLabel('Theme', { exact: true }).selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-vf-theme', 'dark');
  await page.getByRole('navigation', { name: 'Documentation' })
    .getByRole('link', { name: 'Button API', exact: true }).click();
  await expect(page).toHaveURL(/\/next\/react\/api\/components\/button\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Button API' })).toBeVisible();
  await expect(page.locator('[data-vf-docs-react-api="button"] header h1 + [data-vf-docs-standards-disclosure] > summary')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-vf-theme', 'dark');
  await page.getByRole('navigation', { name: 'Documentation framework' })
    .getByRole('link', { name: 'Native Web' }).click();
  await expect(page).toHaveURL(/\/next\/native-web\/api\/components\/button\/$/);
});

test('framework selector preserves Native/React guide and API context with browser history', async ({ page }) => {
  await page.goto('/next/native-web/components/button/');
  await expect(page.getByRole('combobox', { name: 'Version' })).toHaveValue('next');
  await page.getByRole('combobox', { name: 'Framework' }).selectOption({ label: 'React (pilot)' });
  await expect(page).toHaveURL(/\/next\/react\/components\/button\/$/);
  await expect(page.getByRole('heading', { name: 'Button', level: 1 })).toBeVisible();
  const headerTools = page.locator('.vf-docs-workspace-header-tools > summary');
  await headerTools.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('combobox', { name: 'Version' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Version' })).toHaveValue('next');
  await page.getByRole('combobox', { name: 'Framework' }).selectOption({ label: 'Native Web' });
  await expect(page).toHaveURL(/\/next\/native-web\/components\/button\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/next\/react\/components\/button\/$/);

  await page.goto('/next/react/api/components/button/');
  await page.getByRole('combobox', { name: 'Framework' }).selectOption({ label: 'Native Web' });
  await expect(page).toHaveURL(/\/next\/native-web\/api\/components\/button\/$/);
});

test('React mobile navigation closes on Escape and returns focus to Menu', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/next/react/components/button/');
  const menu = page.getByRole('button', { name: 'Menu' });
  await menu.click();
  await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Button API', exact: true }).focus();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
});

test('framework navigation, React SSR content and native links remain available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto('/next/native-web/components/button/');
    await page.getByRole('link', { name: 'Open this topic in React documentation' }).click();
    await expect(page).toHaveURL(/\/next\/react\/components\/button\/$/);
    await expect(page.getByRole('heading', { name: 'Button', level: 1 })).toBeVisible();
    const nav = page.getByRole('navigation', { name: 'Documentation' });
    const api = nav.getByRole('link', { name: 'Button API', exact: true });
    await expect(api).toBeVisible();
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
    await page.locator('.vf-docs-workspace-header-tools > summary').click();
    await expect(page.getByRole('combobox', { name: 'Framework' })).toBeVisible();
    await expect(page.locator('html')).not.toHaveAttribute('data-vf-react-hydrated', 'true');
    await api.click();
    await expect(page).toHaveURL(/\/next\/react\/api\/components\/button\/$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/next\/react\/components\/button\/$/);
    await page.getByRole('navigation', { name: 'Documentation framework' })
      .getByRole('link', { name: 'Native Web' }).click();
    await expect(page).toHaveURL(/\/next\/native-web\/components\/button\/$/);
  } finally {
    await context.close();
  }
});


test('React overview teaches the current package setup and exposes every rendered catalog route without JavaScript',async({browser},testInfo)=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:375,height:812}});
  try {
    const page=await context.newPage();
    await page.goto('/next/react/');
    const overview=page.locator('[data-vf-docs-react-overview]');
    await expect(overview.getByRole('heading',{name:'VyrnForge React',level:1})).toBeVisible();
    await expect(overview.getByRole('heading',{name:'Getting started',exact:true})).toBeVisible();
    const pkg=JSON.parse(readFileSync('packages/react/package.json','utf8'));
    await expect(overview).toContainText(pkg.version);
    await expect(overview).toContainText(pkg.peerDependencies.react);
    if(pkg.private)await expect(overview).toContainText('not a public registry installation');
    await expect(overview.getByRole('button',{name:'Save changes',exact:true})).toBeVisible();
    const manifest=JSON.parse(readFileSync('dist/docs/next/react/site-manifest.json','utf8'));
    const catalog=projectRenderedDocumentationCatalog(compileFrameworkDocumentation('react'),manifest.routes.filter(entry=>entry.view!=='unavailable').map(entry=>entry.route));
    for(const topic of catalog.groups.flatMap(group=>group.items)){
      await expect(overview.locator('[data-vf-docs-overview-catalog]').locator('a[href="'+topic.route+'"]'),topic.route).toHaveCount(1);
    }
    for(const topic of catalog.api){
      await expect(overview.locator('[data-vf-docs-overview-catalog], [data-vf-docs-overview-api-only]').locator('a[href="'+topic.route+'"]'),topic.route).toHaveCount(1);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
    await page.screenshot({path:testInfo.outputPath('react-overview-mobile.png'),fullPage:true});
  }finally{await context.close();}
});


test('React catalog indexes are real routes with compiler-backed discovery and persistent navigation',async({page})=>{
  const manifest=JSON.parse(readFileSync('dist/docs/next/react/site-manifest.json','utf8'));
  const catalog=projectRenderedDocumentationCatalog(compileFrameworkDocumentation('react'),manifest.routes.filter(entry=>entry.view!=='unavailable').map(entry=>entry.route));
  await page.goto('/next/react/');
  const origin=await page.evaluate(()=>performance.timeOrigin);
  const nav=page.getByRole('navigation',{name:'Documentation',exact:true});
  const indexes=[
    ['Browse components','Components','components/','component:',false],
    ['Browse patterns','Patterns','patterns/','pattern:',false],
    ['Component API reference','Component API reference','api/components/','component:',true],
    ['Pattern API reference','Pattern API reference','api/patterns/','pattern:',true],
  ];
  for(const [name,title,route,kind,api] of indexes){
    await nav.getByRole('link',{name,exact:true}).click();
    await expect(page).toHaveURL('/next/react/'+route);
    const article=page.locator('[data-vf-docs-react-catalog]');
    await expect(article.getByRole('heading',{name:title,level:1})).toBeVisible();
    const topics=(api?catalog.api:catalog.groups.flatMap(group=>group.items)).filter(topic=>topic.unit.startsWith(kind));
    for(const topic of topics){
      expect(await article.locator('a').evaluateAll((nodes,url)=>nodes.filter(node=>node.href===new URL(url,location.origin+'/next/react/').href).length,topic.route),topic.route).toBe(1);
    }
    await expect(nav.getByRole('link',{name,exact:true})).toHaveAttribute('aria-current','page');
    expect(await page.evaluate(()=>performance.timeOrigin)).toBe(origin);
  }
  await page.goBack();
  await expect(page.getByRole('heading',{name:'Component API reference',level:1})).toBeVisible();
});


test('Button consolidates authored guidance and checked-in example links into its Studio',async({page})=>{
  await page.goto('/next/react/components/button/');
  const studio=page.locator('[data-vf-docs-family-studio]');
  await expect(page.locator('[data-vf-docs-learning-guide]')).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Read Button usage guide',exact:true})).toHaveCount(0);
  await studio.getByRole('tab',{name:'API',exact:true}).click();
  await studio.getByText('Setup and usage reference',{exact:true}).click();
  await expect(studio).toContainText('Loading does not automatically prevent repeat activation.');
  await studio.getByText('Runnable examples',{exact:true}).click();
  const examples=studio.getByRole('list',{name:'Runnable examples'});
  await expect(examples.getByRole('link')).toHaveCount(8);
  await expect(examples.getByRole('link',{name:'Basic buttons',exact:true})).toHaveAttribute('href','../../examples/button-basic/');
  for(const link of await examples.getByRole('link').all()){
    const href=await link.evaluate(el=>el.href);
    expect((await page.request.get(href)).ok(),href).toBe(true);
  }
  await studio.getByRole('tab',{name:'Standards',exact:true}).click();
  await studio.getByText('Authored behavior and accessibility guidance',{exact:true}).click();
  await expect(studio).toContainText('Provide a clear accessible name');
  await studio.getByRole('tab',{name:'Playground',exact:true}).click();
  await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('@vyrnforge/react/button');
});

test('Retired Button, Text, Slider, Dialog and Button-family group learning URLs resolve to the integrated workspace without JavaScript',async({browser},testInfo)=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:375,height:812}});
  try{
    const page=await context.newPage();
    await page.goto('/next/react/components/button/learn/');
    await expect(page).toHaveURL(/\/next\/react\/components\/button\/#studio-api$/);
    await expect(page.locator('[data-vf-docs-learning-guide]')).toHaveCount(0);
    const api=page.locator('#studio-api');
    await api.locator(':scope > summary').click();
    await api.getByText('Setup and usage reference',{exact:true}).click();
    await expect(api).toContainText('Loading does not automatically prevent repeat activation.');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
    await page.screenshot({path:testInfo.outputPath('react-button-integrated-mobile.png'),fullPage:true});
    await api.getByRole('link',{name:'Button public React API',exact:true}).click();
    await expect(page).toHaveURL(/\/next\/react\/api\/components\/button\/$/);
    await page.goto('/next/react/components/text/learn/');
    await expect(page).toHaveURL(url => url.pathname.endsWith('/next/react/components/text/') && url.hash === '#studio-api');
    await expect(page.locator('[data-vf-docs-learning-guide]')).toHaveCount(0);
    const textApi=page.locator('#studio-api');
    await textApi.locator(':scope > summary').click();
    await textApi.getByText('Setup and usage reference',{exact:true}).click();
    await expect(textApi).toContainText('@vyrnforge/react/text');
    await textApi.getByText('Runnable examples',{exact:true}).click();
    const textExamples=textApi.getByRole('list',{name:'Runnable examples'});
    await expect(textExamples.getByRole('link')).toHaveCount(3);
    for(const link of await textExamples.getByRole('link').all()){
      const href=await link.evaluate(el=>el.href);
      expect((await page.request.get(href)).ok(),href).toBe(true);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
    await page.screenshot({path:testInfo.outputPath('react-text-integrated-mobile.png'),fullPage:true});
    await page.goto('/next/react/components/toggle-button/learn/');
    await expect(page).toHaveURL(url => url.pathname.endsWith('/next/react/components/toggle-button/') && url.hash === '#studio-api');
    await expect(page.locator('[data-vf-docs-learning-guide]')).toHaveCount(0);
    const toggleApi=page.locator('#studio-api');
    await toggleApi.locator(':scope > summary').click();
    await toggleApi.getByText('Setup and usage reference',{exact:true}).click();
    await expect(toggleApi).toContainText('@vyrnforge/react/toggle-button');
    await toggleApi.getByText('Runnable examples',{exact:true}).click();
    const toggleExamples=toggleApi.getByRole('list',{name:'Runnable examples'});
    await expect(toggleExamples.getByRole('link')).toHaveCount(7);
    for(const link of await toggleExamples.getByRole('link').all()){
      const href=await link.evaluate(el=>el.href);
      expect((await page.request.get(href)).ok(),href).toBe(true);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
    for (const [route, count, guidance] of [
      ['components/toggle-group/',4,'@vyrnforge/react/toggle-group'],
      ['patterns/button-group/',6,'Composition contract'],
      ['components/split-button/',1,'@vyrnforge/react/split-button'],
      ['components/slider/',6,'@vyrnforge/react/slider'],
      ['components/dialog/',1,'@vyrnforge/react/dialog'],
      ['components/combobox/',2,'@vyrnforge/react/combobox'],
    ]) {
      await page.goto('/next/react/'+route+'learn/');
      await expect(page).toHaveURL(url=>url.pathname.endsWith('/next/react/'+route) && url.hash==='#studio-api');
      await expect(page.locator('[data-vf-docs-learning-guide]')).toHaveCount(0);
      const groupApi=page.locator('#studio-api');
      await groupApi.locator(':scope > summary').click();
      if(route.startsWith('components/')) await groupApi.getByText('Setup and usage reference',{exact:true}).click();
      await expect(groupApi).toContainText(guidance);
      await groupApi.getByText('Runnable examples',{exact:true}).click();
      const examples=groupApi.getByRole('list',{name:'Runnable examples'});
      await expect(examples.getByRole('link')).toHaveCount(count);
      for(const link of await examples.getByRole('link').all()){
        const href=await link.evaluate(el=>el.href);
        expect((await page.request.get(href)).ok(),href).toBe(true);
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
      await examples.screenshot({path:testInfo.outputPath('integrated-reference-'+route.split('/')[1]+'.png'),animations:'disabled'});
    }
  }finally{await context.close();}
});

test('AppShell integrated API preserves published examples, source and unpublished scenarios without JavaScript',async({browser},testInfo)=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  try {
    const page=await context.newPage();
    await page.goto('/next/react/components/app-shell/learn/');
    await expect(page).toHaveURL(url=>url.pathname.endsWith('/next/react/components/app-shell/') && url.hash==='#studio-api');
    await expect(page.locator('[data-vf-docs-learning-guide]')).toHaveCount(0);
    const api=page.locator('#studio-api');
    await api.locator(':scope > summary').click();
    await api.getByText('Setup and usage reference',{exact:true}).click();
    await expect(api).toContainText('@vyrnforge/react/app-shell');
    await api.getByText('Runnable examples',{exact:true}).click();
    const examples=api.getByRole('list',{name:'Runnable examples'});
    await expect(examples.getByRole('link')).toHaveCount(2);
    const adaptive=examples.locator('[data-vf-docs-reference-example="app-shell/adaptive-workspace"]');
    await expect(adaptive).toContainText('View companion CSS');
    await adaptive.getByText('View companion CSS',{exact:true}).click();
    await expect(adaptive.locator('pre').last()).toBeVisible();
    const unpublished=api.locator('[data-vf-docs-unpublished-examples]');
    await unpublished.locator('summary').click();
    await expect(unpublished.locator('li')).toHaveCount(4);
    await expect(unpublished.locator('a')).toHaveCount(0);
    for(const link of await examples.getByRole('link').all()){
      const href=await link.evaluate(el=>el.href);
      expect((await page.request.get(href)).ok(),href).toBe(true);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
    await adaptive.getByText('View companion CSS',{exact:true}).click();
    await examples.screenshot({path:testInfo.outputPath('app-shell-integrated-examples.png'),animations:'disabled'});
    await unpublished.screenshot({path:testInfo.outputPath('app-shell-unpublished-scenarios.png'),animations:'disabled'});
  } finally { await context.close(); }
});

test('React discovery pages preserve responsive reading and keyboard links in light, dark and forced colors',async({page},testInfo)=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/next/react/');
  const overview=page.locator('[data-vf-docs-react-overview]');
  await expect(overview.getByRole('heading',{name:'VyrnForge React',level:1})).toBeVisible();
  await expect(overview.locator('.vf-docs-discovery-paths .vf-docs-discovery-card')).toHaveCount(3);
  const primary=overview.getByRole('link',{name:'Getting started',exact:true});
  await primary.focus();
  await expect(primary).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#react-getting-started$/);
  await page.goto('/next/react/');
  await page.getByLabel('Theme',{exact:true}).selectOption('light');
  await page.screenshot({path:testInfo.outputPath('react-overview-desktop-light.png'),animations:'disabled'});
  await page.getByLabel('Theme',{exact:true}).selectOption('dark');
  await page.screenshot({path:testInfo.outputPath('react-overview-desktop-dark.png'),animations:'disabled'});
  await page.goto('/next/react/components/');
  const catalog=page.locator('[data-vf-docs-react-catalog]');
  await expect(catalog.getByRole('navigation',{name:'Catalog categories'})).toBeVisible();
  const category=catalog.getByRole('navigation',{name:'Catalog categories'}).getByRole('link').first();
  const href=await category.getAttribute('href');
  await category.click();
  await expect(page.locator(href)).toBeInViewport();
  await page.goto('/next/react/components/');
  await page.screenshot({path:testInfo.outputPath('react-catalog-desktop-dark.png'),animations:'disabled'});
  await page.setViewportSize({width:320,height:720});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.screenshot({path:testInfo.outputPath('react-catalog-mobile-dark.png'),animations:'disabled'});
  await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});
  await expect(catalog.getByRole('heading',{name:'Components',level:1})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});


test('React discovery showcases real local component interactions and remains responsive',async({page},testInfo)=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/next/react/');
  const showcase=page.locator('[data-vf-docs-showcase]');
  for(const id of ['switch','avatar','chip','status-indicator']) {
    const style=page.locator('head link[rel=stylesheet][href$="/'+id+'.css"]');
    await expect(style).toHaveCount(1);
    expect(await style.evaluate(link=>Boolean(link.sheet))).toBe(true);
  }
  await expect(showcase.locator('[data-vf-switch-presentation]')).toBeVisible();
  await expect(showcase.getByRole('progressbar',{name:'Example checklist progress'})).toHaveAttribute('value','2');
  await showcase.getByRole('button',{name:'Mark reviewed',exact:true}).click();
  await expect(showcase.getByRole('progressbar',{name:'Example checklist progress'})).toHaveAttribute('value','3');
  await expect(showcase.getByRole('status')).toContainText('Checklist complete');
  await showcase.getByRole('switch',{name:'Review notifications'}).uncheck();
  await expect(showcase.getByRole('status')).toContainText('Notifications off');
  await showcase.getByRole('button',{name:'Reset',exact:true}).click();
  await expect(showcase.getByRole('status')).toContainText('Notifications on');
  await page.screenshot({path:testInfo.outputPath('react-showcase-desktop-light.png'),animations:'disabled'});
  await page.getByLabel('Theme',{exact:true}).selectOption('dark');
  await page.screenshot({path:testInfo.outputPath('react-showcase-desktop-dark.png'),animations:'disabled'});
  await page.goto('/next/react/components/');
  const cards=page.locator('[data-vf-docs-live-specimens]');
  await expect(cards).toBeVisible();
  await expect(cards.getByRole('article').first()).toBeVisible();
  await cards.getByRole('button',{name:'Select',exact:true}).click();
  await expect(cards.getByRole('button',{name:'Selected',exact:true})).toBeVisible();
  await page.screenshot({path:testInfo.outputPath('react-showcase-catalog-desktop.png'),animations:'disabled'});
  await page.setViewportSize({width:320,height:720});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.screenshot({path:testInfo.outputPath('react-showcase-catalog-mobile.png'),animations:'disabled'});
  await page.goto('/next/react/');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.screenshot({path:testInfo.outputPath('react-showcase-mobile.png'),animations:'disabled'});
});


test('React mobile documentation uses a compact keyboard-operable settings disclosure',async({page},testInfo)=>{
  await page.setViewportSize({width:375,height:812});
  await page.goto('/next/react/');
  const header=page.locator('[data-vf-docs-react-header]');
  const settings=header.locator('details.vf-docs-workspace-header-tools');
  await expect(settings).toBeVisible();
  await expect(settings).not.toHaveAttribute('open','');
  await expect(header.getByRole('combobox',{name:'Theme'})).toBeHidden();
  const height=await header.evaluate(el=>el.getBoundingClientRect().height);
  expect(height).toBeLessThan(180);
  await settings.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(header.getByRole('searchbox',{name:'Search React documentation'})).toBeVisible();
  await expect(header.getByRole('combobox',{name:'Framework'})).toBeVisible();
  await header.getByRole('combobox',{name:'Theme'}).selectOption('dark');
  await settings.locator('summary').click();
  await expect(settings).not.toHaveAttribute('open','');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.screenshot({path:testInfo.outputPath('react-mobile-compact-chrome.png'),animations:'disabled'});
});
