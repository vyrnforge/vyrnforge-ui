import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../tooling/testing/accessibility.mjs';

test('All React guide pages compose with canonical Flow and AutoGrid, not local layout algorithms', async ({ page }) => {
  for (const id of ['button', 'layout', 'divider', 'text', 'code', 'kbd', 'icon', 'image', 'avatar']) {
    await page.goto('/next/react/components/' + id + '/');
    const guide = page.locator('article.vf-docs-usage-guide');
    await expect(guide, id + ' guide must use the public Flow article').toHaveAttribute('data-vf-flow', '');
    await expect(guide).toHaveAttribute('data-vf-flow-gap', id === 'button' ? 'md' : '2xl');
    const sections = guide.locator(':scope > section[data-vf-flow][data-vf-flow-gap="md"]');
    await expect(sections).toHaveCount(id === 'button' ? 1 : 5);
    const toc = page.locator('nav.vf-docs-toc ol[data-vf-flow]');
    await expect(toc).toHaveCount(id === 'button' ? 0 : 1);
    const jumpLinks = page.locator('aside.vf-docs-toc-region nav.vf-docs-toc-examples ol[data-vf-flow]');
    await expect(jumpLinks).toHaveCount(id === 'button' ? 0 : 1);
    const related = guide.locator('ul.vf-docs-related-links[data-vf-flow][data-vf-flow-gap="sm"]');
    await expect(related).toHaveCount(1);
    if (id === 'button') {
      await expect(guide.getByRole('tab', { name: 'Customize' })).toHaveAttribute('aria-selected', 'true');
      await guide.getByRole('tab', { name: 'Examples' }).click();
      const topics = guide.locator('details[data-vf-docs-example-topic]');
      await expect(topics).toHaveCount(8);
      await expect(guide.locator('[data-vf-docs-studio-example]')).toHaveCount(8);
    } else {
      const headers = guide.locator('.vf-docs-example-header[data-vf-flow-direction="inline"]');
      expect(await headers.count(), id + ' examples must use Flow headers').toBeGreaterThan(0);
      expect(await guide.locator('.vf-docs-example-header h3[data-vf-text]').count(),
        id + ' example titles must use public Text').toBeGreaterThan(0);
    }
    await expect(guide.locator('p[data-vf-text]:visible').first()).toBeVisible();
    expect(await guide.evaluate((element) => getComputedStyle(element).display)).toBe('flex');
    if (id !== 'button') {
      expect(await jumpLinks.evaluate((element) => getComputedStyle(element).display)).toBe('flex');
    }
    const standards = guide.locator('.vf-docs-standards[data-vf-flow]');
    await expect(standards).toHaveCount(1);
    const mapped = standards.locator('ul[aria-label="WCAG requirements"]');
    if (await mapped.count()) {
      await expect(mapped).toHaveAttribute('data-vf-auto-grid', '');
      await expect(mapped).toHaveAttribute('data-vf-auto-grid-gap', 'sm');
    }
  }
});

test('React Button and Text preview examples use public Flow, not a docs-only stack CSS', async ({ page }) => {
  const urls = [
    ['/next/react/examples/button-basic/', 'div', 'inline'],
    ['/next/react/examples/button/forms/', 'form', 'block'],
    ['/next/react/examples/button/sizes/', 'div', 'inline'],
    ['/next/react/examples/typography/text/', 'div', 'block'],
  ];
  for (const [url, host, direction] of urls) {
    await page.goto(url);
    const layout = page.locator('#root > ' + host + '[data-vf-flow]');
    await expect(layout).toHaveCount(1);
    await expect(layout).toHaveAttribute('data-vf-flow-direction', direction);
    await expect(layout).toHaveAttribute('data-vf-flow-gap', 'md');
    expect(await layout.evaluate((element) => getComputedStyle(element).display)).toBe('flex');
    await expect(layout).not.toHaveClass(/vf-example-stack/);
  }
});

test('React guide examples render public typography, layout and controls on native hosts', async ({ page }) => {
  const cases = [
    ['/next/react/examples/divider/basic/', 'h3[data-vf-text]', 'h3'],
    ['/next/react/examples/layout/basic/', 'button[data-vf-button]', 'button'],
    ['/next/react/examples/layout/semantic-groups/', 'input[data-vf-radio]', 'input'],
    ['/next/react/examples/icon/custom/', 'p[data-vf-text]', 'p'],
    ['/next/react/examples/icon/svg-wrapper/', 'div[data-vf-flow] > p[data-vf-text]', 'p'],
    ['/next/react/examples/image/captioned/', 'figure figcaption[data-vf-text]', 'figcaption'],
    ['/next/react/examples/typography/code/', 'p[data-vf-text]', 'p'],
    ['/next/react/examples/typography/kbd/', 'p[data-vf-text]', 'p'],
    ['/next/react/examples/button/forms/', 'input[data-vf-input]', 'input'],
  ];
  for (const [url, selector, semanticTag] of cases) {
    await page.goto(url);
    const item = page.locator(selector).first();
    await expect(item, url).toBeVisible();
    expect(await item.evaluate((element) => element.tagName.toLowerCase())).toBe(semanticTag);
  }
});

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

test('React Button, Button Group and ToggleButton keep demonstrations on their respective guides', async ({ page }) => {
  await page.goto('/next/react/components/button/');
  const button = page.locator('[data-vf-docs-react-component="button"]');
  await expect(button.locator('[data-vf-docs-studio-example]')).toHaveCount(8);
  await expect(button.locator('iframe[src*="button-group"], iframe[src*="toggle-button"]')).toHaveCount(0);
  await button.getByRole('tab', { name: 'Usage', exact: true }).click();
  const focusedGuides=button.getByRole('navigation',{name:'Button family'});
  await expect(focusedGuides.getByRole('link', { name: 'Explore Button Group', exact: true })).toHaveAttribute('href', /patterns\/button-group\//);
  await expect(focusedGuides.getByRole('link', { name: /^Explore Toggle ?Button$/i })).toHaveAttribute('href', '../toggle-button/');

  await focusedGuides.getByRole('link', { name: 'Explore Button Group', exact: true }).click();
  const group = page.locator('[data-vf-docs-react-button-group]');
  await expect(group.getByRole('heading', { level: 1, name: 'Button Group' })).toBeVisible();
  await expect(group.locator('[data-vf-docs-react-button-group-example]')).toHaveCount(6);
  for (const [topic, id] of [
    ['separate-actions', 'separate'], ['horizontal-joined-actions', 'horizontal'],
    ['joined-icon-actions', 'icons'], ['vertical-joined-actions', 'vertical'],
    ['joined-toggle-buttons', 'toggles'], ['mixed-button-types', 'mixed'],
  ]) {
    const demo = group.locator('section[aria-labelledby="react-button-group-' + topic + '"]');
    await expect(demo.locator('[data-vf-docs-react-button-group-example="button-group/' + id + '"]')).toHaveCount(1);
  }
  await group.locator('iframe[title="React Horizontal joined actions example"]').scrollIntoViewIfNeeded();
  const joined = group.frameLocator('iframe[title="React Horizontal joined actions example"]');
  await expect(joined.getByRole('group', { name: 'Document actions', exact: true })).toBeVisible();
  await joined.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(joined.getByRole('status')).toHaveText('Copied');
  await expect(joined.getByRole('button', { name: 'Archive' })).toBeDisabled();
  await group.locator('iframe[title="React Joined icon actions example"]').scrollIntoViewIfNeeded();
  const joinedIcons = group.frameLocator('iframe[title="React Joined icon actions example"]')
    .getByRole('group', { name: 'Quick document actions' });
  await expect(joinedIcons.getByRole('button', { name: 'Copy document' })).toHaveAttribute('data-vf-icon-only', '');
  await group.locator('iframe[title="React Vertical joined actions example"]').scrollIntoViewIfNeeded();
  const vertical = group.frameLocator('iframe[title="React Vertical joined actions example"]');
  await expect(vertical.getByRole('group', { name: 'View actions' })).toHaveAttribute('data-vf-button-group-orientation', 'vertical');
  await group.locator('iframe[title="React Joined toggle buttons example"]').scrollIntoViewIfNeeded();
  const formatting = group.frameLocator('iframe[title="React Joined toggle buttons example"]');
  const formatGroup = formatting.getByRole('group', { name: 'Text formatting' });
  await expect(formatGroup).toHaveAttribute('data-vf-button-group', '');
  await expect(formatGroup.locator('[data-vf-toggle-button]')).toHaveCount(4);
  const boldFormat = formatGroup.getByRole('button', { name: 'Bold', exact: true });
  const italicFormat = formatGroup.getByRole('button', { name: 'Italic', exact: true });
  await expect(italicFormat).toHaveCSS('margin-inline-start', '-1px');
  await expect(boldFormat).toHaveAttribute('aria-pressed', 'true');
  await boldFormat.focus();
  await boldFormat.press('Tab');
  await expect(italicFormat).toBeFocused();
  await italicFormat.press('Space');
  await expect(boldFormat).toHaveAttribute('aria-pressed', 'true');
  await expect(italicFormat).toHaveAttribute('aria-pressed', 'true');
  const formatted = formatting.locator('[data-example-preview="formatting"]');
  await expect(formatted).toHaveCSS('font-weight', '700');
  await expect(formatted).toHaveCSS('font-style', 'italic');
  await boldFormat.click();
  await expect(formatted).toHaveCSS('font-weight', '400');
  await expect(formatted).toHaveCSS('font-style', 'italic');

  await group.locator('iframe[title="React Mixed button types example"]').scrollIntoViewIfNeeded();
  const mixed = group.frameLocator('iframe[title="React Mixed button types example"]');
  const mixedGroup = mixed.getByRole('group', { name: 'Article actions' });
  await expect(mixedGroup).toHaveAttribute('data-vf-button-group', '');
  const savedArticle = mixedGroup.getByRole('button', { name: 'Bookmark article' });
  const nextArticle = mixedGroup.getByRole('button', { name: 'Next article' });
  await expect(savedArticle).toHaveAttribute('data-vf-toggle-button', '');
  await expect(nextArticle).not.toHaveAttribute('aria-pressed');
  await savedArticle.click();
  await expect(mixed.getByRole('status')).toHaveText('Bookmarked');
  await nextArticle.click();
  await expect(mixed.locator('[data-example-preview="article"]')).toHaveText('Accessible interactions');
  await expect(savedArticle).toHaveAttribute('aria-pressed', 'false');
  await nextArticle.click();
  await nextArticle.click();
  await expect(mixed.locator('[data-example-preview="article"]')).toHaveText('Design tokens');
  await expect(savedArticle).toHaveAttribute('aria-pressed', 'true');
  await expect(group.getByRole('link', { name: /Button Group API/ })).toHaveCount(0);

  await group.getByRole('link', { name: 'ToggleButton', exact: true }).click();
  const toggleGuide = page.locator('[data-vf-docs-react-toggle]');
  await expect(toggleGuide.locator('[data-vf-docs-studio-example]')).toHaveCount(7);
  await toggleGuide.getByRole('tab', { name: 'Examples', exact: true }).click();
  await toggleGuide.locator('#react-toggle-icon-only-toggles > summary').click();
  await toggleGuide.locator('iframe[title="React ToggleButton icon-only example"]').scrollIntoViewIfNeeded();
  const toggle = toggleGuide.frameLocator('iframe[title="React ToggleButton icon-only example"]');
  const iconToggle = toggle.getByRole('button', { name: 'Bookmark article', exact: true });
  await expect(iconToggle).toHaveAttribute('data-vf-icon-only', '');
  await expect(iconToggle).toHaveAttribute('aria-pressed', 'false');
  const iconToggleSize = await iconToggle.evaluate(el => {
    const box = el.getBoundingClientRect();
    return { width: box.width, height: box.height };
  });
  expect(iconToggleSize).toEqual({ width: 40, height: 40 });
  await iconToggle.click();
  await expect(iconToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(iconToggle.locator('svg')).toHaveAttribute('data-vf-variant', 'filled');
  await expect(toggle.getByRole('status')).toHaveText('Bookmarked');
  await toggle.getByRole('button', { name: 'Favorite article' }).click();
  await expect(toggle.getByRole('status')).toHaveText('Bookmarked · Favorited');
  await expect(toggle.getByRole('button', { name: 'Pin article' })).toHaveAttribute('aria-pressed', 'false');
  await expect(iconToggle).toHaveAttribute('aria-pressed', 'true');

  await page.goto('/next/react/components/button/');
  await page.getByRole('tab', { name: 'Examples', exact: true }).click();
  await page.locator('#react-button-accessible-icon-actions > summary').click();
  await page.locator('iframe[title="React Icon buttons example"]').scrollIntoViewIfNeeded();
  const icons = page.frameLocator('iframe[title="React Icon buttons example"]');
  await expect(icons.getByRole('button', { name: 'Save bookmark', exact: true })).toHaveCount(2);
  const iconOnly = icons.getByRole('button', { name: 'Save bookmark', exact: true }).first();
  await expect(iconOnly).toHaveAttribute('data-vf-icon-only', '');
  const dimensions = await iconOnly.evaluate(element => {
    const box = element.getBoundingClientRect();
    return { width: box.width, height: box.height };
  });
  expect(dimensions).toEqual({ width: 40, height: 40 });
  await iconOnly.click();
  await expect(icons.getByRole('status')).toHaveText('Last action: Save bookmark');
  await expect(icons.getByRole('button', { name: 'Search' })).toHaveAttribute('data-vf-size', 'sm');
  await expect(icons.getByRole('button', { name: 'Saving bookmark' })).toHaveAttribute('aria-busy', 'true');

  await page.locator('#react-button-density-and-target-sizing > summary').click();
  await page.locator('iframe[title="React Density example"]').scrollIntoViewIfNeeded();
  const density = page.frameLocator('iframe[title="React Density example"]');
  await density.getByRole('combobox', { name: 'Density' }).selectOption('compact');
  await expect(density.locator('[data-vf-density="compact"]')).toHaveCount(1);
  for (const [size, height] of [['auto', 32], ['sm', 32], ['md', 40], ['lg', 48]]) {
    const row = density.locator('[data-density-size="' + size + '"]');
    for (const control of [row.getByRole('button', { name: 'Apply' }), row.getByRole('button', { name: 'Pin' }), row.getByRole('textbox'), row.getByRole('combobox')]) {
      await expect(control).toHaveCSS('min-height', height + 'px');
    }
    await expect(row.getByRole('switch')).toHaveCSS('height', height + 'px');
  }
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
  await expect(examples).toHaveCount(8);
  for (const [topic, id] of [['when-to-use','basic'], ['variants','variants'], ['sizes','sizes'],
    ['states-and-async-work','states'], ['accessible-icon-actions','icons'], ['forms','forms'],
    ['density-and-target-sizing','density'], ['floating-action-button','fab']]) {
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
  await page.screenshot({ path: testInfo.outputPath('button-compact-desktop.png'), fullPage: true });
  await page.goto('/next/react/components/button/#react-button-example-icons');
  await expect(tabs.getByRole('tab', { name: 'Examples' })).toHaveAttribute('aria-selected', 'true');
  await expect(guide.locator('#react-button-accessible-icon-actions')).toHaveAttribute('open', '');
  await expect(guide.locator('#react-button-example-icons iframe')).toBeVisible();
  await page.setViewportSize({ width: 375, height: 900 });
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: testInfo.outputPath('button-compact-examples-mobile.png') });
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

test('React ToggleButton has an independent native pressed-state guide and source-backed API', async ({ page }) => {
  await page.goto('/next/react/components/toggle-button/');
  const guide = page.locator('[data-vf-docs-react-toggle]');
  await expect(guide).toBeVisible();
  await expect(guide.getByRole('tablist', { name: 'Playground sections' })).toBeVisible();
  await guide.getByRole('tab', { name: 'Examples', exact: true }).click();
  const pressed = guide.locator('#react-toggle-native-semantics-and-behavior');
  await pressed.locator(':scope > summary').click();
  await expect(pressed.locator(':scope > summary')).toHaveText('Pressed state');
  await expect(pressed.locator('[data-vf-docs-studio-example]')).toHaveCount(1);
  const frame = page.frameLocator('iframe[title="React ToggleButton pressed-state example"]');
  const bold = frame.getByRole('button', { name: 'Bold', exact: true });
  const preview = frame.locator('[data-example-preview="bold"]');
  await expect(bold).toHaveAttribute('aria-pressed', 'false');
  await expect(bold).toHaveAttribute('data-vf-icon-only', '');
  await expect(bold.locator('svg')).toHaveAttribute('data-vf-icon-name', 'bold');
  await expect(preview).toHaveCSS('font-weight', '400');
  await bold.click();
  await expect(bold).toHaveAttribute('aria-pressed', 'true');
  await expect(preview).toHaveCSS('font-weight', '700');
  await bold.press('Space');
  await expect(bold).toHaveAttribute('aria-pressed', 'false');
  await expect(preview).toHaveCSS('font-weight', '400');

  await guide.locator('#react-toggle-controlled-and-uncontrolled-state > summary').click();
  const controlled = guide.locator('#react-toggle-controlled-and-uncontrolled-state').frameLocator('iframe');
  const controlledBold = controlled.getByRole('button', { name: 'Bold', exact: true });
  const cell = controlled.locator('[data-example-preview="cell"]');
  await expect(controlledBold).toHaveAttribute('aria-pressed', 'true');
  await expect(cell).toHaveCSS('font-weight', '700');
  await controlled.getByRole('button', { name: 'Select A2' }).click();
  await expect(controlledBold).toHaveAttribute('aria-pressed', 'false');
  await expect(cell).toHaveText('A2: Expenses');
  await controlledBold.click();
  await expect(cell).toHaveCSS('font-weight', '700');
  await controlled.getByRole('button', { name: 'Italic' }).click();
  await controlled.getByRole('button', { name: 'Reset bold' }).click();
  await expect(controlledBold).toHaveAttribute('aria-pressed', 'false');
  await expect(cell).toHaveCSS('font-weight', '400');
  await expect(controlled.locator('[data-example-preview="uncontrolled"]')).toHaveCSS('font-style', 'italic');
  await controlled.getByRole('button', { name: 'Select A1' }).click();
  await expect(controlledBold).toHaveAttribute('aria-pressed', 'true');
  await expect(cell).toHaveCSS('font-weight', '700');

  await guide.locator('#react-toggle-pressed-and-disabled-states > summary').click();
  const states = guide.locator('#react-toggle-pressed-and-disabled-states').frameLocator('iframe');
  for (const [name, pressed, disabled] of [
    ['Bookmark Report', false, false], ['Bookmark Notes', true, false],
    ['Bookmark Invoice', false, true], ['Bookmark Draft', true, true],
  ]) {
    const button = states.getByRole('button', { name, exact: true });
    await expect(button).toHaveAttribute('data-vf-icon-only', '');
    await expect(button).toHaveAttribute('aria-pressed', String(pressed));
    if (disabled) await expect(button).toBeDisabled();
    else await expect(button).toBeEnabled();
  }
  await states.getByRole('button', { name: 'Bookmark Report', exact: true }).click();
  await expect(states.getByText('Report — Saved', { exact: true })).toBeVisible();
  await expect(states.getByText('Draft — Saved (read-only)', { exact: true })).toBeVisible();
  await guide.locator('#react-toggle-sizing-and-styling > summary').click();
  const sizes = guide.locator('#react-toggle-sizing-and-styling').frameLocator('iframe');
  for (const size of ['sm', 'md', 'lg']) {
    const icon = sizes.getByRole('button', { name: 'Bookmark icon (' + size + ')', exact: true });
    const labelled = sizes.getByRole('button', { name: 'Bookmark (' + size + ')', exact: true });
    await expect(icon).toHaveAttribute('data-vf-size', size);
    await expect(icon).toHaveAttribute('data-vf-icon-only', '');
    await expect(labelled).toHaveAttribute('data-vf-size', size);
    await expect(labelled).not.toHaveAttribute('data-vf-icon-only', '');
    await expect(labelled).toHaveText('Bookmark');
  }
  await sizes.getByRole('button', { name: 'Bookmark icon (lg)', exact: true }).click();
  await expect(sizes.getByRole('button', { name: 'Bookmark icon (lg)', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(sizes.getByRole('button', { name: 'Bookmark (sm)', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await guide.locator('#react-toggle-icon-with-text > summary').click();
  const wrap = guide.locator('#react-toggle-icon-with-text').frameLocator('iframe');
  const wrapToggle = wrap.getByRole('button', { name: 'Wrap text' });
  await expect(wrapToggle).not.toHaveAttribute('data-vf-icon-only', '');
  await expect(wrapToggle.locator('svg')).toHaveAttribute('data-vf-icon-name', 'wrap-text');
  await expect(wrap.locator('[data-example-preview="wrap"]')).toHaveCSS('white-space', 'nowrap');
  await wrapToggle.click();
  await expect(wrap.locator('[data-example-preview="wrap"]')).toHaveCSS('white-space', 'normal');
  await guide.locator('#react-toggle-text-only-toggles > summary').click();
  const projects = guide.locator('#react-toggle-text-only-toggles').frameLocator('iframe');
  const archived = projects.getByRole('button', { name: 'Show archived' });
  await expect(archived).not.toHaveAttribute('data-vf-icon-only', '');
  await expect(projects.getByRole('listitem')).toHaveCount(2);
  await archived.click();
  await expect(projects.getByRole('listitem')).toHaveCount(3);
  await expect(projects.getByText('2025 campaign (archived)')).toBeVisible();
  await archived.click();
  await expect(projects.getByRole('listitem')).toHaveCount(2);
  await page.goto('/next/react/api/components/toggle-button/');
  await expect(page.locator('[data-vf-docs-react-api="toggle-button"]')).toContainText('ToggleButtonProps');
  await expect(page.locator('[data-vf-docs-react-api="toggle-button"]')).toContainText("size?: 'sm' | 'md' | 'lg'");
});

test('React ToggleGroup guide teaches its actual independent-tab-stop selection contract', async ({ page }) => {
  await page.goto('/next/react/components/toggle-button/');
  await page.locator('[data-vf-docs-react-toggle]').getByRole('tab', { name: 'Usage', exact: true }).click();
  await page.locator('[data-vf-docs-react-toggle]').getByRole('link', { name: 'ToggleGroup', exact: true }).click();
  const guide = page.locator('[data-vf-docs-react-toggle-group]');
  await expect(guide.getByRole('heading', { level: 1, name: 'ToggleGroup' })).toBeVisible();
  await expect(guide.locator('[data-vf-docs-studio-example]')).toHaveCount(4);
  await guide.getByRole('tab', { name: 'Examples', exact: true }).click();
  for (const [heading, id] of [['exclusive-selection', 'basic'], ['multiple-selection', 'multiple'], ['icon-only-choices', 'icons'], ['required-selection', 'required']]) {
    await guide.locator('#react-toggle-group-' + heading + ' > summary').click();
    await expect(guide.locator('#react-toggle-group-' + heading + ' [data-vf-docs-studio-example="toggle-group/' + id + '"]')).toHaveCount(1);
  }
  const single = guide.locator('[data-vf-docs-studio-example="toggle-group/basic"]').frameLocator('iframe');
  const day = single.getByRole('button', { name: 'Day', exact: true });
  const week = single.getByRole('button', { name: 'Week', exact: true });
  await expect(day).toHaveAttribute('aria-pressed', 'true');
  await expect(day).not.toHaveAttribute('data-vf-icon-only', '');
  await expect(single.getByText('Design review · Today', { exact: true })).toBeVisible();
  await day.focus();
  await day.press('Tab');
  await expect(week).toBeFocused();
  await week.press('Space');
  await expect(week).toHaveAttribute('aria-pressed', 'true');
  await expect(day).toHaveAttribute('aria-pressed', 'false');
  await expect(single.getByText('Release planning · 3 days ago', { exact: true })).toBeVisible();
  await expect(single.getByRole('listitem')).toHaveCount(2);
  await week.click();
  await expect(week).toHaveAttribute('aria-pressed', 'false');
  await expect(single.getByRole('status')).toHaveText('All activity');
  await expect(single.getByRole('listitem')).toHaveCount(4);

  const multiple = guide.locator('[data-vf-docs-studio-example="toggle-group/multiple"]').frameLocator('iframe');
  const design = multiple.getByRole('button', { name: 'Design', exact: true });
  const engineering = multiple.getByRole('button', { name: 'Engineering', exact: true });
  await expect(design).toHaveAttribute('aria-pressed', 'true');
  await expect(design).not.toHaveAttribute('data-vf-icon-only', '');
  await expect(multiple.getByRole('listitem')).toHaveCount(1);
  await engineering.click();
  await expect(design).toHaveAttribute('aria-pressed', 'true');
  await expect(engineering).toHaveAttribute('aria-pressed', 'true');
  await expect(multiple.getByRole('listitem')).toHaveCount(2);
  await expect(multiple.getByText('Fix keyboard navigation', { exact: true })).toBeVisible();
  await design.click();
  await expect(engineering).toHaveAttribute('aria-pressed', 'true');
  await expect(multiple.getByRole('listitem')).toHaveCount(1);
  await engineering.click();
  await expect(multiple.getByRole('status')).toHaveText('All teams');
  await expect(multiple.getByRole('listitem')).toHaveCount(3);

  const icons = guide.locator('[data-vf-docs-studio-example="toggle-group/icons"]').frameLocator('iframe');
  await expect(icons.locator('[data-example-preview="view"]')).toHaveAttribute('data-vf-flow', '');
  await icons.getByRole('button', { name: 'Grid view' }).click();
  await expect(icons.getByRole('button', { name: 'Grid view' })).toHaveAttribute('aria-pressed', 'true');
  await expect(icons.getByRole('button', { name: 'Grid view' })).toHaveAttribute('data-vf-icon-only', '');
  await expect(icons.locator('[data-example-preview="view"]')).toHaveAttribute('data-vf-auto-grid', '');
  await expect(icons.locator('[data-example-preview="view"]')).toHaveCSS('display', 'grid');
  const required = guide.locator('[data-vf-docs-studio-example="toggle-group/required"]').frameLocator('iframe');
  const requiredLeft = required.getByRole('button', { name: 'Align left', exact: true });
  const requiredRight = required.getByRole('button', { name: 'Align right', exact: true });
  await expect(requiredLeft).toHaveAttribute('data-vf-icon-only', '');
  await requiredLeft.click();
  await expect(requiredLeft).toHaveAttribute('aria-pressed', 'true');
  await requiredRight.click();
  await expect(requiredRight).toHaveAttribute('aria-pressed', 'true');
  await expect(required.locator('[data-example-preview="alignment"]')).toHaveCSS('text-align', 'right');
  await requiredRight.click();
  await expect(requiredRight).toHaveAttribute('aria-pressed', 'true');
  await expect(required.getByRole('status')).toHaveText('Alignment: right');
  await guide.getByRole('tab', { name: 'API', exact: true }).click();
  await guide.getByRole('link', { name: 'ToggleGroup public React API' }).click();
  await expect(page.locator('[data-vf-docs-react-api="toggle-group"]')).toContainText('ToggleGroupRootProps');
  await expect(page.locator('[data-vf-docs-react-api="toggle-group"]')).toContainText('ToggleGroupItemProps');
});

test('React Divider renders visible horizontal and vertical lines with no extra semantics', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto('/next/react/components/divider/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  await expect(page.getByRole('heading', { level: 1, name: 'Divider' })).toBeVisible();
  const guide = page.locator('[data-vf-docs-react-divider]');
  await expect(page.getByRole('navigation', { name: 'Divider examples' }).getByRole('link')).toHaveCount(5);
  await expect(guide.getByRole('heading', { name: 'Horizontal and vertical' })).toBeVisible();
  const basic = guide.locator('[data-vf-docs-react-divider-example="divider/basic"]');
  await basic.locator('iframe').scrollIntoViewIfNeeded();
  const hline = basic.locator('iframe').contentFrame().locator('[data-vf-divider]');
  await expect(hline).toHaveAttribute('data-vf-divider-orientation', 'horizontal');
  await expect(hline).toHaveAttribute('aria-hidden', 'true');
  const horizontal = await hline.boundingBox();
  expect(horizontal.width).toBeGreaterThan(100);
  expect(horizontal.height).toBeGreaterThanOrEqual(1);
  expect(horizontal.height).toBeLessThanOrEqual(2);
  await expect(basic.locator('iframe').contentFrame().getByRole('separator')).toHaveCount(0);

  const verticalExample = guide.locator('[data-vf-docs-react-divider-example="divider/vertical"]');
  await verticalExample.locator('iframe').scrollIntoViewIfNeeded();
  const vline = verticalExample.locator('iframe').contentFrame().locator('[data-vf-divider]');
  await expect(vline).toHaveAttribute('data-vf-divider-orientation', 'vertical');
  await expect(vline).toHaveAttribute('aria-hidden', 'true');
  const vertical = await vline.boundingBox();
  expect(vertical.width).toBeGreaterThanOrEqual(1);
  expect(vertical.width).toBeLessThanOrEqual(2);
  expect(vertical.height).toBeGreaterThan(10);
  await expect(verticalExample.locator('iframe').contentFrame().getByRole('separator')).toHaveCount(0);
  await verticalExample.getByText('View React TSX source').click();
  await expect(verticalExample.locator('pre code')).toContainText('orientation="vertical"');

  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('vertical divider');
  await expect(page.locator('[data-vf-docs-react-results]').getByRole('link', { name: 'Divider', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Divider API' }).click();
  await expect(page).toHaveURL(/\/next\/react\/api\/components\/divider\/$/);
  await expect(page.locator('[data-vf-docs-react-api="divider"]')).toContainText('@vyrnforge/react/divider');
  await expect(page.locator('[data-vf-docs-react-api="divider"] section[aria-labelledby="react-divider-api-types"] pre code')).toContainText('export type DividerOrientation');
  await expect(page.locator('[data-vf-docs-react-api="divider"] section[aria-labelledby="react-divider-api-types"] pre code')).toContainText('export interface DividerProps');
  expect(errors).toEqual([]);
});

test('React Divider supports readable labels aligned in either orientation', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto('/next/react/components/divider/');
  const guide = page.locator('[data-vf-docs-react-divider]');
  await expect(guide.getByRole('heading', { name: 'Text and alignment' })).toBeVisible();
  for (const [slug, orientation] of [
    ['labeled-horizontal', 'horizontal'],
    ['labeled-vertical', 'vertical'],
  ]) {
    const example = guide.locator('[data-vf-docs-react-divider-example="divider/' + slug + '"]');
    await example.locator('iframe').scrollIntoViewIfNeeded();
    const frame = example.locator('iframe').contentFrame();
    await expect(frame.locator('[data-vf-divider-labeled]')).toHaveCount(3);
    for (const align of ['start', 'center', 'end']) {
      const line = frame.locator('[data-vf-divider-align="' + align + '"]');
      await expect(line).toHaveAttribute('data-vf-divider-orientation', orientation);
      await expect(line).not.toHaveAttribute('aria-hidden');
      await expect(line).not.toHaveAttribute('role');
      const label = line.locator('[data-vf-divider-label]');
      await expect(label).toBeVisible();
      await expect(label).toHaveText(align === 'start' ? 'Start' : align === 'center' ? 'OR' : 'End');
      if (orientation === 'vertical') await expect(label).toHaveCSS('writing-mode', 'vertical-rl');
    }
    await expect(frame.getByRole('separator')).toHaveCount(0);
    await example.getByText('View React TSX source').click();
    await expect(example.locator('pre code')).toContainText('textAlign="start"');
    await expect(example.locator('pre code')).toContainText('textAlign="end"');
  }
  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('divider text alignment');
  await expect(page.locator('[data-vf-docs-react-results]').getByRole('link', { name: 'Divider', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Divider API' }).click();
  const api = page.locator('[data-vf-docs-react-api="divider"]');
  await expect(api.locator('section[aria-labelledby="react-divider-api-types"] pre code')).toContainText('export type DividerTextAlign');
  await expect(api.locator('section[aria-labelledby="react-divider-api-types"] pre code')).toContainText('children?: string | number');
  expect(errors).toEqual([]);
});

test('React Divider examples demonstrate configurable vertical text direction', async ({ page }) => {
  await page.goto('/next/react/components/divider/');
  const guide = page.locator('[data-vf-docs-react-divider]');
  await expect(guide.getByRole('heading', { name: 'Vertical label direction' })).toBeVisible();
  const example = guide.locator('[data-vf-docs-react-divider-example="divider/text-direction"]');
  await example.locator('iframe').scrollIntoViewIfNeeded();
  const frame = example.locator('iframe').contentFrame();
  await expect(frame.locator('[data-vf-divider-labeled]')).toHaveCount(3);
  for (const [index, text, direction, writingMode] of [
    [0, 'OR', 'horizontal', 'horizontal-tb'],
    [1, 'Next', null, 'vertical-rl'],
    [2, 'Previous', 'bottom-to-top', 'vertical-rl'],
  ]) {
    const line = frame.locator('[data-vf-divider-labeled]').nth(index);
    await expect(line).toHaveAttribute('data-vf-divider-orientation', 'vertical');
    if (direction) {
      await expect(line).toHaveAttribute('data-vf-divider-text-direction', direction);
    } else {
      await expect(line).not.toHaveAttribute('data-vf-divider-text-direction');
    }
    await expect(line).not.toHaveAttribute('aria-hidden');
    const label = line.locator('[data-vf-divider-label]');
    await expect(label).toHaveText(text);
    await expect(label).toHaveCSS('writing-mode', writingMode);
    await expect(label).toBeVisible();
  }
  await expect(frame.locator('[data-vf-divider-labeled]').nth(2)
    .locator('[data-vf-divider-label]')).toHaveCSS('transform', 'matrix(-1, 0, 0, -1, 0, 0)');
  await expect(frame.getByRole('separator')).toHaveCount(0);
  await example.getByText('View React TSX source').click();
  await expect(example.locator('pre code')).toContainText('textDirection="horizontal"');
  await expect(example.locator('pre code')).toContainText('textDirection="bottom-to-top"');

  await page.getByRole('navigation', { name: 'Documentation' })
    .getByRole('link', { name: 'Divider API' }).click();
  const source = page.locator('[data-vf-docs-react-api="divider"] section[aria-labelledby="react-divider-api-types"] pre code');
  await expect(source).toContainText('export type DividerTextDirection');
  await expect(source).toContainText('textDirection?: DividerTextDirection');
});

test('Divider works in dark theme, forced colors, narrow RTL layout and SSR without JS', async ({ page, browser }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/next/react/components/divider/');
  await page.getByLabel('Theme', { exact: true }).selectOption('dark');
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(page.getByRole('heading', { level: 1, name: 'Divider' })).toBeVisible();
  const widths = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  expect(widths.content).toBeLessThanOrEqual(widths.viewport + 1);
  await expectNoAxeViolations(page, { tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] });

  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const noJs = await context.newPage();
    await noJs.goto('/next/react/components/divider/');
    await expect(noJs.getByRole('heading', { level: 1, name: 'Divider' })).toBeVisible();
    await expect(noJs.locator('[data-vf-docs-react-divider-example]')).toHaveCount(5);
    await noJs.getByRole('navigation', { name: 'Documentation framework' })
      .getByRole('link', { name: 'Native Web' }).click();
    await expect(noJs).toHaveURL(/\/next\/native-web\/components\/divider\/$/);
  } finally { await context.close(); }
});

test('React Layout lives under Layout & Structure and runs checked-in React JSX demos', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto('/next/react/components/layout/');
  await expect(page.getByRole('heading', { level: 1, name: 'Layout: Flow & AutoGrid' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  const nav = page.getByRole('navigation', { name: 'Documentation' });
  await expect(nav.getByText('Layout & Structure', { exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Layout', exact: true })).toHaveAttribute('aria-current', 'page');
  const layoutGuide = page.locator('[data-vf-docs-react-layout]');
  await expect(layoutGuide.getByRole('heading', { name: 'React tokens' })).toBeVisible();
  await expect(layoutGuide).toContainText("autoGrid: { minItemSize: '18rem' }");
  await layoutGuide.getByText('Accessibility standards', { exact: true }).click();
  const accessibility = layoutGuide.locator('[data-vf-docs-accessibility]');
  await expect(accessibility).toContainText('Accessibility still needs review.');
  await accessibility.locator('summary').click();
  const mappedCriteria = accessibility.getByRole('list', { name: 'WCAG requirements' });
  await expect(mappedCriteria.getByRole('link')).toHaveCount(6);
  for (const [id, label, slug] of [
    ['1.3.2', 'Meaningful Sequence', 'meaningful-sequence'],
    ['1.4.10', 'Reflow', 'reflow'],
  ]) {
    await expect(mappedCriteria.getByRole('link', { name: `${id} ${label}`, exact: true }))
      .toHaveAttribute('href', `https://www.w3.org/WAI/WCAG22/Understanding/${slug}`);
  }
  await expect(page.locator('[data-vf-docs-react-layout] section[aria-labelledby="react-layout-setup"] pre code'))
    .toContainText("import { Flow, AutoGrid } from '@vyrnforge/react/layout';");

  for (const id of ['basic', 'flow-block', 'flow-inline', 'flow-wrap', 'auto-grid', 'semantic-groups', 'dividers']) {
    const demo = page.locator('[data-vf-docs-react-layout-example="layout/' + id + '"]');
    await expect(demo).toHaveCount(1);
    const iframe = demo.locator('iframe');
    await iframe.scrollIntoViewIfNeeded();
    const frame = iframe.contentFrame();
    await expect(frame.locator('#root > *').first()).toBeVisible();
    await demo.getByText('View React TSX source').click();
    await expect(demo.locator('pre code')).toContainText("from '@vyrnforge/react/layout'");
    await expect(demo.locator('pre code')).toContainText(/<Flow|<AutoGrid/);
  }
  await expect(page.frameLocator('iframe[title="React Intrinsic semantic list example"]')
    .locator('[data-vf-auto-grid]')).toHaveCSS('display', 'grid');
  await expect(page.frameLocator('iframe[title="React Wrapped RTL metadata example"]')
    .locator('[dir="rtl"][data-vf-flow]')).toHaveCSS('flex-wrap', 'wrap');
  const radios = page.frameLocator('iframe[title="React Native radio group with Flow spacing example"]');
  await radios.getByRole('radio', { name: 'Weekly' }).check();
  await expect(radios.getByRole('radio', { name: 'Weekly' })).toBeChecked();
  await expect(radios.getByRole('radio', { name: 'Daily' })).not.toBeChecked();

  await expect(layoutGuide.getByRole('heading', { name: 'Dividers and thematic breaks' })).toBeVisible();
  await expect(layoutGuide.getByRole('heading', { name: 'Native separators in JSX' })).toBeVisible();
  const dividers = page.frameLocator('iframe[title="React Native thematic break example"]');
  await expect(dividers.getByRole('separator')).toHaveCount(1);
  await expect(dividers.locator('hr')).toHaveCount(1);
  await expect(dividers.locator('hr')).not.toHaveAttribute('tabindex');

  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('autogrid');
  await expect(page.locator('[data-vf-docs-react-results]').getByRole('link', { name: 'Layout', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('separator');
  await expect(page.locator('[data-vf-docs-react-results]').getByRole('link', { name: 'Layout', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.locator('[data-vf-docs-react-results]')).toBeHidden();
  await page.getByRole('navigation', { name: 'On this page' })
    .getByRole('link', { name: 'Usage guidelines' }).click();
  await expect(page).toHaveURL(/#react-layout-guidelines$/);
  await expect(layoutGuide.getByRole('heading', { name: 'AutoGrid: intrinsic equal tracks' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('react-layout-wide.png'), fullPage: true });
  expect(errors).toEqual([]);
});

test('React Layout at 320px / 200% text is readable in RTL, dark theme and forced colors', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/next/react/components/layout/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  await page.getByLabel('Theme', { exact: true }).selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-vf-theme', 'dark');
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; document.documentElement.dir = 'rtl'; });
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(page.getByRole('heading', { level: 1, name: 'Layout: Flow & AutoGrid' })).toBeVisible();
  const width = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, viewport: document.documentElement.clientWidth }));
  expect(width.content).toBeLessThanOrEqual(width.viewport + 1);
  const menu = page.getByRole('button', { name: 'Menu' });
  await menu.click();
  await expect(page.getByRole('navigation', { name: 'Documentation' })
    .getByRole('link', { name: 'Layout', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  // The real embedded example must honor the same OS palette, not merely the outer shell.
  const frame = page.locator('iframe[title="React Page layout example"]');
  await frame.scrollIntoViewIfNeeded();
  const primary = frame.contentFrame().getByRole('button', { name: 'Edit profile' });
  await expect(primary).toHaveCSS('transition-duration', '0s');
  const systemColors = await primary.evaluate((element) => {
    const reference = element.ownerDocument.createElement('span');
    reference.style.cssText = 'color:ButtonText;background:ButtonFace;forced-color-adjust:none';
    element.ownerDocument.body.append(reference);
    const expected = { color: getComputedStyle(reference).color, background: getComputedStyle(reference).backgroundColor };
    reference.remove();
    const actual = getComputedStyle(element);
    return { expected, actual: { color: actual.color, background: actual.backgroundColor } };
  });
  expect(systemColors.actual).toEqual(systemColors.expected);
  await page.screenshot({ path: testInfo.outputPath('react-layout-320-rtl-forced-colors.png'), fullPage: true });
  await expectNoAxeViolations(page, { tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] });
});

test('Native Layout framework selector preserves the React Layout route; SSR works without scripts', async ({ page, browser }) => {
  await page.goto('/next/native-web/components/layout/');
  await page.getByRole('combobox', { name: 'Framework' }).selectOption({ label: 'React (pilot)' });
  await expect(page).toHaveURL(/\/next\/react\/components\/layout\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Layout: Flow & AutoGrid' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Documentation framework' }).getByRole('link', { name: 'Native Web' }).click();
  await expect(page).toHaveURL(/\/next\/native-web\/components\/layout\/$/);

  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const noJs = await context.newPage();
    await noJs.goto('/next/react/components/layout/');
    await expect(noJs.getByRole('heading', { level: 1, name: 'Layout: Flow & AutoGrid' })).toBeVisible();
    await expect(noJs.getByRole('navigation', { name: 'Documentation' })
      .getByRole('link', { name: 'Layout', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(noJs.locator('html')).not.toHaveAttribute('data-vf-react-hydrated', 'true');
    await noJs.getByText('View React TSX source').first().click();
    await expect(noJs.locator('[data-vf-docs-react-layout-example] pre code').first()).toContainText('<Flow');
  } finally {
    await context.close();
  }
});

test('React Layout API reference exposes actual package entrypoint and typed props', async ({ page }) => {
  await page.goto('/next/react/api/components/layout/');
  await expect(page.getByRole('heading', { level: 1, name: 'Flow & AutoGrid API' })).toBeVisible();
  await expect(page.locator('[data-vf-docs-react-api="layout"]')).toContainText('@vyrnforge/react/layout');
  const types = page.locator('[data-vf-docs-react-api="layout"] pre code').first();
  await expect(types).toContainText('export type FlowProps');
  await expect(types).toContainText('export type AutoGridProps');
  await expect(types).toContainText('LayoutGap');
  await expect(page.getByRole('navigation', { name: 'Documentation' })
    .getByRole('link', { name: 'Layout API' })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('link', { name: 'View Layout examples' }).click();
  await expect(page).toHaveURL(/\/next\/react\/components\/layout\/$/);
});

test('React Text, Code and Kbd guides run checked-in JSX and link real public API sources', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  for (const [id, label, selectors] of [
    ['text', 'Text', { css: '[data-vf-text]', source: '<Text' }],
    ['code', 'Code', { css: '[data-vf-code]', source: '<Code' }],
    ['kbd', 'Kbd', { css: '[data-vf-kbd]', source: '<Kbd' }],
  ]) {
    await page.goto('/next/react/components/' + id + '/');
    await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
    const guide = page.locator('[data-vf-docs-react-typography="' + id + '"]');
    await expect(guide.getByRole('heading', { level: 1, name: label })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Documentation' })
      .getByRole('link', { name: label, exact: true })).toHaveAttribute('aria-current', 'page');
    const standards = guide.getByText('Accessibility standards', { exact: true });
    await standards.click();
    await expect(guide.locator('[data-vf-docs-accessibility]')).toBeVisible();
    await standards.click();
    await expect(guide).toContainText('Get started');
    const iframe = guide.locator('iframe[title="React ' + label + ' example"]');
    await iframe.scrollIntoViewIfNeeded();
    const frame = iframe.contentFrame();
    await expect(frame.locator('#root ' + selectors.css).first()).toBeVisible();
    if (id === 'text') {
      await expect(frame.getByRole('heading', { name: 'Typography foundation', level: 2 })).toBeVisible();
    } else if (id === 'code') {
      await expect(frame.locator('[data-vf-code-block] code')).toContainText('pnpm exec vitest run');
      await expect(frame.locator('[data-vf-code]').first()).toContainText('pnpm test');
    } else {
      await expect(frame.locator('kbd')).toHaveCount(2);
      await expect(frame.locator('kbd').first()).toHaveText('Ctrl');
    }
    await guide.getByText('View React TSX source').first().click();
    await expect(guide.locator('.vf-docs-source-disclosure pre code').first()).toContainText(
      "from '@vyrnforge/react/" + id + "'");
    await expect(guide.locator('.vf-docs-source-disclosure pre code').first()).toContainText(selectors.source);
    await guide.getByRole('link', { name: 'View ' + label + ' public React API' }).click();
    await expect(page).toHaveURL(new RegExp('/next/react/api/components/' + id + '/$'));
    const api = page.locator('[data-vf-docs-react-api="' + id + '"]');
    await expect(api.getByRole('heading', { level: 1, name: label + ' API' })).toBeVisible();
    await expect(api).toContainText('@vyrnforge/react/' + id);
    await expect(api.locator('pre code').first()).toContainText('export ');
    await expect(page.getByRole('navigation', { name: 'Documentation' })
      .getByRole('link', { name: label + ' API' })).toHaveAttribute('aria-current', 'page');
  }
  expect(errors).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath('react-kbd-api-wide.png'), fullPage: true,
  });
});

test('React Typography routes preserve SSR with no client JavaScript and framework context', async ({ page, browser }) => {
  await page.goto('/next/native-web/components/text/');
  await page.getByRole('combobox', { name: 'Framework' }).selectOption({ label: 'React (pilot)' });
  await expect(page).toHaveURL(/\/next\/react\/components\/text\/$/);
  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('keyboard');
  await page.getByRole('button', { name: 'Clear search' }).click();
  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('kbd');
  await expect(page.locator('[data-vf-docs-react-results]')
    .getByRole('link', { name: 'Kbd', exact: true })).toBeVisible();
  await page.locator('[data-vf-docs-react-results]')
    .getByRole('link', { name: 'Kbd', exact: true }).click();
  await expect(page).toHaveURL(/\/next\/react\/components\/kbd\/$/);

  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const noJs = await context.newPage();
    for (const id of ['text', 'code', 'kbd']) {
      await noJs.goto('/next/react/components/' + id + '/');
      await expect(noJs.locator('[data-vf-docs-react-typography="' + id + '"]')).toBeVisible();
      await expect(noJs.locator('html')).not.toHaveAttribute('data-vf-react-hydrated', 'true');
      await noJs.getByText('View React TSX source').first().click();
      await expect(noJs.locator('.vf-docs-source-disclosure pre code').first()).toContainText(
        "'@vyrnforge/react/" + id + "'");
      await noJs.getByRole('link', { name: /public React API/ }).click();
      await expect(noJs).toHaveURL(new RegExp('/api/components/' + id + '/$'));
      await expect(noJs.locator('[data-vf-docs-react-api="' + id + '"]')).toContainText(
        '@vyrnforge/react/' + id);
    }
  } finally { await context.close(); }
});

test('React Typography remains readable at 320px, 200 percent text, RTL and forced colors', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/next/react/components/text/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  await page.getByLabel('Theme', { exact: true }).selectOption('dark');
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.style.fontSize = '200%';
  });
  const menu = page.getByRole('button', { name: 'Menu' });
  await menu.click();
  await expect(page.getByRole('navigation', { name: 'Documentation' })
    .getByRole('link', { name: 'Text', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  const widths = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(widths.scroll).toBeLessThanOrEqual(widths.client + 1);
  await expectNoAxeViolations(page, { tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] });
  await page.emulateMedia({ forcedColors: 'active' });
  await page.screenshot({ path: testInfo.outputPath('react-text-320-rtl-forced-colors.png'), fullPage: true });
});

test('React Icon uses product-owned SVG examples and public source-backed API', async ({ page, browser }, testInfo) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto('/next/react/components/icon/');
  const guide = page.locator('[data-vf-docs-react-icon]');
  await expect(guide.getByRole('heading', { name: 'Icon', level: 1 })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Documentation' })
    .getByRole('link', { name: 'Icon', exact: true })).toHaveAttribute('aria-current', 'page');
  expect(await guide.locator(':scope > section > h2').allTextContents()).toEqual([
    'Playground', 'Get started', 'Examples', 'Usage guidelines', 'Related components and API',
  ]);
  await expect(page.getByRole('navigation', { name: 'On this page' }).getByRole('link')).toHaveCount(5);
  await expect(guide.getByText('Accessibility standards')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Icon examples' }).getByRole('link')).toHaveCount(8);
  await expect(guide.locator('[data-vf-docs-react-icon-explorer]')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Documentation' })
    .getByRole('link', { name: 'VyrnForge Icons' })).toHaveAttribute('href', '../../icons/');

  const basic = guide.locator('[data-vf-docs-react-icon-example="icon/basic"]');
  await basic.locator('iframe').scrollIntoViewIfNeeded();
  await expect(basic.locator('iframe').contentFrame().getByRole('img', { name: 'Bookmark' })).toBeVisible();

  const variants = guide.locator('[data-vf-docs-react-icon-example="icon/variants"] iframe');
  await variants.scrollIntoViewIfNeeded();
  const variantSvgs = variants.contentFrame().locator('svg[data-vf-icon]');
  await expect(variantSvgs).toHaveCount(4);
  for (const [variant, shape] of [['outlined', 'rounded'], ['outlined', 'sharp'], ['filled', 'rounded'], ['filled', 'sharp']]) {
    await expect(variants.contentFrame().locator(
      'svg[data-vf-variant="' + variant + '"][data-vf-shape="' + shape + '"]')).toHaveAttribute('aria-hidden', 'true');
  }

  const sizes = guide.locator('[data-vf-docs-react-icon-example="icon/sizes"] iframe');
  await sizes.scrollIntoViewIfNeeded();
  await expect(sizes.contentFrame().locator('svg[data-vf-icon]')).toHaveCount(3);
  for (const size of ['sm', 'md', 'lg']) {
    await expect(sizes.contentFrame().locator('svg[data-vf-size="' + size + '"]')).toBeVisible();
  }

  const a11y = guide.locator('[data-vf-docs-react-icon-example="icon/accessibility"] iframe');
  await a11y.scrollIntoViewIfNeeded();
  const a11yFrame = a11y.contentFrame();
  await expect(a11yFrame.getByRole('button', { name: 'Save bookmark' })).toBeVisible();
  await expect(a11yFrame.getByRole('button', { name: 'Save bookmark' })
    .locator('svg')).toHaveAttribute('aria-hidden', 'true');
  await a11yFrame.getByRole('button', { name: 'Save bookmark' }).click();
  await expect(a11yFrame.getByRole('button', { name: 'Remove bookmark' })).toBeVisible();
  await expect(a11yFrame.getByRole('status')).toHaveText('Saved');
  await expect(a11yFrame.getByRole('img', { name: 'Bookmark status' })).toBeVisible();

  const custom = guide.locator('[data-vf-docs-react-icon-example="icon/custom"] iframe');
  await custom.scrollIntoViewIfNeeded();
  await expect(custom.contentFrame().getByRole('img', { name: 'Product mark' }))
    .toHaveAttribute('data-vf-icon-name', 'product-mark');
  await custom.locator('..').getByText('View React TSX source').click();
  await expect(custom.locator('..').locator('pre code')).toContainText("from '@vyrnforge/web/icon'");

  await guide.getByRole('link', { name: 'View Icon public React API' }).click();
  await expect(page).toHaveURL(/\/next\/react\/api\/components\/icon\/$/);
  const api = page.locator('[data-vf-docs-react-api="icon"]');
  await expect(api.locator('pre code')).toContainText('export interface IconProps');
  await expect(api.locator('pre code')).toContainText('label?: string');
  await expect(api).toContainText('@vyrnforge/react/icon');
  await expect(api).toContainText('@vyrnforge/web/styles/icon.css');

  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const noJs = await context.newPage();
    await noJs.goto('/next/react/components/icon/');
    await expect(noJs.locator('[data-vf-docs-react-icon]')).toBeVisible();
    await expect(noJs.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Icon', exact: true }))
      .toHaveAttribute('aria-current', 'page');
  } finally { await context.close(); }
  await page.goto('/next/react/components/icon/');
  await page.setViewportSize({ width: 320, height: 720 });
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.style.fontSize = '200%';
  });
  await page.emulateMedia({ forcedColors: 'active' });
  const width = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(width.scroll).toBeLessThanOrEqual(width.client + 1);
  await expectNoAxeViolations(page, { tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] });
  await page.screenshot({ path: testInfo.outputPath('react-icon-320-rtl-forced-colors.png'), fullPage: false });
  expect(errors).toEqual([]);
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
  await expect(explorer.locator('[data-vf-docs-icon-card]')).toHaveCount(101);
  await expect(explorer.locator('[data-vf-docs-icon-count]')).toHaveText('101 of 101 icons shown');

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

test('All catalog artwork variants have nonempty SVG geometry within the shared 24-unit icon viewBox', async ({ page }) => {
  await page.goto('/next/react/icons/');
  const explorer = page.locator('[data-vf-docs-react-icon-explorer]');
  const elements = explorer.locator('.vf-docs-icon-grid svg[data-vf-icon]');
  await expect(elements).toHaveCount(101);

  for (const variant of ['outlined', 'filled']) {
    await explorer.getByLabel('Variant').selectOption(variant);
    for (const shape of ['rounded', 'sharp']) {
      await explorer.getByLabel('Shape').selectOption(shape);
      const failures = await elements.evaluateAll((nodes) => nodes.flatMap((node) => {
        const box = node.getBBox();
        const paths = [...node.querySelectorAll('path')];
        const invalid = !paths.length || paths.some((path) => !path.getAttribute('d')?.trim()) ||
          !Number.isFinite(box.x + box.y + box.width + box.height) ||
          (box.width <= 0 && box.height <= 0) ||
          box.x < -0.25 || box.y < -0.25 ||
          box.x + box.width > 24.25 || box.y + box.height > 24.25;
        return invalid ? [{ name: node.getAttribute('data-vf-icon-name'),
          variant: node.getAttribute('data-vf-variant'),
          shape: node.getAttribute('data-vf-shape'),
          bbox: { x: box.x, y: box.y, width: box.width, height: box.height } }] : [];
      }));
      expect(failures).toEqual([]);
    }
  }

  // Regression: these arrowheads previously started above/left of the viewBox
  // because the SVG commands were relative to (0,0), not the arrow shaft.
  await explorer.getByLabel('Variant').selectOption('outlined');
  for (const [name, expected] of [
    ['arrow-down', 'M6 13l6 6 6-6'],
    ['arrow-left', 'M11 6l-6 6 6 6'],
    ['arrow-right', 'M13 6l6 6-6 6'],
  ]) {
    await explorer.getByLabel('Search icons').fill(name);
    const icon = explorer.locator('.vf-docs-icon-grid svg[data-vf-icon]');
    await expect(icon).toHaveCount(1);
    await expect(icon.locator('path').nth(1)).toHaveAttribute('d', expected);
  }
});

test('One-import createSvgIcon produces reusable JSX shapes with defaults and themes', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto('/next/react/components/icon/');
  const guide = page.locator('[data-vf-docs-react-icon]');
  await expect(guide).toContainText('one VyrnForge import and one function call is enough');
  const sample = guide.locator('[data-vf-docs-react-icon-example="icon/svg-wrapper"]');
  await sample.locator('iframe').scrollIntoViewIfNeeded();
  const frame = sample.locator('iframe').contentFrame();
  const svgs = frame.locator('svg[data-vf-icon]');
  await expect(svgs).toHaveCount(3);
  const plain = svgs.first();
  await expect(plain).toHaveAttribute('viewBox', '0 0 24 24');
  await expect(plain).toHaveAttribute('data-vf-size', 'md');
  await expect(plain).toHaveAttribute('aria-hidden', 'true');
  await expect(plain).toHaveAttribute('focusable', 'false');
  await expect(plain.locator('path')).toHaveCount(1);
  await expect(plain).not.toHaveAttribute('tabindex', '0');
  const custom = svgs.nth(1);
  await expect(custom).toHaveAttribute('data-vf-size', 'lg');
  await expect(custom).toHaveAttribute('style', /color:\s*var\(--vf-color-accent-background\)/);
  const customColors = await custom.evaluate((element) => ({
    own: getComputedStyle(element).color,
    parent: getComputedStyle(element.parentElement).color,
  }));
  expect(customColors.own).not.toBe(customColors.parent);
  const named = frame.getByRole('img', { name: 'Sparkle' });
  await expect(named).toBeVisible();
  await expect(named).not.toHaveAttribute('aria-hidden', 'true');
  await sample.getByText('View React TSX source').click();
  await expect(sample.locator('pre code')).toContainText("import { createSvgIcon, Flow, Text } from '@vyrnforge/react'");
  await expect(sample.locator('pre code')).toContainText('const SparkleIcon = createSvgIcon(');
  await expect(sample.locator('pre code')).not.toContainText('@vyrnforge/react/layout');
  await guide.getByRole('link', { name: 'View Icon public React API' }).click();
  await expect(page.locator('[data-vf-docs-react-api="icon"] pre code'))
    .toContainText('export function createSvgIcon(content: ReactNode)');
  expect(errors).toEqual([]);
});

test('React Icon colors use inherited semantic tokens and raw SVG JSX remains native', async ({ page }) => {
  await page.goto('/next/react/components/icon/');
  const guide = page.locator('[data-vf-docs-react-icon]');
  await expect(guide.getByRole('heading', { name: 'React color and theming' })).toBeVisible();
  await expect(guide.getByRole('heading', { name: 'Inline SVG tags' })).toBeVisible();
  await expect(guide).toContainText('<Icon><path /></Icon>');

  const colorPreview = guide.locator('[data-vf-docs-react-icon-example="icon/colors"] iframe');
  await colorPreview.scrollIntoViewIfNeeded();
  const swatches = colorPreview.contentFrame().locator('svg[data-vf-icon]');
  await expect(swatches).toHaveCount(4);
  const expectedTokens = ['text', 'accent-background', 'text-muted', 'danger-border'];
  for (const [index, svg] of (await swatches.all()).entries()) {
    const token = expectedTokens[index];
    await expect(svg).toHaveAttribute('style', new RegExp('var\\(--vf-color-' + token + '\\)'));
    const actual = await svg.evaluate((element) => ({
      icon: getComputedStyle(element).color,
      label: getComputedStyle(element.parentElement.querySelector('[data-vf-text]')).color,
    }));
    expect(actual.icon).toBe(actual.label);
    await expect(svg.locator('..').locator('[data-vf-text]')).toHaveText(['Default', 'Accent', 'Muted', 'Danger'][index]);
  }
  const accent = colorPreview.contentFrame().locator('svg[data-vf-icon]').nth(1);
  const light = await accent.evaluate((element) => getComputedStyle(element).color);
  await colorPreview.contentFrame().locator('html').evaluate((element) => {
    element.dataset.vfTheme = 'dark';
  });
  const dark = await accent.evaluate((element) => getComputedStyle(element).color);
  expect(dark).not.toBe(light);

  const inlinePreview = guide.locator('[data-vf-docs-react-icon-example="icon/inline-svg"] iframe');
  await inlinePreview.scrollIntoViewIfNeeded();
  const frame = inlinePreview.contentFrame();
  const named = frame.getByRole('img', { name: 'Sparkle' });
  await expect(named).toBeVisible();
  await expect(named).toHaveAttribute('data-vf-icon', '');
  await expect(named).toHaveAttribute('focusable', 'false');
  await expect(named.locator('path')).toHaveCount(1);
  await expect(named.locator('circle')).toHaveCount(1);
  expect(await named.evaluate((element) => getComputedStyle(element).inlineSize)).toBe('24px');
  const decorative = frame.locator('svg[aria-hidden="true"]');
  await expect(decorative).toHaveCount(1);
  await expect(decorative).toHaveAttribute('focusable', 'false');
  await expect(decorative.locator('rect')).toHaveCount(1);
  await expect(decorative.locator('path')).toHaveCount(1);
  await expect(frame.getByRole('img')).toHaveCount(1);
  const source = guide.locator('[data-vf-docs-react-icon-example="icon/inline-svg"]');
  await source.getByText('View React TSX source').click();
  await expect(source.locator('pre code')).toContainText("import '@vyrnforge/web/styles/icon.css';");
  await expect(source.locator('pre code')).toContainText('<svg data-vf-icon=""');
  await expect(source.locator('pre code')).toContainText('<circle');
});

test('Code and Kbd task-first guides preserve reflow, RTL, forced colors and baseline accessibility', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const id of ['code', 'kbd']) {
    await page.goto('/next/react/components/' + id + '/');
    await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl';
      document.documentElement.style.fontSize = '200%';
    });
    await page.emulateMedia({ forcedColors: 'active' });
    const guide = page.locator('[data-vf-docs-react-typography="' + id + '"]');
    await expect(guide.getByRole('heading', { name: 'Accessibility', level: 2 })).toHaveCount(0);
    await expect(page.getByRole('navigation', { name: 'On this page' }).getByRole('link')).toHaveCount(5);
    const width = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth,
    }));
    expect(width.scroll, id + ' guide must not overflow viewport').toBeLessThanOrEqual(width.viewport + 1);
    await expectNoAxeViolations(page, { tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] });
    await page.screenshot({
      path: testInfo.outputPath('react-' + id + '-guide-320-rtl-forced-colors.png'),
      fullPage: false,
    });
  }
});

test('React Text guide teaches every public type role with real TSX previews and semantic composition', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto('/next/react/components/text/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  const guide = page.locator('[data-vf-docs-react-typography="text"]');
  const searchWidth = await page.getByRole('searchbox', { name: 'Search React documentation' })
    .evaluate((input) => input.getBoundingClientRect().width);
  expect(searchWidth, 'Desktop docs search must remain readable alongside framework and theme controls')
    .toBeGreaterThan(150);
  expect(await guide.locator(':scope > section > h2').allTextContents()).toEqual([
    'Playground', 'Get started', 'Examples', 'Usage guidelines',
    'Related components and API',
  ]);
  const toc = page.getByRole('navigation', { name: 'On this page' });
  await expect(toc.getByRole('link')).toHaveCount(5);
  await expect(toc.getByRole('link', { name: 'Usage guidelines' }))
    .toHaveAttribute('href', '#react-typography-guidelines');
  await expect(guide.getByRole('heading', { name: 'When to use' })).toHaveCount(1);
  await expect(guide.getByRole('heading', { name: 'When not to use' })).toHaveCount(1);
  await expect(guide.getByRole('heading', { name: 'Shared Text semantics' })).toHaveCount(0);
  await expect(guide.getByRole('heading', { name: 'React Text integration' })).toHaveCount(0);
  await expect(guide.locator('header h1 + [data-vf-docs-standards-disclosure] [data-vf-docs-accessibility]')).toHaveCount(1);
  const startCode = guide.locator('section[aria-labelledby="react-typography-setup"] pre code');
  await expect(startCode).toContainText("import { Text } from '@vyrnforge/react/text'");
  await expect(startCode).toContainText('<Text as="h2" variant="heading-md">');
  await expect(guide.getByText('`' + '`' + '`tsx')).toHaveCount(0);
  await expect(guide.getByRole('heading', { name: 'Choosing a semantic host' })).toBeVisible();
  const standardDisclosure = guide.getByText('Accessibility standards', { exact: true });
  await standardDisclosure.click();
  await expect(guide.getByRole('heading', { name: 'References' })).toBeVisible();
  await expect(guide.getByRole('link', { name: /WCAG 2\.2/ })).toHaveAttribute('href', 'https://www.w3.org/TR/WCAG22/');
  await standardDisclosure.click();
  const gallery = guide.locator('[data-vf-docs-react-usage-gallery="text"]');
  const cards = gallery.locator('[data-vf-docs-react-typography-example]');
  await expect(cards).toHaveCount(3);
  await expect(page.getByRole('navigation', { name: 'Text examples' }).getByRole('link')).toHaveCount(3);
  await cards.first().locator('iframe').scrollIntoViewIfNeeded();
  await expect(cards.first().locator('iframe').contentFrame()
    .getByRole('heading', { name: 'Typography foundation', level: 2 })).toBeVisible();
  const basicFrame = cards.first().locator('iframe').contentFrame();
  await expect(basicFrame.locator('mark[data-vf-text]')).toBeVisible();
  await expect(basicFrame.locator('time[data-vf-text]')).toBeVisible();
  const basicHeight = await basicFrame.locator('html').evaluate((root) => ({
    scroll: root.scrollHeight, client: root.clientHeight,
  }));
  expect(basicHeight.scroll).toBeLessThanOrEqual(basicHeight.client + 1);
  await basicFrame.locator('body').screenshot({
    path: testInfo.outputPath('react-text-basic-example-actual-size.png'),
  });
  const typeScale = cards.filter({ has: page.locator('[data-vf-docs-example-id="text/type-scale"]') });
  const scale = typeScale.locator('iframe').contentFrame();
  const expected = [
    'display-lg', 'display-md', 'display-sm',
    'heading-lg', 'heading-md', 'heading-sm', 'heading-xs',
    'title-lg', 'title-md', 'title-sm',
    'body-lg', 'body-md', 'body-sm',
    'label-lg', 'label-md', 'label-sm', 'caption', 'overline',
  ];
  await typeScale.locator('iframe').scrollIntoViewIfNeeded();
  await expect(scale.locator('[data-vf-docs-specimen]')).toHaveCount(expected.length);
  const escapedHtml = await scale.locator('body').evaluate((body) =>
    [...body.childNodes].filter((node) => node.nodeType === 3)
      .map((node) => node.textContent).join(''));
  expect(escapedHtml).not.toContain('\\n');
  for (const variant of expected) {
    const specimen = scale.locator('[data-vf-docs-specimen="' + variant + '"]');
    await expect(specimen.locator('p[data-vf-text-variant="' + variant + '"]')).toHaveCount(1);
    await expect(specimen.locator('p[data-vf-text-variant="' + variant + '"]')).toBeVisible();
    await expect(specimen.locator('small[data-vf-text-variant="caption"]')).toHaveText(variant);
  }
  await expect(scale.getByRole('heading', { name: 'Display', level: 2 })).toBeVisible();
  await scale.locator('body').screenshot({
    path: testInfo.outputPath('react-text-type-scale-actual-size.png'),
  });
  await typeScale.getByText('View React TSX source').click();
  const source = typeScale.locator('pre code');
  await expect(source).toContainText('BuiltInTextVariant');
  await expect(source).toContainText("from '@vyrnforge/react/text'");
  await expect(source).toContainText("from '@vyrnforge/react/layout'");
  await expect(source).not.toContainText('style={{');

  const article = cards.filter({ has: page.locator('[data-vf-docs-example-id="text/semantic-composition"]') });
  await article.locator('iframe').scrollIntoViewIfNeeded();
  const frame = article.locator('iframe').contentFrame();
  await expect(frame.getByRole('article')).toHaveCount(1);
  await expect(frame.getByRole('heading', { level: 2, name: 'Meaning before appearance' })).toBeVisible();
  await expect(frame.locator('strong[data-vf-text]')).toHaveText('real emphasis');
  await expect(frame.locator('blockquote[data-vf-text]')).toContainText('Typography');
  await expect(frame.locator('time[datetime="2026-11-20"]')).toHaveText('20 November 2026');
  await article.getByText('View React TSX source').click();
  await expect(article.locator('pre code')).toContainText('<Text as="h2"');
  await expect(article.locator('pre code')).not.toContainText('style={{');

  await expect(guide).toContainText('When to use');
  await expect(guide).toContainText('When not to use');
  await typeScale.getByText('View React TSX source').click();
  await article.getByText('View React TSX source').click();
  // Capture the document from the beginning so sticky navigation and header
  // appear in owner visual evidence after exercising lazy example iframes.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: testInfo.outputPath('react-text-usage-guide-wide.png'), fullPage: true,
  });
  await guide.getByRole('link', { name: 'View Text public React API' }).click();
  await expect(page).toHaveURL(/\/next\/react\/api\/components\/text\/$/);
  expect(errors).toEqual([]);
  await page.screenshot({ path: testInfo.outputPath('react-text-api-source-backed.png'), fullPage: false });
});

test('Text specimen examples retain semantics and reflow at narrow width with dark and forced colors', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/next/react/components/text/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  await page.getByLabel('Theme', { exact: true }).selectOption('dark');
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.style.fontSize = '200%';
  });
  const gallery = page.locator('[data-vf-docs-react-usage-gallery="text"]');
  await expect(gallery.locator('#react-typography-text-type-scale')).toBeVisible();
  // The secondary example rail is desktop-only; deep links still work at 320px.
  await page.evaluate(() => { window.location.hash = 'react-typography-text-type-scale'; });
  await expect(page).toHaveURL(/#react-typography-text-type-scale$/);
  const scale = page.locator('iframe[data-vf-docs-example-id="text/type-scale"]').contentFrame();
  await expect(scale.locator('[data-vf-docs-specimen]')).toHaveCount(18);
  const docWidths = await page.evaluate(() => ({
    client: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(docWidths.scroll).toBeLessThanOrEqual(docWidths.client + 1);
  const iframeWidths = await scale.locator('html').evaluate((root) => ({
    client: root.clientWidth, scroll: root.scrollWidth,
  }));
  expect(iframeWidths.scroll).toBeLessThanOrEqual(iframeWidths.client + 1);
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(scale.locator('[data-vf-docs-specimen="body-md"] p')).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath('react-text-guide-320-rtl-dark-forced-colors.png'), fullPage: false,
  });
});

test('Avatar framework switch preserves the Native Web and React topic', async ({ page }) => {
  await page.goto('/next/native-web/components/avatar/');
  await page.getByRole('combobox', { name: 'Framework' }).selectOption({ label: 'React (pilot)' });
  await expect(page).toHaveURL(/\/next\/react\/components\/avatar\/$/);
  await expect(page.locator('[data-vf-docs-react-avatar]')).toBeVisible();
  await page.getByRole('combobox', { name: 'Framework' }).selectOption({ label: 'Native Web' });
  await expect(page).toHaveURL(/\/next\/native-web\/components\/avatar\/$/);
});

test('React Badge guide remains focused on React and uses source-backed examples', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto('/next/react/components/badge/');
  const guide = page.locator('[data-vf-docs-react-badge]');
  await expect(guide.getByRole('heading', { name: 'Badge', level: 1 })).toBeVisible();
  await expect(guide.getByRole('heading', { name: 'Get started' })).toBeVisible();
  await expect(guide.getByRole('heading', { name: 'Accessibility', exact: true })).toHaveCount(0);
  await expect(guide.getByRole('heading', { name: 'Native Web markup' })).toHaveCount(0);
  const setup = guide.locator('section[aria-labelledby="react-badge-setup"] pre code');
  await expect(setup).toHaveCount(1);
  await expect(setup).toContainText("from '@vyrnforge/react/badge'");
  await expect(setup).not.toContainText('<Badge');
  await expect(page.getByRole('navigation', { name: 'Badge examples' }).getByRole('link')).toHaveCount(5);
  const basic = guide.locator('[data-vf-docs-react-badge-example="badge/basic"] iframe');
  await basic.scrollIntoViewIfNeeded();
  await expect(basic.contentFrame().getByRole('button', { name: 'Inbox, 4 unread messages' })).toBeVisible();
  await expect(basic.contentFrame().locator('[data-vf-badge-indicator]').first()).toHaveText('4');
  await expect(basic.contentFrame().locator('[data-vf-button]')).toHaveCount(2);
  await expect(basic.contentFrame().locator('[data-vf-flow]')).toHaveCount(1);
  await expect(basic.contentFrame().locator('[data-vf-icon]')).toHaveCount(1);
  await expect(guide.getByRole('heading', { name: 'Composition with existing VyrnForge components' })).toBeVisible();
  const dot = guide.locator('[data-vf-docs-react-badge-example="badge/dot"] iframe');
  await dot.scrollIntoViewIfNeeded();
  await expect(dot.contentFrame().getByRole('button', { name: 'Alerts, new notifications' })).toBeVisible();
  await expect(dot.contentFrame().locator('[data-vf-text]')).toHaveCount(1);
  await expect(dot.contentFrame().locator('[aria-hidden="true"][data-vf-badge-indicator]')).toHaveCount(2);
  await expect(dot.contentFrame().locator('[data-vf-badge-size="sm"]')).toHaveCount(1);
  await expect(dot.contentFrame().locator('[data-vf-badge-size="lg"]')).toHaveCount(1);
  const variants = guide.locator('[data-vf-docs-react-badge-example="badge/variants"] iframe');
  await variants.scrollIntoViewIfNeeded();
  await expect(variants.contentFrame().locator('[data-vf-badge-size="lg"]')).toHaveCount(1);
  const positioning = guide.locator('[data-vf-docs-react-badge-example="badge/positioning"] iframe');
  await positioning.scrollIntoViewIfNeeded();
  await expect(positioning.contentFrame().locator('[data-vf-badge-overlap="circular"]')).toHaveCount(1);
  await expect(positioning.contentFrame().locator('[data-vf-avatar]')).toHaveCount(1);
  const visibility = guide.locator('[data-vf-docs-react-badge-example="badge/visibility"] iframe');
  await visibility.scrollIntoViewIfNeeded();
  await expect(visibility.contentFrame().locator('[data-vf-badge-indicator][hidden]')).toHaveCount(2);

  await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Badge API' }).click();
  await expect(page).toHaveURL(/\/next\/react\/api\/components\/badge\/$/);
  const api = page.locator('[data-vf-docs-react-api="badge"]');
  await expect(api.locator('section[aria-labelledby="react-badge-api-types"] pre code')).toContainText('export type BadgeProps');
  await expect(api.locator('section[aria-labelledby="react-badge-api-types"] pre code')).toContainText('export type BadgeTone');
  await expect(api.locator('section[aria-labelledby="react-badge-api-types"] pre code')).toContainText('export type BadgeAnchorOrigin');
  await expect(api.getByRole('heading', { name: 'Native Web markup' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('React Avatar guide shows initials, native photo, failed-image fallback and API', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto('/next/react/components/avatar/');
  const guide = page.locator('[data-vf-docs-react-avatar]');
  await expect(guide.getByRole('heading', { level: 1, name: 'Avatar' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Avatar examples' }).getByRole('link')).toHaveCount(10);
  await expect(guide.getByRole('heading', { name: 'Behavior and usage' })).toBeVisible();
  await expect(guide.getByRole('heading', { name: 'Appearances and fallback' })).toBeVisible();
  await expect(guide.getByRole('heading', { name: 'Grouped avatars and totals' })).toBeVisible();
  await expect(guide.getByRole('heading', { name: 'Group spacing', exact: true })).toBeVisible();

  // A React consumer sees one concise setup and one source-backed gallery.
  const setupSource = guide.locator('section[aria-labelledby="react-avatar-setup"] pre code');
  await expect(setupSource).toHaveCount(1);
  await expect(setupSource).toContainText("from '@vyrnforge/react/avatar'");
  await expect(setupSource).not.toContainText('<Avatar');
  await expect(guide.getByRole('heading', { name: 'Native Web markup' })).toHaveCount(0);
  await expect(guide.getByRole('heading', { name: 'Framework consumption' })).toHaveCount(0);
  await expect(guide.getByRole('heading', { name: 'React authoring' })).toHaveCount(0);
  await expect(guide.getByRole('heading', { name: 'React accessibility' })).toHaveCount(0);
  await expect(guide.getByRole('heading', { name: 'Accessibility', exact: true })).toHaveCount(0);
  const initials = guide.locator('[data-vf-docs-react-avatar-example="avatar/initials"] iframe');
  await initials.scrollIntoViewIfNeeded();
  await expect(initials.contentFrame().locator('[data-vf-avatar-initials]').first()).toHaveText('AL');
  await expect(initials.contentFrame().getByRole('img', { name: 'Ada Lovelace' })).toHaveCount(2);

  const photo = guide.locator('[data-vf-docs-react-avatar-example="avatar/image"] iframe');
  await photo.scrollIntoViewIfNeeded();
  await expect(photo.contentFrame().locator('img[data-vf-avatar-image]')).toHaveAttribute('alt', '');
  await expect(photo.contentFrame().getByRole('img', { name: 'Ada Lovelace' })).toHaveCount(1);
  const failed = guide.locator('[data-vf-docs-react-avatar-example="avatar/fallback"] iframe');
  await failed.scrollIntoViewIfNeeded();
  await expect(failed.contentFrame().locator('img[data-vf-avatar-image]')).toHaveCount(0);
  await expect(failed.contentFrame().locator('[data-vf-avatar-initials]')).toHaveText('AC');

  const decorative = guide.locator('[data-vf-docs-react-avatar-example="avatar/decorative"] iframe');
  await decorative.scrollIntoViewIfNeeded();
  await expect(decorative.contentFrame().locator('[data-vf-avatar]')).toHaveAttribute('aria-hidden', 'true');
  await expect(decorative.contentFrame().getByText('Ada Lovelace')).toBeVisible();
  const icon = guide.locator('[data-vf-docs-react-avatar-example="avatar/icon"] iframe');
  await icon.scrollIntoViewIfNeeded();
  await expect(icon.contentFrame().locator('[data-vf-avatar-icon] svg').first()).toBeVisible();
  await expect(icon.contentFrame().getByRole('img', { name: 'Anonymous member' })).toHaveCount(1);

  const shapes = guide.locator('[data-vf-docs-react-avatar-example="avatar/shapes"] iframe');
  await shapes.scrollIntoViewIfNeeded();
  await expect(shapes.contentFrame().locator('[data-vf-avatar-shape="square"]')).toHaveCount(2);

  const members = guide.locator('[data-vf-docs-react-avatar-example="avatar/group"] iframe');
  await members.scrollIntoViewIfNeeded();
  await expect(members.contentFrame().getByRole('list', { name: 'Project contributors' })
    .locator('li')).toHaveCount(4);

  const total = guide.locator('[data-vf-docs-react-avatar-example="avatar/total"] iframe');
  await total.scrollIntoViewIfNeeded();
  await expect(total.contentFrame().getByRole('list', { name: 'Review team' })
    .locator('li')).toHaveCount(4);
  await expect(total.contentFrame().getByRole('img', { name: '9 more reviewers' })).toHaveText('+9');

  const spacing = guide.locator('[data-vf-docs-react-avatar-example="avatar/spacing"] iframe');
  await spacing.scrollIntoViewIfNeeded();
  await expect(spacing.contentFrame().locator('[data-vf-avatar-group]')).toHaveCount(3);

  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('avatar initials');
  await expect(page.locator('[data-vf-docs-react-results]').getByRole('link', { name: 'Avatar', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Avatar API' }).click();
  await expect(page).toHaveURL(/\/next\/react\/api\/components\/avatar\/$/);
  const api = page.locator('[data-vf-docs-react-api="avatar"]');
  await expect(api).toContainText('@vyrnforge/react/avatar');
  await expect(api.locator('section[aria-labelledby="react-avatar-api-types"] pre code')).toContainText('export interface AvatarProps');
  await expect(api.locator('section[aria-labelledby="react-avatar-api-types"] pre code')).toContainText('export type AvatarSize');
  await expect(api.locator('section[aria-labelledby="react-avatar-api-types"] pre code')).toContainText('export interface AvatarGroupProps');
  await expect(api.locator('section[aria-labelledby="react-avatar-api-types"] pre code')).toContainText('export type AvatarAppearance');
  await expect(api.locator('section[aria-labelledby="react-avatar-api-types"] pre code')).toContainText('export type AvatarGroupSpacing');
  await expect(api.locator('#react-avatar-api-css')).toHaveCount(0);
  await expect(api.getByRole('heading', { name: 'Shared CSS and native hooks' })).toHaveCount(0);
  await expect(api.getByText('Native Web markup')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Avatar documentation supports no-JS SSR and narrow RTL high-contrast layout', async ({ page, browser }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/next/react/components/avatar/');
  await page.getByLabel('Theme', { exact: true }).selectOption('dark');
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(page.getByRole('heading', { level: 1, name: 'Avatar' })).toBeVisible();
  const size = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(size.scroll).toBeLessThanOrEqual(size.client + 1);
  await expectNoAxeViolations(page, { tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] });
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const noJs = await context.newPage();
    await noJs.goto('/next/react/components/avatar/');
    await expect(noJs.getByRole('heading', { level: 1, name: 'Avatar' })).toBeVisible();
    await expect(noJs.locator('[data-vf-docs-react-avatar-example]')).toHaveCount(10);
    await noJs.getByRole('navigation', { name: 'Documentation framework' })
      .getByRole('link', { name: 'Native Web' }).click();
    await expect(noJs).toHaveURL(/\/next\/native-web\/components\/avatar\/$/);
  } finally {
    await context.close();
  }
});

test('React Image guide uses shared native CSS, source-backed examples and a distinct API', async ({ page, browser }, testInfo) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto('/next/react/components/image/');
  const guide = page.locator('[data-vf-docs-react-image]');
  await expect(guide.getByRole('heading', { name: 'Image', level: 1 })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Documentation' })
    .getByRole('link', { name: 'Image', exact: true })).toHaveAttribute('aria-current', 'page');
  expect(await guide.locator(':scope > section > h2').allTextContents()).toEqual([
    'Playground', 'Get started', 'Examples', 'Usage guidelines', 'Related components and API',
  ]);
  await expect(page.getByRole('navigation', { name: 'On this page' }).getByRole('link')).toHaveCount(5);
  await expect(page.getByRole('navigation', { name: 'Image examples' }).getByRole('link')).toHaveCount(4);
  await expect(guide.getByText('Accessibility standards')).toBeVisible();

  const basic = guide.locator('[data-vf-docs-react-image-example="image/basic"] iframe');
  await basic.scrollIntoViewIfNeeded();
  await expect(basic.contentFrame().locator('img[data-vf-image]'))
    .toHaveAttribute('alt', 'Illustration of green hills beneath a yellow sun');

  const decorative = guide.locator('[data-vf-docs-react-image-example="image/decorative"] iframe');
  await decorative.scrollIntoViewIfNeeded();
  await expect(decorative.contentFrame().locator('img[data-vf-image]')).toHaveAttribute('alt', '');
  await expect(decorative.contentFrame().locator('img[data-vf-image]')).toHaveCount(1);

  const caption = guide.locator('[data-vf-docs-react-image-example="image/captioned"] iframe');
  await caption.scrollIntoViewIfNeeded();
  await expect(caption.contentFrame().locator('figure figcaption')).toHaveText('Study of shape and contrast');
  await expect(caption.contentFrame().locator('figure img[data-vf-image]'))
    .toHaveAttribute('alt', 'A blue circle centered on a pale background');

  const responsive = guide.locator('[data-vf-docs-react-image-example="image/responsive"] iframe');
  await responsive.scrollIntoViewIfNeeded();
  const measured = await responsive.contentFrame().locator('img[data-vf-image]').evaluate((element) => {
    const img = element.getBoundingClientRect();
    const box = element.parentElement.getBoundingClientRect();
    return { inline: img.width, block: img.height, container: box.width,
      max: getComputedStyle(element).maxInlineSize };
  });
  expect(measured.max).toBe('100%');
  expect(measured.inline).toBeLessThanOrEqual(measured.container + 1);
  expect(Math.abs(measured.block - measured.inline / 2)).toBeLessThan(1);

  const sourceCard = guide.locator('[data-vf-docs-react-image-example="image/responsive"]');
  await sourceCard.getByText('View React TSX source').click();
  await expect(sourceCard.locator('pre code')).toContainText("from '@vyrnforge/react/image'");
  await expect(sourceCard.locator('pre code')).toContainText("import '@vyrnforge/web/styles/image.css'");

  await guide.getByRole('link', { name: 'View Image public React API' }).click();
  await expect(page).toHaveURL(/\/next\/react\/api\/components\/image\/$/);
  const api = page.locator('[data-vf-docs-react-api="image"]');
  await expect(api.locator('pre code')).toContainText("ComponentPropsWithoutRef<'img'>");
  await expect(api).toContainText('@vyrnforge/react/image');
  await expect(api).toContainText('@vyrnforge/web/styles/image.css');

  const noJsContext = await browser.newContext({ javaScriptEnabled: false });
  try {
    const noJs = await noJsContext.newPage();
    await noJs.goto('/next/react/components/image/');
    await expect(noJs.locator('[data-vf-docs-react-image]')).toBeVisible();
    await expect(noJs.getByRole('heading', { name: 'Image', level: 1 })).toBeVisible();
  } finally { await noJsContext.close(); }

  await page.goto('/next/react/components/image/');
  await page.setViewportSize({ width: 320, height: 720 });
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.style.fontSize = '200%';
  });
  await page.emulateMedia({ forcedColors: 'active' });
  const extent = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(extent.scroll).toBeLessThanOrEqual(extent.client + 1);
  await expectNoAxeViolations(page, { tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] });
  await page.screenshot({ path: testInfo.outputPath('react-image-320-rtl-forced-colors.png'), fullPage: false });
  expect(errors).toEqual([]);
});


test('React List guide exposes rich semantic examples and a separate source-backed API', async ({ page }) => {
  await page.goto('/next/react/components/list/');
  await expect(page.locator('[data-vf-docs-react-list]')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'React tokens' })).toBeVisible();
  await expect(page.locator('[data-vf-docs-react-list]')).toContainText('tokenStyle({ list: { stickyOffset:');
  await expect(page.locator('[data-vf-docs-react-list-example]')).toHaveCount(8);

  await page.locator('iframe[title="React Rich team directory List example"]').scrollIntoViewIfNeeded();
  const rich = page.frameLocator('iframe[title="React Rich team directory List example"]');
  const people = rich.getByRole('list', { name: 'Project team' });
  await expect(people).toBeVisible();
  await expect(people.getByRole('listitem')).toHaveCount(3);
  await expect(rich.getByRole('button', { name: 'View Alex Chen' })).toBeVisible();

  await page.locator('iframe[title="React Ordered and unordered List example"]').scrollIntoViewIfNeeded();
  const markers = page.frameLocator('iframe[title="React Ordered and unordered List example"]');
  await expect(markers.getByRole('list', { name: 'Release steps' })).toHaveCount(1);
  await expect(markers.getByRole('list', { name: 'Project notes' })).toHaveCount(1);

  await page.locator('iframe[title="React Independent actions List example"]').scrollIntoViewIfNeeded();
  const actions = page.frameLocator('iframe[title="React Independent actions List example"]');
  await expect(actions.getByRole('list', { name: 'Saved reports' })).toBeVisible();
  await expect(actions.getByRole('button', { name: 'Unavailable' })).toBeDisabled();

  await page.locator('iframe[title="React Gutters, dividers and inset rules List example"]').scrollIntoViewIfNeeded();
  const gutters = page.frameLocator('iframe[title="React Gutters, dividers and inset rules List example"]');
  await expect(gutters.getByRole('list', { name: 'Edge-to-edge reports' }))
    .toHaveAttribute('data-vf-list-gutter', 'none');

  await page.locator('iframe[title="React Density and three row sizes List example"]').scrollIntoViewIfNeeded();
  const density = page.frameLocator('iframe[title="React Density and three row sizes List example"]');
  await expect(density.getByRole('list', { name: 'sm tasks' })).toBeVisible();
  await density.getByRole('combobox', { name: 'Density' }).selectOption('compact');
  await expect(density.locator('[data-vf-density="compact"]')).toHaveCount(1);

  await page.locator('iframe[title="React Nested and collapsible lists List example"]').scrollIntoViewIfNeeded();
  const nested = page.frameLocator('iframe[title="React Nested and collapsible lists List example"]');
  await expect(nested.getByRole('list', { name: 'Frontend files' })).toBeVisible();
  await nested.getByRole('button', { name: 'Frontend areas' }).click();
  await expect(nested.getByRole('list', { name: 'Frontend files' })).toBeHidden();

  await page.locator('iframe[title="React Grouped lists and sticky headings List example"]').scrollIntoViewIfNeeded();
  const grouped = page.frameLocator('iframe[title="React Grouped lists and sticky headings List example"]');
  await expect(grouped.getByRole('list', { name: 'Today' })).toBeVisible();
  await expect(grouped.getByRole('heading', { name: 'Today' })).toHaveCSS('position', 'sticky');

  await page.locator('iframe[title="React Interactive checkbox and action rows List example"]').scrollIntoViewIfNeeded();
  const interactive = page.frameLocator('iframe[title="React Interactive checkbox and action rows List example"]');
  await interactive.getByRole('checkbox', { name: 'Select Monthly report' }).check();
  await expect(interactive.getByText('1 of 3 selected')).toBeVisible();
  await interactive.getByRole('button', { name: 'Details for Monthly report' }).click();
  await expect(interactive.getByText('Details requested for Monthly report')).toBeVisible();

  await page.goto('/next/react/api/components/list/');
  await expect(page.locator('[data-vf-docs-react-api="list"]')).toBeVisible();
  await expect(page.locator('[data-vf-docs-react-api="list"]')).toContainText('ListItemProps');
  await expect(page.locator('[data-vf-docs-react-api="list"]')).toContainText('ListGutter');

  await page.route('**/assets/react-reference.js', (route) => route.abort());
  await page.reload();
  await expect(page.locator('[data-vf-docs-react-api="list"]')).toBeVisible();
});

test('React guides keep Native Web snippets out of consumer code examples', async ({ page }) => {
  for (const [route, nativeSnippet] of [
    ['components/divider/', '<span data-vf-divider'],
    ['components/layout/', '<div data-vf-flow'],
    ['utilities/motion/', '<div data-vf-motion='],
  ]) {
    await page.goto('/next/react/' + route);
    const examples = await page.locator('article pre code').allTextContents();
    expect(examples.join('\n'), route).not.toContain(nativeSnippet);
  }
  await page.goto('/next/react/components/divider/');
  const jsx = await page.locator('article pre code').allTextContents();
  expect(jsx.join('\n')).toContain('<Divider');
});

test('React native selection guides keep control APIs separate from group composition', async ({ page }) => {
  for (const [id, route] of [['checkbox', 'components/checkbox/'], ['radio', 'components/radio/'],
    ['checkbox-group', 'patterns/checkbox-group/'], ['radio-group', 'patterns/radio-group/']]) {
    await page.goto('/next/react/' + route);
    const guide = page.locator('[data-vf-docs-react-selection="' + id + '"]');
    await expect(guide).toBeVisible();
    await expect(guide.locator('iframe').first()).toBeVisible();
    await expect(guide.locator('iframe[src*="examples/' + id + '/"]').first()).toBeVisible();
    if (id.endsWith('-group')) await expect(guide.getByRole('link', { name: id === 'radio-group' ? 'Radio Group API' : 'Checkbox Group API' })).toHaveCount(0);
  }
});
test('React checkbox select-all derives mixed state and native labels operate on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/next/react/patterns/checkbox-group/');
  await page.locator('[data-vf-docs-react-selection-example="checkbox-group/select-all"] iframe').scrollIntoViewIfNeeded();
  const demo = page.frameLocator('[data-vf-docs-react-selection-example="checkbox-group/select-all"] iframe');
  const master = demo.getByRole('checkbox', { name: 'Select all available files' });
  await expect.poll(() => master.evaluate(el => el.indeterminate)).toBe(true);
  await master.click();
  await expect(master).toBeChecked();
  await expect.poll(() => master.evaluate(el => el.indeterminate)).toBe(false);
  await expect(demo.getByRole('checkbox', { name: 'Archive.zip — unavailable' })).toBeDisabled();
  await demo.getByRole('checkbox', { name: 'Summary.csv' }).uncheck();
  await expect.poll(() => master.evaluate(el => el.indeterminate)).toBe(true);
  await expect(demo.getByRole('status')).toHaveText('2 of 3 available files selected.');
  await master.focus();
  await master.press('Space');
  await expect(master).toBeChecked();
});
test('React radio native group validates, selects via arrows, submits and resets', async ({ page }) => {
  await page.goto('/next/react/patterns/radio-group/');
  await page.locator('[data-vf-docs-react-selection-example="radio-group/delivery"] iframe').scrollIntoViewIfNeeded();
  const demo = page.frameLocator('[data-vf-docs-react-selection-example="radio-group/delivery"] iframe');
  const standard = demo.getByRole('radio', { name: /Standard/ });
  const express = demo.getByRole('radio', { name: /Express/ });
  await demo.getByRole('button', { name: 'Confirm delivery' }).click();
  await expect(demo.getByRole('status')).toHaveText('No delivery confirmed.');
  await standard.check();
  await standard.press('ArrowRight');
  await expect(express).toBeChecked();
  await expect(standard).not.toBeChecked();
  await demo.getByRole('button', { name: 'Confirm delivery' }).click();
  await expect(demo.getByRole('status')).toHaveText('Confirmed: Express');
  await demo.getByRole('button', { name: 'Reset' }).click();
  await expect(express).not.toBeChecked();
  await expect(demo.getByRole('status')).toHaveText('No delivery confirmed.');
});

test('React selection guides render responsive light and dark previews and preserve form behavior', async ({ page }, testInfo) => {
  await page.goto('/next/react/patterns/checkbox-group/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  const preview = page.locator('[data-vf-docs-react-selection-example="checkbox-group/validation"] iframe');
  await preview.scrollIntoViewIfNeeded();
  const demo = preview.contentFrame();
  await expect(demo.locator('html')).toHaveAttribute('data-vf-theme', 'light');
  const submit = demo.getByRole('button', { name: 'Generate report' });
  const overview = demo.getByRole('checkbox', { name: 'Overview' });
  await submit.click();
  await expect(demo.getByRole('alert')).toHaveText('Choose at least one section.');
  await expect(overview).toHaveAttribute('aria-invalid', 'true');
  await overview.check();
  await expect(overview).not.toHaveAttribute('aria-invalid', 'true');
  await submit.click();
  await expect(demo.getByRole('status')).toHaveText('Report includes: Overview');
  await page.screenshot({ path: testInfo.outputPath('selection-checkbox-group-desktop-light.png') });
  await page.locator('#vf-react-theme').selectOption('dark');
  await expect(demo.locator('html')).toHaveAttribute('data-vf-theme', 'dark');
  await expect(demo.locator('html')).toHaveCSS('color-scheme', 'dark');
  await page.setViewportSize({ width: 390, height: 844 });
  await preview.scrollIntoViewIfNeeded();
  expect(await demo.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: testInfo.outputPath('selection-checkbox-group-mobile-dark.png') });

  await page.goto('/next/react/patterns/radio-group/');
  const plans = page.locator('[data-vf-docs-react-selection-example="radio-group/plans"] iframe');
  await plans.scrollIntoViewIfNeeded();
  const radio = plans.contentFrame();
  await expect(radio.locator('html')).toHaveAttribute('data-vf-theme', 'dark');
  await radio.getByRole('radio', { name: /Business/ }).check();
  await expect(radio.getByRole('status')).toHaveText('Business: $59 per month.');
  await radio.getByRole('button', { name: 'Restore original plan' }).click();
  await expect(radio.getByRole('radio', { name: /Team/ })).toBeChecked();
  expect(await radio.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: testInfo.outputPath('selection-radio-group-mobile-dark.png') });
});

test('React Chip guide uses public components and supports independent selection/removal', async ({ page }) => {
  await page.goto('/next/react/components/chip/');
  const guide = page.locator('[data-vf-docs-react-chip]');
  await expect(guide.getByRole('heading', { name: 'Chip', level: 1 })).toBeVisible();
  await expect(guide.locator('section[aria-labelledby="react-chip-setup"] pre code')).toContainText("@vyrnforge/react/chip");
  const selectionFrame = guide.locator('[data-vf-docs-react-chip-example="chip/selection"] iframe');
  await selectionFrame.scrollIntoViewIfNeeded();
  const selection = selectionFrame.contentFrame();
  const filter = selection.getByRole('button', { name: 'Assigned to me' });
  await expect(filter).toHaveAttribute('aria-pressed', 'false');
  await filter.focus();
  await page.keyboard.press('Space');
  await expect(filter).toHaveAttribute('aria-pressed', 'true');
  await expect(selection.getByRole('button', { name: 'Unavailable' })).toBeDisabled();
  const removalFrame = guide.locator('[data-vf-docs-react-chip-example="chip/removal"] iframe');
  await removalFrame.scrollIntoViewIfNeeded();
  const removal = removalFrame.contentFrame();
  const remove = removal.getByRole('button', { name: 'Remove Design' });
  await remove.focus();
  await page.keyboard.press('Enter');
  await expect(remove).toHaveCount(0);
  await expect(removal.getByRole('button', { name: 'Remove Build' })).toBeFocused();
  await expect(removal.getByRole('button', { name: 'Build', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Chip API', exact: true }).click();
  await expect(page.locator('[data-vf-docs-react-api="chip"]')).toContainText('export type ChipProps');
});

test('React Chip responsive and forced-colors examples retain readable labels and independent targets', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.goto('/next/react/examples/chip/removal/');
  const chip = page.locator('[data-vf-chip]').first();
  const remove = page.getByRole('button', { name: 'Remove Design' });
  await expect(remove).toBeVisible();
  expect(await remove.evaluate(el => el.getBoundingClientRect().width)).toBeGreaterThanOrEqual(24);
  await expect(chip).toHaveCSS('transition-duration', '0s');
  await page.locator('html').evaluate(el => { el.dir = 'rtl'; el.dataset.vfTheme = 'dark'; });
  expect(await page.locator('body').evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: test.info().outputPath('chip-rtl-forced-colors.png'), fullPage: true });
});


test('React Chip actual-size appearance, artwork and removal evidence in light and dark', async ({ page }, testInfo) => {
  for (const [theme, width, height] of [['light', 1280, 720], ['dark', 390, 844]]) {
    await page.setViewportSize({ width, height });
    for (const example of ['appearance', 'artwork', 'removal']) {
      await page.goto('/next/react/examples/chip/' + example + '/');
      await page.locator('html').evaluate((el, value) => { el.dataset.vfTheme = value; }, theme);
      await expect(page.locator('[data-vf-chip]').first()).toBeVisible();
      expect(await page.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      await page.screenshot({ path: testInfo.outputPath('chip-' + example + '-' + theme + '.png') });
    }
  }
});


test('React Chip navigation and removal remain separate native actions', async ({ page }) => {
  await page.goto('/next/react/examples/chip/links/');
  const link = page.getByRole('link', { name: 'Project link', exact: true });
  const remove = page.getByRole('button', { name: 'Remove Project link' });
  await expect(link).toHaveAttribute('href', '#chip-destination');
  await expect(link.locator('button')).toHaveCount(0);
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#chip-destination$/);
  await remove.focus();
  await page.keyboard.press('Enter');
  await expect(link).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Restore link' })).toBeFocused();
  await expect(page.getByRole('link', { name: 'Unavailable link' })).toHaveAttribute('aria-disabled', 'true');
  await page.goto('/next/react/examples/chip/action-removal/');
  const primary = page.getByRole('button', { name: 'Design', exact: true });
  const chip = primary.locator('..');
  const removeDesign = page.getByRole('button', { name: 'Remove Design' });
  const mark = removeDesign.locator('[data-vf-chip-default-remove]');
  await expect(primary).toBeVisible();
  const primaryBounds = await primary.boundingBox();
  const removalBounds = await removeDesign.boundingBox();
  expect(primaryBounds.x + primaryBounds.width).toBeGreaterThanOrEqual(removalBounds.x + removalBounds.width);
  // Both the leading surface and its trailing gutter activate independently of removal.
  await page.mouse.click(primaryBounds.x + 3, primaryBounds.y + primaryBounds.height / 2);
  await page.mouse.click((removalBounds.x + removalBounds.width + primaryBounds.x + primaryBounds.width) / 2, primaryBounds.y + primaryBounds.height / 2);
  await expect(page.getByRole('status')).toHaveText('Design activations: 2');
  await page.getByRole('button', { name: 'Remove Draft' }).click();
  await expect(page.getByRole('status')).toHaveText('Design activations: 2');
  await expect(primary).toBeVisible();
  await expect(chip).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove Draft' })).toHaveCount(0);
  await mark.click();
  await expect(chip).toHaveCount(0);
  await expect(primary).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText('Design activations: 2');
});

test('Old Chip playground route redirects to the shared guide playground', async ({ page }) => {
  await page.goto('/next/react/examples/chip/playground/');
  await expect(page).toHaveURL(/\/next\/react\/components\/chip\/#react-chip-playground$/);
  await expect(page.locator('[data-vf-docs-component-playground="Chip"]')).toBeVisible();
});


test('Chip guide teaches capabilities in contextual sections and renders intrinsic-size comparisons', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/chip/');
  const guide = page.locator('[data-vf-docs-react-chip]');
  for (const title of ['Basic chip', 'Actions', 'Adornment', 'Colors', 'Sizes', 'Multiline', 'Chip arrays', 'Playground']) {
    await expect(guide.getByRole('heading', { level: 2, name: title, exact: true })).toBeVisible();
  }
  await expect(guide.getByRole('heading', { name: 'Basic chip', exact: true })).toHaveCount(1);
  const basic = guide.locator('[data-vf-docs-react-chip-example="chip/basic"] iframe');
  await basic.scrollIntoViewIfNeeded();
  const chips = basic.contentFrame().locator('[data-vf-chip]');
  await expect(chips).toHaveCount(2);
  await expect(chips.nth(0)).toHaveAttribute('data-vf-chip-variant', 'filled');
  await expect(chips.nth(1)).toHaveAttribute('data-vf-chip-variant', 'outlined');
  expect(await chips.nth(0).evaluate(el => el.getBoundingClientRect().width)).toBeLessThan(160);
  await page.screenshot({ path: testInfo.outputPath('chip-guide-desktop.png') });
  await page.goto('/next/react/examples/chip/multiline/');
  const multiline = page.locator('[data-vf-chip-wrap]');
  const single = page.locator('[data-vf-chip]').first();
  expect(await multiline.evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThan(await single.evaluate(el => el.getBoundingClientRect().height));
  await page.screenshot({ path: testInfo.outputPath('chip-multiline-desktop.png') });
});


test('React Chip guide exposes circular default and unchanged custom removal artwork', async ({ page }, testInfo) => {
  for (const theme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: theme });
    await page.setViewportSize({ width: 760, height: 260 });
    await page.goto('/next/react/examples/chip/deletable/');
    await page.locator('html').evaluate((el, value) => { el.dataset.vfTheme = value; }, theme);
    const mark = page.locator('[data-vf-chip-default-remove]');
    await expect(mark).toHaveCount(2);
    await expect(mark.first()).toHaveCSS('border-radius', '50%');
    await expect(mark.locator('svg[data-vf-icon]')).toHaveCount(2);
    await page.screenshot({ path: testInfo.outputPath('chip-deletable-' + theme + '.png') });
    await page.goto('/next/react/examples/chip/custom-delete/');
    await expect(page.locator('[data-vf-chip-remove] [data-vf-icon]')).toHaveCount(2);
    await expect(page.locator('[data-vf-chip-default-remove]')).toHaveCount(0);
    const custom = page.locator('[data-vf-chip-remove]').first();
    await custom.hover();
    expect(await custom.evaluate(el => getComputedStyle(el, '::before').borderRadius)).toBe('50%');
    await expect(custom).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await page.screenshot({ path: testInfo.outputPath('chip-custom-delete-' + theme + '.png') });
  }
});


test('React Loading guide focuses on indeterminate and custom indicators', async ({ page }) => {
  await page.goto('/next/react/patterns/loading/');
  const playground = page.locator('[data-vf-docs-component-playground="Loading"]');
    await playground.getByRole('tab', { name: 'All properties' }).click();
  await expect(playground.locator('[data-vf-loading-indicator]')).toBeVisible();
  await expect(playground.getByRole('radio', { name: 'placeholder', exact: true })).toHaveCount(0);
  await expect(playground.getByRole('radio', { name: 'progress', exact: true })).toHaveCount(0);
  await playground.getByRole('radio', { name: 'custom', exact: true }).check();
  await expect(playground.locator('[data-vf-loading-custom] svg')).toBeVisible();
  await page.goto('/next/react/api/patterns/loading/');
  await expect(page.getByRole('heading', { name: 'Loading API', exact: true })).toBeVisible();
});

test('React Skeleton and Progress have independent playgrounds and native semantics', async ({ page }) => {
  await page.goto('/next/react/components/skeleton/');
  const skeleton = page.locator('[data-vf-docs-component-playground="Skeleton"]');
    await skeleton.getByRole('tab', { name: 'All properties' }).click();
  const shape = skeleton.locator('[data-vf-skeleton]');
  await expect(shape).toHaveCSS('block-size', '12px');
  await expect(shape).toHaveAttribute('aria-hidden', 'true');
  await skeleton.getByRole('radio', { name: 'circle', exact: true }).check();
  expect(await shape.evaluate(el => getComputedStyle(el).inlineSize === getComputedStyle(el).blockSize)).toBe(true);
  await skeleton.getByRole('radio', { name: 'none', exact: true }).check();
  await expect(shape).toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await skeleton.getByRole('radio', { name: 'wave', exact: true }).check();
  await expect(shape).toHaveCSS('animation-name', 'none');
  await page.goto('/next/react/api/components/skeleton/');
  await expect(page.getByRole('heading', { name: 'Skeleton API', exact: true })).toBeVisible();
  await page.goto('/next/react/components/progress/');
  const playground = page.locator('[data-vf-docs-component-playground="Progress"]');
    await playground.getByRole('tab', { name: 'All properties' }).click();
  const progress = playground.getByRole('progressbar', { name: 'Uploading file' });
  await expect(progress).toHaveJSProperty('value', 48);
  await playground.getByRole('checkbox', { name: 'Indeterminate' }).check();
  await expect(progress).not.toHaveAttribute('value');
  await page.goto('/next/react/api/components/progress/');
  await expect(page.getByRole('heading', { name: 'Progress API', exact: true })).toBeVisible();
});

test('React Backdrop guide reuses the shared playground and preserves an interactive underlying control', async ({ page }) => {
  await page.goto('/next/react/components/backdrop/');
  const playground = page.locator('[data-vf-docs-component-playground="Backdrop"]');
    await playground.getByRole('tab', { name: 'All properties' }).click();
  const scrim = playground.locator('[data-vf-backdrop]');
  await expect(scrim).toBeVisible();
  await expect(scrim).toHaveCSS('pointer-events', 'none');
  await playground.getByRole('button', { name: 'View statement' }).click();
  await expect(playground.getByRole('button', { name: 'View statement' })).toBeFocused();
  await playground.getByRole('checkbox', { name: 'Hidden' }).check();
  await expect(scrim).toBeHidden();
  await page.goto('/next/react/api/components/backdrop/');
  await expect(page.getByRole('heading', { name: 'Backdrop API', exact: true })).toBeVisible();
});


test('React Checkbox guide shows all sizes at actual scale', async ({ page }, testInfo) => {
  await page.goto('/next/react/components/checkbox/');
  const frame = page.locator('[data-vf-docs-react-selection-example="checkbox/sizes"] iframe');
  await frame.scrollIntoViewIfNeeded();
  const demo = frame.contentFrame();
  for (const [size, pixels] of [['sm', 20], ['md', 24], ['lg', 28]]) {
    const control = demo.getByRole('checkbox', { name: size + ' checked', exact: true });
    await expect(control).toHaveAttribute('data-vf-size', size);
    await expect.poll(() => control.evaluate(el => parseFloat(getComputedStyle(el, '::before').width))).toBe(pixels);
  }
  await frame.screenshot({ path: testInfo.outputPath('checkbox-guide-sizes.png') });
});

test('Status Indicator and Alert use shared playground with explicit announcement and independent dismissal', async ({page}) => {
  await page.goto('/next/react/components/status-indicator/');
  const status = page.locator('[data-vf-docs-component-playground="Status Indicator"]');
    await status.getByRole('tab', { name: 'All properties' }).click();
  await expect(status.locator('[data-vf-status-indicator]')).toHaveText('Connected');
  await status.getByRole('combobox',{name:'Severity'}).selectOption('critical');
  await expect(status.locator('[data-vf-status-indicator]')).toHaveAttribute('data-vf-feedback-severity','critical');
  await page.goto('/next/react/components/alert/');
  const alert = page.locator('[data-vf-docs-component-playground="Alert"]');
    await alert.getByRole('tab', { name: 'All properties' }).click();
  await alert.getByRole('combobox',{name:'Severity'}).selectOption('critical');
  await expect(alert.locator('[data-vf-alert-message]')).not.toHaveAttribute('role');
  await alert.getByRole('radio',{name:'assertive',exact:true}).check();
  await expect(alert.locator('[data-vf-alert-message]')).toHaveAttribute('role','alert');
  await alert.getByRole('checkbox',{name:'Dismissible'}).check();
  await alert.getByRole('button',{name:'Dismiss feedback'}).click();
  await expect(alert.locator('[data-vf-alert]')).toHaveCount(0);
  await expect(alert.getByRole('button',{name:'Restore message'})).toBeFocused();
});

test('React feedback modal and Toast guides use native interaction and shared playgrounds', async ({ page }) => {
  test.setTimeout(90_000);
  for (const [id, title, role, close] of [
    ['dialog', 'Dialog', 'dialog', 'Close'],
    ['alert-dialog', 'AlertDialog', 'alertdialog', 'Cancel'],
    ['drawer', 'Drawer', 'dialog', 'Close'],
  ]) {
    await page.goto('/next/react/components/' + id + '/');
    const playground = page.locator('[data-vf-docs-react-' + id + '] [data-vf-docs-component-playground]');
    await playground.getByRole('tab', { name: 'All properties' }).click();
    const trigger = playground.getByRole('button', { name: 'Open ' + id.replace('-', ' ') });
    await trigger.click();
    const modal = playground.getByRole(role);
    await expect(modal).toBeVisible();
    await expect(modal.locator('[data-vf-dialog-header]')).toBeVisible();
    await expect(modal.locator('[data-vf-dialog-body]')).toBeVisible();
    await expect(modal.locator('[data-vf-dialog-footer]')).toBeVisible();
    expect(await modal.evaluate(element => element.matches(':modal'))).toBe(true);
    await modal.getByRole('button', { name: close, exact: true }).click();
    await expect(modal).toBeHidden();
    await expect(trigger).toBeFocused();
  }
  await page.goto('/next/react/components/toast/');
  const toast = page.locator('[data-vf-docs-component-playground="Toast"]');
    await toast.getByRole('tab', { name: 'All properties' }).click();
  await toast.getByRole('checkbox', { name: 'Persistent' }).check();
  await toast.getByRole('button', { name: 'Show notification' }).click();
  const toastMessage = toast.locator('[data-vf-toast-root]');
  await expect(toastMessage).toBeVisible();
  await expect(toastMessage).toHaveAttribute('role', 'status');
  await toast.getByRole('button', { name: 'Dismiss notification' }).click();
  await expect(toastMessage).toHaveCount(0);
});
test('Feedback composition guides have executable examples and no fictional package API', async ({ page }) => {
  for (const id of ['banner', 'empty-state', 'inline-feedback', 'feedback-composition']) {
    await page.goto('/next/react/patterns/' + id + '/');
    const guide = page.locator('[data-vf-docs-react-' + id + ']');
    await expect(guide).toBeVisible();
    await expect(guide.locator('iframe')).toHaveCount(id === 'feedback-composition' ? 4 : 1);
    await expect(guide.locator('iframe').first().contentFrame().locator('#root')).not.toBeEmpty();
    await expect(guide.getByRole('link', { name: /public React API/ })).toHaveCount(0);
  }
});

test('Feedback recovery and notification examples retain application-owned state', async ({ page }) => {
  await page.goto('/next/react/patterns/feedback-composition/');
  const undoFrame = page.locator('[data-vf-docs-react-feedback-composition-example="feedback-composition/undo"] iframe');
  await undoFrame.scrollIntoViewIfNeeded();
  const undo = undoFrame.contentFrame();
  await undo.getByRole('button', { name: 'Archive example report' }).click();
  await expect(undo.getByRole('button', { name: 'Undo archive' })).toBeFocused();
  await undo.getByRole('button', { name: 'Undo archive' }).click();
  await expect(undo.getByRole('button', { name: 'Archive example report' })).toBeFocused();
  const historyFrame = page.locator('[data-vf-docs-react-feedback-composition-example="feedback-composition/notification-history"] iframe');
  await historyFrame.scrollIntoViewIfNeeded();
  const history = historyFrame.contentFrame();
  await history.getByRole('button', { name: 'Complete example export' }).click();
  await expect(history.getByRole('list')).toContainText('Example export 1 is ready.');
  await history.getByRole('button', { name: 'Dismiss notification' }).click();
  await expect(history.getByRole('list')).toContainText('Example export 1 is ready.');
});

test('structured Dialog playground keeps footer available with long content and short viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto('/next/react/components/dialog/');
  const playground = page.locator('[data-vf-docs-react-dialog] [data-vf-docs-component-playground]');
    await playground.getByRole('tab', { name: 'All properties' }).click();
  await playground.getByRole('checkbox', { name: 'Section dividers' }).check();
  await playground.getByRole('checkbox', { name: 'Long content' }).check();
  const trigger = playground.getByRole('button', { name: 'Open dialog' });
  await trigger.click();
  const modal = playground.getByRole('dialog');
  const body = modal.locator('[data-vf-dialog-body]');
  await expect(modal.locator('[data-vf-dialog-header]')).toHaveAttribute('data-vf-dialog-divider', '');
  await expect(modal.locator('[data-vf-dialog-footer]')).toHaveAttribute('data-vf-dialog-divider', '');
  await expect(modal.locator('[data-vf-dialog-footer]')).toHaveCSS('pointer-events', 'auto');
  await expect(modal.locator('[data-vf-dialog-header]')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  expect(await body.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
  await modal.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(modal).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('Dialog playground supports omitting both presentational regions without losing accessible name', async ({ page }) => {
  await page.goto('/next/react/components/dialog/');
  const playground = page.locator('[data-vf-docs-react-dialog] [data-vf-docs-component-playground]');
    await playground.getByRole('tab', { name: 'All properties' }).click();
  await playground.getByRole('checkbox', { name: 'Header', exact: true }).uncheck();
  await playground.getByRole('checkbox', { name: 'Footer', exact: true }).uncheck();
  const trigger = playground.getByRole('button', { name: 'Open dialog' });
  await trigger.click();
  const modal = playground.getByRole('dialog', { name: 'Details' });
  await expect(modal).toBeVisible();
  await expect(modal.locator('[data-vf-dialog-header], [data-vf-dialog-footer]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(trigger).toBeFocused();
});
