import { test, expect } from '@playwright/test';

test('React Button guide SSR hydrates and uses public Button, AppShell, SideNav and live product example', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto('/next/react/components/button/');
  await expect(page.getByRole('heading', { name: 'Button', level: 1 })).toBeVisible();
  await expect(page.locator('[data-vf-docs-react-component="button"]')).toHaveCount(1);
  const standards = page.locator('[data-vf-docs-react-component="button"] [data-vf-docs-accessibility]');
  const disclosure = page.locator('[data-vf-docs-react-component="button"]')
    .getByText('Accessibility standards', { exact: true });
  await disclosure.click();
  await expect(standards.getByRole('heading', { name: 'References' })).toBeVisible();
  await expect(standards).not.toContainText('Mapping status');
  await expect(standards).toContainText('Always test accessibility in your own application.');
  await expect(standards.getByRole('link', { name: /WCAG 2\.2/ })).toHaveAttribute('href', 'https://www.w3.org/TR/WCAG22/');
  await expect(standards.locator('details')).not.toHaveAttribute('open', '');
  await standards.locator('summary').click();
  await expect(standards.locator('details')).toHaveAttribute('open', '');
  await expect(standards.getByText('Let users perform actions with a keyboard.', { exact: true })).toBeVisible();
  await expect(page.locator('[data-vf-app-shell]')).toHaveCount(1);
  await expect(page.locator('[data-vf-side-nav]')).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'Documentation' })
    .getByRole('link', { name: 'Button', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  await expect(page.locator('[data-vf-docs-react-feedback]')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Examples', exact: true }).click();
  await page.locator('#react-button-when-to-use > summary').click();
  await expect(page.frameLocator('iframe[title="Checked-in React Button example"]')
    .getByRole('button', { name: 'Save changes', exact: true })).toBeVisible();
  const source = page.getByText('View checked-in React source');
  await source.click();
  await expect(page.locator('[data-vf-docs-studio-example="button/basic"] pre'))
    .toContainText("from '@vyrnforge/react/button'");
  await expect(page.getByRole('navigation', { name: 'Documentation framework' })
    .getByRole('link', { name: 'Native Web' })).toHaveAttribute('href', '../../../native-web/components/button/');
  expect(errors).toEqual([]);
});

test('Compact Button workspace keeps examples, usage, API, styling and old anchors accessible', async ({ page, browser }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/button/');
  const guide = page.locator('[data-vf-docs-react-component="button"]');
  const tabs = guide.getByRole('tablist', { name: 'Playground sections' });
  await expect(tabs.getByRole('tab')).toHaveText(['Customize', 'Examples', 'Usage', 'API', 'Styling']);
  await expect(guide.locator(':scope > section > h2')).toHaveText(['Playground']);
  await expect(page.getByRole('navigation', { name: 'On this page' })).toHaveCount(0);
  await expect(tabs.getByRole('tab', { name: 'Customize' })).toHaveAttribute('aria-selected', 'true');
  const studio = guide.locator('[data-vf-docs-component-playground="Button"]');
  await studio.getByRole('combobox', { name: 'Property group' }).selectOption('all');
  await studio.getByRole('textbox', { name: 'Label', exact: true }).fill('Publish');
  const code = studio.getByRole('region', { name: 'Generated React usage' });
  await expect(code).toContainText('Publish');
  await tabs.getByRole('tab', { name: 'Customize' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'Examples' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(tabs.getByRole('tab', { name: 'Examples' })).toHaveAttribute('aria-selected', 'true');
  const examples = guide.locator('[data-vf-docs-studio-example]');
  expect(await examples.count()).toBeGreaterThan(0);
  for (const [topic, id] of [['when-to-use','basic']]) {
    const section = guide.locator('#react-button-' + topic);
    await expect(section).not.toHaveAttribute('open', '');
    await section.locator(':scope > summary').click();
    const example = section.locator('[data-vf-docs-studio-example="button/' + id + '"]');
    await expect(example.locator('iframe')).toBeVisible();
    await expect(example.locator('iframe').contentFrame().locator('#root button').first()).toBeVisible();
    await example.locator('.vf-docs-source-disclosure > summary').click();
    await expect(example.locator('pre code')).toContainText("@vyrnforge/react/button");
    await section.locator(':scope > summary').click();
  }
  await tabs.getByRole('tab', { name: 'Usage' }).click();
  await expect(guide.getByRole('heading', { name: 'Native baseline' })).toBeVisible();
  await expect(guide.getByRole('heading', { name: 'Interaction and focus' })).toBeVisible();
  await tabs.getByRole('tab', { name: 'API' }).click();
  await expect(guide.getByRole('link', { name: 'View Button public React API' })).toHaveAttribute('href', /api\/components\/button\//);
  await expect(guide.getByRole('heading', { name: 'Source-backed public types' })).toBeVisible();
  await tabs.getByRole('tab', { name: 'Styling' }).click();
  await expect(guide.getByRole('heading', { name: 'Styling and adaptation' })).toBeVisible();
  await tabs.getByRole('tab', { name: 'Customize' }).click();
  await expect(studio.getByRole('region', { name: 'Button preview' }).getByRole('button', { name: 'Publish' })).toBeVisible();
  await expect(code).toContainText('Publish');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('button-compact-desktop.png'), fullPage: true });
  await page.goto('/next/react/components/button/#react-button-example-icons');
  await expect(tabs.getByRole('tab', { name: 'Examples' })).toHaveAttribute('aria-selected', 'true');
  await expect(guide.locator('#react-button-accessible-icon-actions')).toHaveAttribute('open', '');
  await expect(guide.locator('#react-button-example-icons iframe')).toBeVisible();
  await page.setViewportSize({ width: 375, height: 900 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('button-compact-examples-mobile.png') });
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const offline = await context.newPage();
    await offline.goto('/next/react/components/button/');
    await offline.locator('.vf-docs-knowledge-fallback').filter({ has: offline.locator('summary', { hasText: /^Examples$/ }) }).locator(':scope > summary').click();
    await offline.locator('#react-button-accessible-icon-actions > summary').click();
    const example = offline.locator('#react-button-example-icons');
    await expect(example.locator('iframe')).toBeVisible();
    await example.locator('.vf-docs-source-disclosure > summary').click();
    await expect(example.locator('pre code')).toContainText('@vyrnforge/react/button');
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
  expect(await explorer.locator('[data-vf-docs-icon-card]').count()).toBeGreaterThan(1);

  // A native search input and a public VyrnForge Button provide ordinary
  // Tab/Space operation instead of an invented composite keyboard model.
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
  await expect(explorer.locator('[data-vf-docs-icon-count]')).toHaveText('0 of 101 icons shown');
  await expect(explorer.getByText('No implemented icons match those filters.')).toBeVisible();
  await explorer.getByRole('button', { name: 'Clear icon search' }).click();
  await expect(explorer.getByLabel('Search icons')).toHaveValue('');
  await expect(explorer.getByLabel('Search icons')).toBeFocused();
  await expect(explorer.getByRole('button', { name: 'Clear icon search' })).toBeDisabled();
  await expect(explorer.locator('[data-vf-docs-icon-card]')).toHaveCount(15);
  await expect(explorer.locator('[data-vf-docs-icon-count]')).toHaveText('15 of 101 icons shown');

  // The full explorer is server rendered, not an interactive-only blank slot.
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const noJs = await context.newPage();
    await noJs.goto('/next/react/icons/');
    await expect(noJs.locator('[data-vf-docs-icon-card]')).toHaveCount(101);
  } finally { await context.close(); }
});
