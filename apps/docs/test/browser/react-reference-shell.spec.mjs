import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { compileFrameworkDocumentation, projectRenderedDocumentationCatalog } from '../../../../tooling/docs/framework-documentation.mjs';

test('Standard galleries render all source-owned examples through one presentation', async ({ page }) => {
  const model = compileFrameworkDocumentation('react');
  const galleries = model.componentCatalog.filter(unit => unit.gallery);
  expect(galleries.length).toBeGreaterThanOrEqual(10);
  for (const unit of galleries) {
    await page.goto('/next/react/' + unit.showcaseRoute);
    const guide = page.locator('[data-vf-docs-gallery="component:' + unit.id + '"]');
    await expect(guide).toBeVisible();
    for (const section of unit.gallery.sections) await expect(guide.locator('[id="' + section.id + '"]')).toHaveCount(1);
    await expect(guide.locator('.vf-docs-example iframe')).toHaveCount(unit.examples.length);
    const sources = await guide.locator('.vf-docs-example iframe').evaluateAll(frames => frames.map(frame => frame.getAttribute('src')));
    expect(new Set(sources).size).toBe(sources.length);
  }
});

test('Shared generic guide includes authored framework configuration and owner frame policy', async ({ page }) => {
  const model = compileFrameworkDocumentation('react');
  for (const id of ['text-field', 'dialog', 'pagination', 'side-nav']) {
    const unit = model.componentCatalog.find(entry => entry.id === id);
    const sections = unit.frameworkContent.sections.filter(section => !['React setup', 'React tokens'].includes(section.heading));
    await page.goto('/next/react/' + unit.showcaseRoute);
    const guide = page.locator('[data-vf-docs-react-' + id + ']');
    const region = guide.getByRole('region', { name: 'React configuration' });
    await expect(region).toBeVisible();
    for (const section of sections) await expect(region.getByRole('heading', { name: section.heading, exact: true })).toBeVisible();
  }
  for (const id of ['input', 'file-uploader', 'combobox', 'tooltip']) {
    const unit = model.componentCatalog.find(entry => entry.id === id);
    await page.goto('/next/react/' + unit.showcaseRoute);
    const frame = page.locator('[data-vf-docs-react-' + id + '-example] iframe').first();
    await expect(frame).toHaveAttribute('sandbox', unit.studio.exampleFrame.forms ? 'allow-scripts allow-forms' : 'allow-scripts');
  }
});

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

test('React API reference renders public source-derived types and inline semantic code', async ({ page }) => {
  await page.goto('/next/react/api/components/button/');
  await expect(page.getByRole('heading', { name: 'Public TypeScript types' })).toBeVisible();
  const types = page.locator('[data-vf-docs-react-api] pre code');
  await expect(types).toContainText('export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>');
  await expect(types).toContainText('variant?: ButtonVariant');
  await expect(types).toContainText('size?: ButtonSize');
  await expect(types).toContainText('loading?: boolean');
  await expect(page.locator('[data-vf-docs-react-api] section[aria-label="React integration"]')).toHaveCount(0);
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

test('React header keeps an accessible brand and readable context controls at 400% text', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/next/react/components/button/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  await page.evaluate(() => { document.documentElement.style.fontSize = '400%'; });

  const brand = page.getByRole('link', { name: /VF Docs.*VyrnForge/ });
  await expect(brand).toBeVisible();
  await expect(brand.locator('.vf-docs-brand-compact')).toBeVisible();
  await expect(brand.locator('.vf-docs-brand-full')).toBeHidden();
  await expect(page.locator('.vf-docs-surface')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Menu' })).toHaveCSS('white-space', 'nowrap');
  await expect(page.getByRole('searchbox', { name: 'Search React documentation' })).toHaveAttribute('placeholder', 'Search docs');
  const framework = page.getByRole('combobox', { name: 'Framework' });
  await expect(framework.locator('option:checked')).toHaveText('React (pilot)');
  const widths = await page.evaluate(() => {
    const select = document.querySelector('#vf-react-framework').getBoundingClientRect();
    const control = document.querySelector('.vf-docs-framework-control').getBoundingClientRect();
    return {
      select: select.width,
      control: control.width,
      document: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth,
      overflow: [...document.querySelectorAll('main *')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > document.documentElement.clientWidth + 1 && !el.closest('pre, .vf-docs-playground-canvas, [hidden]'); }).slice(0, 20).map(el => ({ tag: el.tagName, className: String(el.className), right: el.getBoundingClientRect().right })),
    };
  });
  expect(widths.select, 'Framework select occupies full context row').toBeGreaterThanOrEqual(widths.control - 2);
  expect(widths.document, 'React header must not introduce horizontal overflow: ' + JSON.stringify(widths.overflow)).toBeLessThanOrEqual(widths.viewport + 1);
  await page.screenshot({
    path: testInfo.outputPath('react-header-320-text400-compact.png'),
    fullPage: false,
  });
});

test('framework selector preserves Native/React guide and API context with browser history', async ({ page }) => {
  await page.goto('/next/native-web/components/button/');
  await expect(page.getByRole('combobox', { name: 'Version' })).toHaveValue('next');
  await page.getByRole('combobox', { name: 'Framework' }).selectOption({ label: 'React (pilot)' });
  await expect(page).toHaveURL(/\/next\/react\/components\/button\/$/);
  await expect(page.getByRole('heading', { name: 'Button', level: 1 })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Version' })).toHaveValue('next');
  await page.getByRole('combobox', { name: 'Framework' }).selectOption({ label: 'Native Web' });
  await expect(page).toHaveURL(/\/next\/native-web\/components\/button\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/next\/react\/components\/button\/$/);

  await page.goto('/next/react/api/components/button/');
  await page.getByRole('combobox', { name: 'Framework' }).selectOption({ label: 'Native Web' });
  await expect(page).toHaveURL(/\/next\/native-web\/api\/components\/button\/$/);
});

test('Native Web Image switches to the actual React Image guide with context preserved', async ({ page }) => {
  await page.goto('/next/native-web/components/image/');
  await page.getByRole('combobox', { name: 'Framework' }).selectOption({ label: 'React (pilot)' });
  await expect(page).toHaveURL(/\/next\/react\/components\/image\/$/);
  await expect(page.getByRole('heading', { name: 'Image', level: 1 })).toBeVisible();
  await expect(page.locator('[data-vf-docs-react-image]')).toBeVisible();
  await page.getByRole('combobox', { name: 'Framework' }).selectOption({ label: 'Native Web' });
  await expect(page).toHaveURL(/\/next\/native-web\/components\/image\/$/);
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

test('Button, Layout, Code and Kbd use one task-first guide hierarchy and separate API navigation', async ({ page }) => {
  const expected = [
    'Playground', 'Get started', 'Examples', 'Usage guidelines',
    'Related components and API',
  ];
  for (const id of ['button', 'layout', 'code', 'kbd']) {
    await page.goto('/next/react/components/' + id + '/');
    const selector = id === 'button' ? '[data-vf-docs-react-component="button"]'
      : id === 'layout' ? '[data-vf-docs-react-layout]'
      : '[data-vf-docs-react-typography="' + id + '"]';
    const guide = page.locator(selector);
    await expect(guide).toHaveCount(1);
    const topics = id === 'button' ? ['Playground'] : expected;
    expect(await guide.locator(':scope > section > h2').allTextContents()).toEqual(topics);
    const toc = page.getByRole('navigation', { name: 'On this page' });
    if (id === 'button') {
      await expect(toc).toHaveCount(0);
      await guide.getByRole('tab', { name: 'API', exact: true }).click();
    } else {
      await expect(toc.getByRole('link')).toHaveCount(topics.length);
      await expect(toc.getByRole('link', { name: 'Examples' })).toBeVisible();
    }
    await expect(guide.locator('header h1 + [data-vf-docs-standards-disclosure] [data-vf-docs-accessibility]')).toHaveCount(1);
    await expect(guide.getByRole('heading', { name: /^Shared .* semantics$/ })).toHaveCount(0);
    await expect(guide.getByText('Accessibility standards')).toBeVisible();
    await expect(guide.getByRole('link', { name: /public React API|React API/ })).toHaveAttribute(
      'href', /api\/components\//);
    const nav = page.getByRole('navigation', { name: 'Documentation' });
    await expect(nav.getByText('API Reference', { exact: true })).toBeVisible();
    // API links remain routed and searchable, but are not embedded in the
    // Components, Typography or Layout & Structure navigation groups.
    await expect(nav.getByRole('link', { name: 'Button API', exact: true })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Layout API' })).toBeVisible();
  }
});

test('React setup has one shared home and component APIs do not reprint integration guides', async ({ page }) => {
  await page.goto('/next/react/');
  await expect(page.getByRole('heading', { name: 'Styling, SSR and hydration' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'React state and native semantics' })).toBeVisible();
  await expect(page.locator('main pre code').filter({ hasText: "import '@vyrnforge/web/styles.css';" })).toHaveCount(1);

  for (const id of ['button', 'layout', 'text', 'code', 'kbd']) {
    await page.goto('/next/react/components/' + id + '/');
    const selector = id === 'button' ? '[data-vf-docs-react-component="button"]'
      : id === 'layout' ? '[data-vf-docs-react-layout]'
      : '[data-vf-docs-react-typography="' + id + '"]';
    const guide = page.locator(selector);
    await expect(guide.getByRole('heading', { name: 'React integration' })).toHaveCount(0);
    await expect(guide.getByRole('heading', { name: 'Styling and server rendering' })).toHaveCount(0);
    if (id === 'button') await guide.getByRole('tab', { name: 'Usage', exact: true }).click();
    await expect(guide.getByRole('link', { name: 'React overview' })).toHaveAttribute(
      'href', '../../');
    await page.goto('/next/react/api/components/' + id + '/');
    const api = page.locator('[data-vf-docs-react-api="' + id + '"]');
    await expect(api).toBeVisible();
    await expect(api.locator('section[aria-label*="integration"]')).toHaveCount(0);
    await expect(api.getByRole('heading', { name: 'React rendering boundary' })).toHaveCount(0);
  }
});

test('all React component guide and API titles own exactly one standards disclosure when mapped', async ({ page, browser }, testInfo) => {
  const ids = ['button', 'toggle-button', 'toggle-group', 'checkbox', 'radio', 'layout', 'text', 'code', 'kbd', 'icon', 'divider', 'list', 'badge', 'avatar', 'image', 'chip'];
  for (const id of ids) {
    for (const prefix of ['components', 'api/components']) {
      await page.goto('/next/react/' + prefix + '/' + id + '/');
      const header = page.locator('article > header.vf-docs-component-header').first();
      const details = header.locator('h1 + [data-vf-docs-standards-disclosure]');
      await expect(details, prefix + '/' + id).toHaveCount(1);
      await expect(details).not.toHaveAttribute('open', '');
      await expect(details.locator(':scope > summary')).toHaveText('Accessibility standards');
      await expect(page.locator('[data-vf-docs-accessibility]')).toHaveCount(1);
      await expect(page.locator('article > section > h2').filter({ hasText: /^Accessibility(?:$|[ ,:])/ })).toHaveCount(0);
      await expect(page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: /^Accessibility(?:$|[ ,:])/ })).toHaveCount(0);
    }
  }
  for (const id of ['button-group', 'checkbox-group', 'radio-group']) {
    await page.goto('/next/react/patterns/' + id + '/');
    const header = page.locator('article > header.vf-docs-component-header').first();
    const count = await page.locator('[data-vf-docs-accessibility]').count();
    expect(count).toBeLessThanOrEqual(1);
    await expect(header.locator('h1 + [data-vf-docs-standards-disclosure]')).toHaveCount(count);
    await expect(page.locator('article > section > h2').filter({ hasText: /^Accessibility(?:$|[ ,:])/ })).toHaveCount(0);
  }
  // The native disclosure must remain operable after SSR with no script.
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 720 } });
  const offline = await context.newPage();
  await offline.goto('/next/react/components/button/');
  const details = offline.locator('header h1 + [data-vf-docs-standards-disclosure]');
  const summary = details.locator(':scope > summary');
  await summary.focus();
  await offline.keyboard.press('Enter');
  await expect(details).toHaveAttribute('open', '');
  await expect(details.getByRole('link', { name: 'WCAG 2.2 AA (target)' })).toBeVisible();
  await offline.screenshot({ path: testInfo.outputPath('react-button-standards-mobile-open.png') });
  await context.close();
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/next/react/components/button/');
  await page.screenshot({ path: testInfo.outputPath('react-button-standards-desktop-closed.png') });
  await page.locator('header h1 + [data-vf-docs-standards-disclosure] > summary').click();
  await page.screenshot({ path: testInfo.outputPath('react-button-standards-desktop-open.png') });
});
