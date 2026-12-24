import { test, expect } from '@playwright/test';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

test('React Button guide SSR hydrates and uses public Button, AppShell, SideNav and live product example', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto('/next/react/components/button/');
  await expect(page.getByRole('heading', { name: 'Button family', level: 1 })).toBeVisible();
  await expect(page.locator('[data-vf-docs-react-component="button"]')).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'Button guide' })).toHaveCount(0);
  const standards = page.locator('[data-vf-docs-react-component="button"] [data-vf-docs-accessibility]');
  const disclosure = page.getByRole('tablist', { name: 'Playground sections' }).getByRole('tab', { name: 'Standards', exact: true });
  await disclosure.click();
  await expect(standards.getByRole('heading', { name: 'Accessibility standards' })).toBeVisible();
  await expect(standards).toContainText('Recorded mapping:');
  await expect(standards).toContainText('These mappings are not a conformance claim.');
  await expect(standards).toContainText('Always test accessibility in your own application.');
  await expect(standards.getByRole('link', { name: /WCAG 2\.2/ })).toHaveAttribute('href', 'https://www.w3.org/TR/WCAG22/');
  await expect(standards.getByRole('table', { name: 'WCAG requirements' })).toBeVisible();
  await expect(standards.getByText('Let users perform actions with a keyboard.', { exact: true })).toBeVisible();
  await expect(page.locator('[data-vf-app-shell]')).toHaveCount(1);
  await expect(page.locator('[data-vf-side-nav]')).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'Documentation' })
    .getByRole('link', { name: 'Button', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  await expect(page.locator('[data-vf-docs-react-feedback]')).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Framework', exact: true })
    .locator('option').filter({ hasText: 'Native Web' })).toHaveAttribute('value', '../../../native-web/components/button/');
  await page.getByRole('tablist', { name: 'Playground sections' }).getByRole('tab', { name: 'Playground', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/button');
  await expect(page.locator('a[href*="examples/button-basic"],a[href*="examples/button/"]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Save changes', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Integrated Button workspace keeps the preview and reset visible while editing properties', async ({ page, browser }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/button/');
  const guide = page.locator('[data-vf-docs-react-component="button"]');
  const tabs = guide.getByRole('tablist', { name: 'Playground sections' });
  await expect(tabs.getByRole('tab')).toHaveText(['Playground', 'Events', 'API', 'CSS', 'Standards', 'Insights']);
  await expect(tabs.getByRole('tab', { name: 'Playground' })).toHaveAttribute('aria-selected', 'true');
  await expect(guide.locator('[data-vf-docs-studio-example]')).toHaveCount(0);
  await expect(guide.locator('[data-vf-docs-standards-disclosure]')).toHaveCount(0);
  await expect(guide.locator('.vf-docs-studio-property-count')).toHaveCount(0);
  const studio = guide.locator('[data-vf-docs-component-playground="Button"]');
  await studio.getByRole('textbox', { name: 'Label', exact: true }).fill('Publish');
  const code = studio.getByRole('region', { name: 'Generated React usage' });
  await expect(code).toContainText('Publish');
  const preview = studio.getByRole('region', { name: 'Button preview' });
  const specimen = preview.getByRole('button', { name: 'Publish' });
  await specimen.click();
  const title = guide.getByRole('heading', { level: 1 });
  const titlePosition = () => title.evaluate(node => {
    const r = node.getBoundingClientRect();
    return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height };
  });
  const titleBefore = await titlePosition();
  const specimenHandle = await specimen.elementHandle();
  await tabs.getByRole('tab', { name: 'Playground' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'Events' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(tabs.getByRole('tab', { name: 'Events' })).toHaveAttribute('aria-selected', 'true');
  await expect(studio.getByRole('table', { name: 'Preview events' })).toContainText('onClick');
  await expect(specimen).toBeVisible();
  await expect(preview.getByRole('status')).toHaveText('Activations: 1');
  await expect(studio.getByRole('textbox', { name: 'Label', exact: true })).toHaveValue('Publish');
  await studio.screenshot({ path: testInfo.outputPath('button-integrated-events.png') });
  const inspector = studio.locator('.vf-docs-workspace-inspector');
  const resize = studio.getByRole('separator', { name: 'Resize preview' });
  const panel = studio.locator('[data-vf-docs-preview-panel]');
  const initialHeight = (await panel.boundingBox()).height;
  const initialSize = await resize.getAttribute('aria-valuenow');
  await resize.press('ArrowDown');
  expect(Number(await resize.getAttribute('aria-valuenow'))).toBeGreaterThan(Number(initialSize));
  await expect.poll(async () => (await panel.boundingBox()).height).toBeGreaterThan(initialHeight);
  await resize.press('ArrowUp');
  await studio.getByRole('button', { name: 'Expand output' }).click();
  await expect(preview).toBeHidden();
  await studio.getByRole('button', { name: 'Restore preview' }).click();
  await expect(specimen).toBeVisible();
  const previewTop = (await specimen.boundingBox()).y;
  await inspector.evaluate(node => { node.scrollTop = node.scrollHeight; });
  expect(await inspector.evaluate(node => node.scrollTop)).toBeGreaterThan(0);
  await expect(studio.getByRole('button', { name: 'Reset playground' })).toBeInViewport();
  await expect(specimen).toBeInViewport();
  expect((await specimen.boundingBox()).y).toBe(previewTop);
  expect(await titlePosition()).toEqual(titleBefore);
  await tabs.getByRole('tab', { name: 'API' }).click();
  await expect(studio.getByRole('link', { name: 'Button public React API' })).toHaveAttribute('href', /api\/components\/button\//);
  await expect(studio.getByRole('tabpanel', { name: 'API' })).toContainText('ButtonProps');
  await tabs.getByRole('tab', { name: 'CSS' }).click();
  const css = studio.getByRole('tabpanel', { name: 'CSS' });
  await expect(css).toContainText('@vyrnforge/web/styles/button.css');
  await expect(css.locator('[data-vf-docs-measurement-metric="Border box"]')).toHaveText(/\d+(\.\d+)? \u00d7 \d+(\.\d+)? CSS px/);
  await css.getByRole('tab', { name: 'Surface', exact: true }).click();
  await expect(css.locator('[data-vf-docs-measurement-property="background-color"]')).not.toHaveText('\u2014');
  await studio.screenshot({ path: testInfo.outputPath('button-integrated-css.png') });
  await tabs.getByRole('tab', { name: 'Standards' }).click();
  await expect(studio.getByRole('tabpanel', { name: 'Standards' })).toContainText('Always test accessibility in your own application.');
  await expect(studio.getByRole('table', { name: 'WCAG requirements' })).toBeVisible();
  await expect(studio.getByText('Let users perform actions with a keyboard.', { exact: true })).toBeVisible();
  expect(await titlePosition()).toEqual(titleBefore);
  expect(await specimenHandle.evaluate(node => node.isConnected)).toBe(true);
  await expect(preview.getByRole('status')).toHaveText('Activations: 1');
  await studio.screenshot({ path: testInfo.outputPath('button-integrated-standards.png') });
  const labelField = studio.getByRole('textbox', { name: 'Label', exact: true });
  const labelHandle = await labelField.elementHandle();
  await tabs.getByRole('tab', { name: 'Insights' }).click();
  await expect(studio.getByRole('tabpanel', { name: 'Insights' })).toContainText('Declared surfaces');
  // Insights is a dedicated full-width mode. The specimen and inspector
  // must remain mounted, but must not take up space or keyboard focus.
  await expect(studio.locator('.vf-docs-workspace-inspector')).toBeHidden();
  await expect(preview).toBeHidden();
  expect(await labelHandle.evaluate(node => ({ connected: node.isConnected, value: node.value }))).toEqual({ connected: true, value: 'Publish' });
  expect(await specimenHandle.evaluate(node => node.isConnected)).toBe(true);
  await tabs.getByRole('tab', { name: 'Playground' }).click();
  await expect(code).toContainText('Publish');
  await expect(specimen).toBeVisible();
  await expect(labelField).toBeVisible();
  await expect(labelField).toHaveValue('Publish');
  await expect(preview.getByRole('status')).toHaveText('Activations: 1');
  expect(await labelHandle.evaluate(node => node.isConnected)).toBe(true);
  expect(await specimenHandle.evaluate(node => node.isConnected)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('button-compact-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 375, height: 900 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: testInfo.outputPath('button-playground-mobile.png'), fullPage: true });
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const offline = await context.newPage();
    await offline.goto('/next/react/components/button/');
    await offline.locator('.vf-docs-knowledge-fallback > summary').filter({ hasText: /^Standards$/ }).click();
    await expect(offline.getByRole('link', { name: /WCAG 2\.2/ })).toBeVisible();
    await offline.locator('.vf-docs-knowledge-fallback > summary').filter({ hasText: /^API$/ }).click();
    await expect(offline.getByRole('link', { name: 'Button public React API' })).toBeVisible();
    await offline.locator('.vf-docs-knowledge-fallback > summary').filter({ hasText: /^Insights$/ }).click();
    await expect(offline.locator('[data-vf-docs-component-insights="component:button"]')).toBeVisible();
    await expect(offline.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/button');
  } finally {
    await context.close();
  }
});

test('React Icon Explorer renders the actual catalog with keyboard-operable filters and source-backed inspection', async ({ page, browser }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (value) => { window.__iconExplorerCopied = value; } },
    });
  });
  await page.goto('/next/react/icons/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  await expect(page.getByRole('heading', { level: 1, name: 'VyrnForge Icons' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Documentation' })
    .getByRole('link', { name: 'VyrnForge Icons' })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('[data-vf-docs-react-icon]')).toHaveCount(0);
  await expect(page.locator('[data-vf-docs-react-icon-example]')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Icon usage guide' })).toHaveAttribute('href', '../components/icon/');
  const explorer = page.locator('[data-vf-docs-react-icon-explorer]');
  await expect(explorer.locator('[data-vf-search-field-root]')).toHaveCount(1);
  await expect(explorer.locator('[data-vf-search-field-input]')).toHaveCount(1);
  await expect(explorer.locator('[data-vf-search-field-clear]')).toBeDisabled();
  const catalogSize = await explorer.locator('[data-vf-docs-icon-card]').count();
  expect(catalogSize).toBeGreaterThan(1);

  await explorer.locator('[data-vf-docs-icon-card="wifi"]').click();
  await expect(explorer.getByRole('heading', { name: 'wifi', exact: true })).toBeInViewport();

  // A native search input and a public VyrnForge Button provide ordinary
  // Tab/Space operation instead of an invented composite keyboard model.
  await explorer.getByLabel('Search icons').fill('check circle');
  await expect(explorer.locator('[data-vf-docs-icon-inspector] h3')).toHaveText('check-circle');
  await explorer.getByLabel('Search icons').fill('bookmark');
  await expect(explorer.getByRole('button', { name: 'Clear icon search' })).toBeEnabled();
  await expect(explorer.locator('[data-vf-docs-icon-card]')).toHaveCount(1);
  const bookmark = explorer.getByRole('button', { name: 'bookmark', exact: true });
  await bookmark.focus();
  await page.keyboard.press('Space');
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
  await expect(explorer.locator('[data-vf-docs-icon-inspector] h3')).toHaveText('bookmark');

  await explorer.getByLabel('Variant').selectOption('filled');
  await explorer.getByLabel('Shape').selectOption('sharp');
  await explorer.getByLabel('Size').selectOption('lg');
  await explorer.getByLabel('Semantic color').selectOption('danger');
  const preview = explorer.locator('[data-vf-docs-icon-inspector] .vf-docs-icon-preview svg[data-vf-icon]');
  await expect(preview).toHaveAttribute('data-vf-icon-name', 'bookmark');
  await expect(preview).toHaveAttribute('data-vf-variant', 'filled');
  await expect(preview).toHaveAttribute('data-vf-shape', 'sharp');
  await expect(preview).toHaveAttribute('data-vf-size', 'lg');
  await expect(preview).toHaveAttribute('role', 'img');
  await expect(preview).toHaveAttribute('aria-label', 'bookmark preview');
  const comparison = explorer.locator('.vf-docs-icon-variant-grid svg[data-vf-icon]');
  await expect(comparison).toHaveCount(4);
  await expect(comparison.first()).toHaveAttribute('role', 'img');
  for (const [index, pair] of ['outlined-rounded', 'outlined-sharp', 'filled-rounded', 'filled-sharp'].entries()) {
    const [artVariant, artShape] = pair.split('-');
    await expect(comparison.nth(index)).toHaveAttribute('data-vf-variant', artVariant);
    await expect(comparison.nth(index)).toHaveAttribute('data-vf-shape', artShape);
    await expect(comparison.nth(index)).toHaveAttribute('aria-label',
      'bookmark, ' + (artVariant === 'outlined' ? 'Outlined' : 'Filled') + ', ' +
      (artShape === 'rounded' ? 'Rounded' : 'Sharp'));
  }
  await expect(explorer.locator('[data-vf-docs-icon-inspector] pre code'))
    .toContainText("from '@vyrnforge/icons/bookmark'");
  await expect(explorer.locator('[data-vf-docs-icon-inspector] pre code'))
    .toContainText('variant="filled" shape="sharp" size="lg" tone="danger"');

  await explorer.getByRole('button', { name: 'Copy name' }).click();
  await expect.poll(() => page.evaluate(() => window.__iconExplorerCopied)).toBe('bookmark');
  await explorer.getByRole('button', { name: 'Copy usage' }).click();
  await expect.poll(() => page.evaluate(() => window.__iconExplorerCopied))
    .toContain("import { bookmarkIcon } from '@vyrnforge/icons/bookmark'");

  await explorer.getByLabel('Category').selectOption('Files & data');
  await expect(explorer.locator('[data-vf-docs-icon-count]')).toHaveText(`0 of ${catalogSize} icons shown`);
  await expect(explorer.locator('[data-vf-docs-icon-inspector]')).toHaveCount(0);
  await expect(explorer.getByText('No implemented icons match those filters.')).toBeVisible();
  await explorer.getByRole('button', { name: 'Clear icon search' }).click();
  await expect(explorer.getByLabel('Search icons')).toHaveValue('');
  await expect(explorer.getByLabel('Search icons')).toBeFocused();
  await expect(explorer.getByRole('button', { name: 'Clear icon search' })).toBeDisabled();
  const filteredSize = await explorer.locator('[data-vf-docs-icon-card]').count();
  expect(filteredSize).toBeGreaterThan(0);
  expect(filteredSize).toBeLessThan(catalogSize);
  await expect(explorer.locator('[data-vf-docs-icon-count]')).toHaveText(`${filteredSize} of ${catalogSize} icons shown`);

  // The full explorer is server rendered, not an interactive-only blank slot.
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const noJs = await context.newPage();
    await noJs.goto('/next/react/icons/');
    await expect(noJs.locator('[data-vf-docs-icon-card]')).toHaveCount(catalogSize);
  } finally { await context.close(); }
});


test('React docs navigate by route payload without replacing the application shell', async ({ page }) => {
  const errors = [];
  const requests = [];
  const payloads = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('request', request => { if (request.isNavigationRequest() && request.frame() === page.mainFrame()) requests.push(request.url()); if (request.url().endsWith('/page-data.json')) payloads.push(request.url()); });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/button/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  const original = await page.evaluate(() => {
    window.__vfPersistent = { root: document.getElementById('vf-react-root'), header: document.querySelector('.vf-docs-header'), nav: document.getElementById('vf-docs-navigation'), main: document.getElementById('main') };
    return performance.timeOrigin;
  });
  const nav = page.getByRole('navigation', { name: 'Documentation' });
  const target = nav.getByRole('link', { name: 'React overview', exact: true });
  await target.click();
  await expect(page).toHaveURL(/\/next\/react\/$/);
  await expect(nav.getByRole('link', { name: 'React overview', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#main')).toBeFocused();
  expect(await page.evaluate(() => window.__vfPersistent.header === document.querySelector('.vf-docs-header') && window.__vfPersistent.nav === document.getElementById('vf-docs-navigation') && window.__vfPersistent.main === document.getElementById('main') && window.__vfPersistent.root === document.getElementById('vf-react-root'))).toBe(true);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Button family', level: 1 })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Button', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.goForward();
  await expect(nav.getByRole('link', { name: 'React overview', exact: true })).toHaveAttribute('aria-current', 'page');
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(original);
  expect(requests).toHaveLength(1);
  expect(payloads).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('Header search and Studio tabs preserve the mounted specimen and inspector DOM', async ({page}) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/button/');
  const studio = page.locator('[data-vf-docs-component-playground="Button"]');
  const label = studio.getByRole('textbox',{name:'Label',exact:true});
  await label.fill('Keep my draft');
  const specimen = studio.getByRole('region',{name:'Button preview'}).getByRole('button',{name:'Keep my draft',exact:true});
  const handle = await specimen.elementHandle();
  const editor = await label.elementHandle();
  await page.keyboard.press('Control+k');
  await expect(page.locator('#vf-react-search')).toBeFocused();
  const search = page.locator('#vf-react-search');
  await search.fill('checkbox');
  await expect(page.locator('#vf-react-results')).toBeVisible();
  await search.press('ArrowDown');
  await expect(page.locator('#vf-react-results a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(search).toBeFocused();
  await expect(page.locator('#vf-react-results')).toBeHidden();
  await studio.getByRole('tab',{name:'Events',exact:true}).click();
  await studio.getByRole('tab',{name:'Playground',exact:true}).click();
  await expect(label).toHaveValue('Keep my draft');
  expect(await handle.evaluate(node=>node.isConnected)).toBe(true);
  expect(await editor.evaluate(node=>node.isConnected)).toBe(true);
});

test('React route transport preserves real links and falls back on unavailable route data', async ({page}) => {
  await page.goto('/next/react/components/button/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated','true');
  const original = await page.evaluate(() => performance.timeOrigin);
  await page.route('**/next/react/page-data.json', route => route.fulfill({status:503,body:'unavailable'}));
  await page.getByRole('navigation',{name:'Documentation'}).getByRole('link',{name:'React overview',exact:true}).click();
  await expect(page).toHaveURL(/\/next\/react\/$/);
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated','true');
  expect(await page.evaluate(() => performance.timeOrigin)).not.toBe(original);
});

test('Studio field subscribers skip unrelated React commits and retain dependent bounds', async ({page}, testInfo) => {
  // Test-only development React bundle. Measure actual commits, not just DOM
  // identity or screenshots; production documentation has no instrumentation.
  const bundle = await build({
    stdin: {
      resolveDir: fileURLToPath(new URL('../../../../', import.meta.url)),
      sourcefile: 'studio-render-probe.tsx',
      loader: 'tsx',
      contents: `
        import { Profiler } from 'react';
        import { createRoot } from 'react-dom/client';
        import { StudioStateProvider } from './apps/docs/src/react/features/developer-studio/state/StudioStateProvider.tsx';
        import { PropertyField } from './apps/docs/src/react/features/developer-studio/components/PropertyField.tsx';
        const fields = [
          { key: 'label', label: 'Label', kind: 'text', default: 'Initial' },
          { key: 'limit', label: 'Limit', kind: 'number', default: 5, min: 1, max: 10 },
          { key: 'amount', label: 'Amount', kind: 'number', default: 4, min: 1, maxFor: config => Number(config.limit) },
        ];
        const counts = window.__vfRenderCounts = { label: 0, limit: 0, amount: 0 };
        createRoot(document.getElementById('root')).render(
          <StudioStateProvider fields={fields} markCustom>
            {fields.map(field => <Profiler key={field.key} id={field.key} onRender={id => counts[id]++}>
              <PropertyField field={field} disabled={false}/>
            </Profiler>)}
          </StudioStateProvider>);
      `,
    },
    bundle: true, write: false, outfile: 'studio-render-probe.js', platform: 'browser', format: 'iife', jsx: 'automatic',
    define: {'process.env.NODE_ENV':'"development"'},
  });
  await page.setContent('<div id="root"></div>');
  const script = bundle.outputFiles.find(file => file.path.endsWith('.js'));
  const css = bundle.outputFiles.find(file => file.path.endsWith('.css'));
  if (!script) throw new Error('Studio render probe did not emit JavaScript');
  if (css) await page.addStyleTag({content:css.text});
  await page.addScriptTag({content:script.text});
  const label = page.getByRole('textbox',{name:'Label',exact:true});
  const limit = page.getByRole('spinbutton',{name:'Limit',exact:true});
  const amount = page.getByRole('spinbutton',{name:'Amount',exact:true});
  await expect(amount).toHaveValue('4');
  const read = () => page.evaluate(() => ({...window.__vfRenderCounts}));
  const before = await read();
  await label.fill('Changed');
  await expect(label).toHaveValue('Changed');
  await expect.poll(async() => (await read()).label).toBeGreaterThan(before.label);
  const afterLabel = await read();
  expect(afterLabel.limit).toBe(before.limit);
  expect(afterLabel.amount).toBe(before.amount);
  await limit.fill('2');
  await expect(amount).toHaveValue('2');
  await expect(amount).toHaveAttribute('max','2');
  const afterLimit = await read();
  expect(afterLimit.label).toBe(afterLabel.label);
  expect(afterLimit.limit).toBeGreaterThan(afterLabel.limit);
  expect(afterLimit.amount).toBeGreaterThan(afterLabel.amount);
  await testInfo.attach('studio-render-commits.json',{body:JSON.stringify({before,afterLabel,afterLimit},null,2),contentType:'application/json'});
});

test('Slow route navigation shows non-blocking feedback and ignores superseded responses', async ({page}, testInfo) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/button/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated','true');
  const nav=page.getByRole('navigation',{name:'Documentation'});
  const status=page.locator('[data-vf-docs-route-status]');
  const main=page.locator('#main');
  const timeOrigin=await page.evaluate(()=>performance.timeOrigin);
  const editor=page.locator('[data-vf-docs-component-playground="Button"]').getByRole('textbox',{name:'Label',exact:true});
  await editor.fill('Retain current page');
  const handle=await editor.elementHandle();
  let release;
  const held=new Promise(resolve=>{release=resolve;});
  let finished;
  const settled=new Promise(resolve=>{finished=resolve;});
  await page.route('**/next/react/page-data.json',async route=>{
    try { await held; await route.continue(); } catch { /* Superseded browser request. */ }
    finally { finished(); }
  });
  try {
    await nav.getByRole('link',{name:'React overview',exact:true}).click();
    await expect(status).toHaveText('Loading React overview…');
    await expect(page.locator('[data-vf-docs-route-progress] progress')).toBeVisible();
    await expect(page.locator('[data-vf-docs-route-progress] progress')).not.toHaveAttribute('value');
    const skeleton = page.locator('[data-vf-docs-route-skeleton="guide"]');
    await expect(skeleton).toBeVisible();
    await expect(skeleton.locator('[data-vf-skeleton]').first()).toBeInViewport();
    await expect(skeleton).toHaveCSS('position','absolute');
    await expect(main).toHaveAttribute('aria-busy','true');
    // The prior route is deliberately hidden from the accessibility tree while the skeleton is visible.
    // Verify the original mounted node, not a role query that excludes hidden controls.
    expect(await handle.evaluate(node=>({ connected: node.isConnected, value: node.value, visibility: getComputedStyle(node).visibility }))).toEqual({ connected: true, value: 'Retain current page', visibility: 'hidden' });
    await expect(nav.getByRole('link',{name:'Button',exact:true})).toHaveAttribute('aria-current','page');
    const screenshot = testInfo.outputPath('navigation-loading.png');
    await page.screenshot({path:screenshot});
    await testInfo.attach('navigation-loading.png',{path:screenshot,contentType:'image/png'});
    await nav.getByRole('link',{name:'Design tokens',exact:true}).click();
    await expect(nav.getByRole('link',{name:'Design tokens',exact:true})).toHaveAttribute('aria-current','page');
    await expect(status).toBeEmpty();
    await expect(page.locator('[data-vf-docs-route-progress], [data-vf-docs-route-skeleton]')).toHaveCount(0);
    await expect(main).not.toHaveAttribute('aria-busy','true');
    release();
    await settled;
    await expect(nav.getByRole('link',{name:'Design tokens',exact:true})).toHaveAttribute('aria-current','page');
    expect(await page.evaluate(()=>performance.timeOrigin)).toBe(timeOrigin);
  } finally { release(); }
});

test('Navigation feedback is readable on mobile with reduced motion and clears on completion',async({page},testInfo)=>{
  await page.setViewportSize({width:375,height:812});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/next/react/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated','true');
  await page.getByRole('button',{name:'Menu',exact:true}).click();
  const nav=page.getByRole('navigation',{name:'Documentation'});
  let release;
  const held=new Promise(resolve=>{release=resolve;});
  await page.route('**/next/react/components/button/page-data.json',async route=>{await held;await route.continue();});
  try {
    await nav.getByRole('link',{name:'Button',exact:true}).click();
    const status=page.locator('[data-vf-docs-route-status]');
    await expect(status).toHaveText('Loading Button…');
    const progress=page.locator('[data-vf-docs-route-progress]');
    await expect(progress).toBeVisible();
    await expect(progress.locator('progress')).toHaveCSS('opacity','0');
    await expect(progress.locator('progress')).not.toHaveAttribute('value');
    const skeleton=page.locator('[data-vf-docs-route-skeleton="studio"]');
    await expect(page.getByRole('button',{name:'Menu',exact:true})).toHaveAttribute('aria-expanded','false');
    await expect(nav).not.toBeVisible();
    await expect(skeleton).toBeVisible();
    await expect(skeleton.locator('[data-vf-skeleton]').first()).toBeInViewport();
    await expect(skeleton.locator('[data-vf-skeleton]').first()).toHaveCSS('animation-name','none');
    const box=await progress.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x+box.width).toBeLessThanOrEqual(375);
    const screenshot = testInfo.outputPath('mobile-navigation-loading.png');
    await page.screenshot({path:screenshot});
    await testInfo.attach('mobile-navigation-loading.png',{path:screenshot,contentType:'image/png'});
    release();
    await expect(page).toHaveURL(/\/components\/button\/$/);
    await expect(status).toBeEmpty();
    await expect(page.locator('[data-vf-docs-route-progress], [data-vf-docs-route-skeleton]')).toHaveCount(0);
    await expect(page.locator('#main')).toBeFocused();
  }finally{release();}
});


test('Cancelling pending route restores the same live editor and removes the skeleton', async ({page}) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/button/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated','true');
  const nav=page.getByRole('navigation',{name:'Documentation'});
  const editor=page.locator('[data-vf-docs-component-playground="Button"]').getByRole('textbox',{name:'Label',exact:true});
  await editor.fill('Preserve my edit');
  const original=await editor.elementHandle();
  let release;
  const hold=new Promise(resolve=>{release=resolve;});
  await page.route('**/next/react/page-data.json',async route=>{
    try { await hold; await route.continue(); } catch { /* Navigation was cancelled. */ }
  });
  try {
    await nav.getByRole('link',{name:'React overview',exact:true}).click();
    await expect(page.locator('[data-vf-docs-route-skeleton]')).toBeVisible();
    await nav.getByRole('link',{name:'Button',exact:true}).click();
    await expect(page.locator('[data-vf-docs-route-status]')).toBeEmpty();
    await expect(page.locator('[data-vf-docs-route-progress], [data-vf-docs-route-skeleton]')).toHaveCount(0);
    await expect(page.locator('#main')).not.toHaveAttribute('aria-busy','true');
    await expect(editor).toBeVisible();
    await expect(editor).toHaveValue('Preserve my edit');
    expect(await original.evaluate(node=>node.isConnected)).toBe(true);
    await editor.fill('Still interactive');
    await expect(editor).toHaveValue('Still interactive');
    release();
    await expect(page).toHaveURL(/\/components\/button\/$/);
  } finally { release(); }
});


test('Studio clipboard feedback uses the public Button loading state and ignores duplicate activation', async ({page}, testInfo) => {
  await page.addInitScript(() => {
    window.__copyCount = 0;
    Object.defineProperty(navigator, 'clipboard', {configurable:true, value:{writeText: () => {
      window.__copyCount++;
      return new Promise(resolve => { window.__finishCopy = resolve; });
    }}});
  });
  await page.goto('/next/react/components/button/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated','true');
  const source=page.locator('[data-vf-docs-component-playground="Button"] .vf-docs-playground-source');
  const copy=source.getByRole('button',{name:'Copy code',exact:true});
  await copy.click();
  await expect(copy).toHaveAttribute('aria-busy','true');
  await expect(copy).toHaveAttribute('data-vf-loading','');
  await expect(source.getByRole('status')).toHaveText('Copying…');
  await expect(copy).toBeFocused();
  await page.keyboard.press('Enter');
  expect(await page.evaluate(()=>window.__copyCount)).toBe(1);
  await page.screenshot({path:testInfo.outputPath('copy-action-loading.png')});
  await page.evaluate(()=>window.__finishCopy());
  await expect(copy).not.toHaveAttribute('aria-busy','true');
  await expect(source.getByRole('status')).toHaveText('React usage copied.');
  await expect(copy).toBeFocused();
});

test('Icon browser opens and dismisses mobile details without losing the card', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/next/react/icons/');
  const card = page.locator('[data-vf-docs-icon-card="add"]');
  await expect(card).toHaveAttribute('aria-haspopup', 'dialog');
  await card.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Icon details' });
  await expect(dialog.getByRole('heading', { name: 'add', exact: true })).toBeInViewport();
  await expect(dialog.getByRole('button', { name: 'Copy usage' })).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(card).toBeFocused();
  await page.locator('[data-vf-docs-icon-card="heart"]').click();
  await expect(dialog.getByRole('heading', { name: 'heart', exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
});

test('Icon playground keeps the preview, accessible name and source in sync', async ({ page }) => {
  await page.goto('/next/react/components/icon/');
  await expect(page.getByRole('link', { name: 'Browse all icons' })).toHaveAttribute('href', '../../icons/');
  const picker = page.getByRole('combobox', { name: 'Icon', exact: true });
  const label = page.getByRole('textbox', { name: 'Accessible label' });
  const preview = page.locator('[data-vf-docs-specimen-content] svg[data-vf-icon]');
  const source = page.getByRole('region', { name: 'Generated React usage' });
  await picker.fill('check circle');
  await page.getByRole('option', { name: 'check-circle', exact: true }).click();
  await expect(label).toHaveValue('Check circle');
  await expect(preview).toHaveAttribute('aria-label', 'Check circle');
  await expect(source).toContainText('@vyrnforge/icons/check-circle');
  await label.fill('Preferences');
  await picker.fill('gear');
  await page.getByRole('option', { name: 'settings', exact: true }).click();
  await expect(preview).toHaveAttribute('data-vf-icon-name', 'settings');
  await expect(preview).toHaveAttribute('aria-label', 'Preferences');
  await expect(source).toContainText('label="Preferences"');
  await label.fill('');
  await picker.fill('heart');
  await page.getByRole('option', { name: 'heart', exact: true }).click();
  await expect(preview).toHaveAttribute('aria-hidden', 'true');
  await expect(source).not.toContainText('label=');
});
