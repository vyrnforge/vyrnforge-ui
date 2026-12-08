import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

test('Overlay utility uses one shared guide and real public React surface CSS', async ({ page }) => {
  const manifest = JSON.parse(readFileSync('dist/docs/next/react/site-manifest.json', 'utf8'));
  expect(manifest.utilities).toContainEqual({
    id: 'overlay', route: 'utilities/overlay/',
    source: 'documentation/utilities/overlay.md',
    publicComponents: ['popover', 'tooltip', 'preview-card', 'dialog', 'alert-dialog', 'drawer'],
  });
  const html = readFileSync('dist/docs/next/react/utilities/overlay/index.html', 'utf8');
  expect(html).toContain('assets/docs.css');
  for (const id of ['popover', 'tooltip', 'preview-card', 'dialog', 'drawer'])
    expect(html).toContain('components/' + id + '/' + id + '.css');
  await page.goto('/next/react/utilities/overlay/');
  const utility = page.locator('[data-vf-docs-react-overlay-utility]');
  await expect(utility).toBeVisible();
  await expect(utility.getByRole('heading', { name: 'Overlay utility' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Documentation' })
    .getByRole('link', { name: 'Overlay' })).toHaveAttribute('aria-current', 'page');
  await expect(utility.getByText('not a public', { exact: false })).toBeVisible();
  const sourceLink = utility.getByRole('link', { name: 'Popover React source' });
  await expect(sourceLink).toHaveAttribute('href',
    /github\.com\/vyrnforge\/vyrnforge-ui\/blob\/main\/.*\/popover\/react\/index\.ts$/);
  const exampleSource = await utility.locator('.vf-docs-source-disclosure pre code').textContent();
  expect(exampleSource).toContain('<PopoverTrigger');
  expect(exampleSource).toContain('data-vf-button');
  await expect(utility.locator('[data-vf-docs-overlay-stage] [data-vf-popover-trigger]')).toHaveAttribute('data-vf-button', '');
  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('overlay');
  await expect(page.locator('[data-vf-docs-react-results]')).toContainText('Overlay utility');
});

test('Overlay utility exercises native popover, tooltip, preview, Dialog and Drawer', async ({ page }, testInfo) => {
  await page.goto('/next/react/utilities/overlay/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  const stage = page.locator('[data-vf-docs-overlay-stage]');
  const kind = page.locator('#overlay-kind');

  await page.locator('#overlay-placement').selectOption('top-end');
  await page.locator('#overlay-elevation').selectOption('strong');
  await page.locator('#overlay-theme').selectOption('dark');
  await page.locator('#overlay-direction').selectOption('rtl');
  await expect(stage).toHaveAttribute('dir', 'rtl');
  await expect(stage).toHaveAttribute('data-vf-theme', 'dark');
  const shadows = await stage.evaluate((element) => {
    const css = getComputedStyle(element);
    return [css.getPropertyValue('--vf-shadow-popover').trim(), css.getPropertyValue('--vf-shadow-lg').trim()];
  });
  expect(shadows[0]).toBe(shadows[1]);
  await expect(page.locator('[data-vf-docs-react-overlay-utility] .vf-docs-source-disclosure')).toContainText('tokens={{ shadow: { popover: tokens.shadow.lg } }}');
  await stage.scrollIntoViewIfNeeded();
  await stage.getByRole('button', { name: 'Open Popover' }).click();
  const popover = page.locator('[data-vf-popover-content]');
  await expect(popover).toBeVisible();
  await expect(popover).toHaveAttribute('data-vf-placement', 'top-end');
  expect(await popover.evaluate((element) => element.matches(':popover-open'))).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('overlay-utility-dark-rtl-popover-desktop.png') });
  await page.keyboard.press('Escape');
  await expect(popover).not.toBeVisible();

  await kind.selectOption('tooltip');
  await expect(page.locator('#overlay-elevation')).toBeDisabled();
  await stage.getByRole('button', { name: 'Explain this control' }).focus();
  await expect(page.locator('[data-vf-tooltip-content]')).toBeVisible();
  await stage.getByRole('button', { name: 'Explain this control' }).evaluate((element) => element.blur());
  await kind.selectOption('preview-card');
  await stage.getByRole('button', { name: 'Preview profile' }).focus();
  await expect(page.locator('[data-vf-preview-card-content]')).toBeVisible();

  await kind.selectOption('dialog');
  await expect(page.locator('#overlay-placement')).toBeDisabled();
  await stage.getByRole('button', { name: 'Open Dialog' }).click();
  const dialog = page.locator('dialog[data-vf-dialog-root]');
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((element) => element.matches(':modal'))).toBe(true);
  await dialog.getByRole('button', { name: 'Close Dialog' }).click();
  await expect(dialog).not.toBeVisible();

  await kind.selectOption('drawer');
  await stage.getByRole('button', { name: 'Open Drawer' }).click();
  const drawer = page.locator('dialog[data-vf-drawer-root]');
  await expect(drawer).toBeVisible();
  await expect(drawer).toHaveAttribute('data-vf-placement', 'end');
  await drawer.getByRole('button', { name: 'Close Drawer' }).click();
  await expect(drawer).not.toBeVisible();
});

test('Overlay workbench remains usable at 320px and 200% text', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto('/next/react/utilities/overlay/');
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  const stage = page.locator('[data-vf-docs-overlay-stage]');
  await stage.scrollIntoViewIfNeeded();
  await stage.getByRole('button', { name: 'Open Popover' }).click();
  await expect(page.locator('[data-vf-popover-content]')).toBeVisible();
  const width = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth,
  }));
  expect(width.page).toBeLessThanOrEqual(width.viewport + 1);
  await page.screenshot({ path: testInfo.outputPath('overlay-utility-320px-200pct-popover.png') });
});

test('Motion utility is shared, discoverable and binds real public Web tokens', async ({ page }) => {
  const manifest = JSON.parse(readFileSync('dist/docs/next/react/site-manifest.json', 'utf8'));
  expect(manifest.utilities).toContainEqual({
    id: 'motion', route: 'utilities/motion/',
    source: 'documentation/utilities/motion.md',
    publicComponents: ['button', 'switch', 'disclosure', 'tabs', 'toast'],
    tokens: ['--vf-control-motion-duration', '--vf-motion-duration-enter', '--vf-motion-easing-standard',
      '--vf-motion-duration-loading-spin', '--vf-motion-duration-loading-shimmer',
      '--vf-motion-easing-loading'],
  });
  const html = readFileSync('dist/docs/next/react/utilities/motion/index.html', 'utf8');
  expect(html).toContain('assets/docs.css');
  expect(html).toContain('components/switch/switch.css');
  expect(html).toContain('/styles/foundation.css');
  expect(html).toContain('data-vf-docs-react-motion-utility');
  await page.goto('/next/react/utilities/motion/');
  const utility = page.locator('[data-vf-docs-react-motion-utility]');
  await expect(utility).toBeVisible();
  await expect(utility.getByRole('heading', { name: 'Motion utility' })).toBeVisible();
  await expect(utility.getByRole('heading', { name: 'Native Web usage' })).toHaveCount(0);
  await expect(utility.locator('[data-vf-docs-motion-effects] pre')).toContainText('<Motion effect=');
  const guideSources = await utility.locator('article pre code').allTextContents();
  expect(guideSources.join('\n')).not.toContain('<div data-vf-motion=');
  await expect(page.getByRole('navigation', { name: 'Documentation' })
    .getByRole('link', { name: 'Motion' })).toHaveAttribute('aria-current', 'page');
  const tokenGuide = utility.locator('section[aria-labelledby="motion-existing-reusable-tokens"]');
  for (const role of ['controlDuration', 'entranceDuration', 'standardEasing',
    'loadingSpinDuration', 'loadingShimmerDuration', 'loadingEasing']) {
    await expect(tokenGuide).toContainText('tokens.motion.' + role);
  }
  await expect(tokenGuide).not.toContainText('--vf-control-motion-duration');
  await expect(utility.getByRole('heading', { name: 'Native Web customization' })).toHaveCount(0);
  expect(guideSources.join('\n')).not.toContain('--vf-control-motion-duration:');
  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('reduced motion');
  await expect(page.locator('[data-vf-docs-react-results]')).toContainText('Motion utility');
});

test('Motion tokens affect switch geometry while action paint and state remain immediate', async ({ page }, testInfo) => {
  await page.goto('/next/react/utilities/motion/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  const stage = page.locator('[data-vf-docs-motion-stage]');
  const button = stage.getByRole('button', { name: 'Run action' });
  const toggle = stage.getByRole('switch', { name: 'Option' });
  const durations = await stage.evaluate((node) => {
    const button = node.querySelector('button[data-vf-button]');
    const toggle = node.querySelector('[data-vf-switch-thumb]');
    return [getComputedStyle(button).transitionDuration, getComputedStyle(toggle).transitionDuration];
  });
  expect(durations[0]).toBe('0s');
  expect(durations[1]).toContain('0.12s');
  await page.locator('#motion-duration').selectOption('fast');
  await page.locator('#motion-easing').selectOption('linear');
  await expect(stage).toHaveCSS('--vf-control-motion-duration', '80ms');
  await expect(stage).toHaveCSS('--vf-motion-easing-standard', 'linear');
  const source = page.locator('[data-vf-docs-react-motion-utility] details').filter({ hasText: 'View React token customization' });
  await expect(source.locator('pre')).toContainText('motion={{ controlDuration: "80ms", standardEasing: "linear" }}');
  await expect(source.locator('pre')).not.toContainText('--vf-');
  const customized = await stage.evaluate((node) => {
    const button = node.querySelector('button[data-vf-button]');
    const toggle = node.querySelector('[data-vf-switch-thumb]');
    return [getComputedStyle(button).transitionDuration, getComputedStyle(toggle).transitionDuration];
  });
  expect(customized[0]).toBe('0s');
  expect(customized[1]).toContain('0.08s');
  await button.click();
  await expect(stage.locator('[data-vf-docs-motion-feedback]')).toContainText('Actions: 1');
  await toggle.check();
  await expect(stage.locator('[data-vf-docs-motion-feedback]')).toContainText('Switch: on');
  await page.locator('#motion-theme').selectOption('dark');
  await expect(stage).toHaveAttribute('data-vf-theme', 'dark');
  await stage.getByRole('button', { name: 'Start busy' }).click();
  await expect(stage.getByRole('button', { name: 'Busy', exact: true })).toHaveAttribute('aria-busy', 'true');
  const spinner = await stage.getByRole('button', { name: 'Busy', exact: true }).evaluate((node) => {
    const css = getComputedStyle(node, '::before');
    return { duration: css.animationDuration, name: css.animationName };
  });
  expect(spinner.name).toContain('vf-loading-spin');
  expect(spinner.duration).toContain('0.7s');
  await page.screenshot({ path: testInfo.outputPath('motion-react-dark-custom-controls.png') });
  await stage.getByRole('button', { name: 'Stop busy' }).click();
  await expect(stage.getByRole('button', { name: 'Ready' })).not.toHaveAttribute('aria-busy', 'true');
});

test('Motion reduced preference disables visual movement but leaves state and loading meaning intact', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/next/react/utilities/motion/');
  const stage = page.locator('[data-vf-docs-motion-stage]');
  await page.locator('#motion-duration').selectOption('fast');
  const controls = await stage.evaluate((node) => {
    const button = node.querySelector('button[data-vf-button]');
    const toggle = node.querySelector('[data-vf-switch-thumb]');
    return [getComputedStyle(button).transitionDuration, getComputedStyle(toggle).transitionDuration];
  });
  expect(controls).toEqual(['0s', '0s']);
  await stage.getByRole('button', { name: 'Run action' }).click();
  await stage.getByRole('switch', { name: 'Option' }).check();
  await expect(stage.locator('[data-vf-docs-motion-feedback]')).toContainText('Actions: 1. Switch: on.');
  await stage.getByRole('button', { name: 'Start busy' }).click();
  const busy = stage.getByRole('button', { name: 'Busy', exact: true });
  await expect(busy).toHaveAttribute('aria-busy', 'true');
  const animation = await busy.evaluate((node) => getComputedStyle(node, '::before').animationName);
  expect(animation).toBe('none');
});

test('Motion utility keeps its live controls usable at 320px and 200% text', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto('/next/react/utilities/motion/');
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  const stage = page.locator('[data-vf-docs-motion-stage]');
  await stage.scrollIntoViewIfNeeded();
  await stage.getByRole('button', { name: 'Run action' }).click();
  await expect(stage.locator('[data-vf-docs-motion-feedback]')).toContainText('Actions: 1');
  await page.locator('#motion-entrance-duration').selectOption('slow');
  await expect(page.locator('[data-vf-docs-motion-preview]')).toHaveCSS('animation-duration', '0.48s');
  const widths = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(widths[0]).toBeLessThanOrEqual(widths[1] + 1);
  await page.screenshot({ path: testInfo.outputPath('motion-react-320px-200pct.png') });
});

test('Motion effects expose six reusable real-Web CSS recipes on multiple React targets', async ({ page }, testInfo) => {
  await page.goto('/next/react/utilities/motion/');
  const area = page.locator('[data-vf-docs-motion-effects]');
  await expect(area.getByRole('heading', { name: 'Reusable entrance effects' })).toBeVisible();
  const sample = page.locator('[data-vf-docs-motion-preview]');
  const list = [
    ['fade', 'vf-motion-enter-fade'],
    ['grow', 'vf-motion-enter-grow'],
    ['slide', 'vf-motion-enter-slide'],
    ['zoom', 'vf-motion-enter-zoom'],
    ['fade-slide', 'vf-motion-enter-fade-slide'],
    ['pop', 'vf-motion-enter-pop'],
  ];
  await expect(sample).toHaveCSS('animation-duration', '0.32s');
  await page.locator('#motion-entrance-duration').selectOption('slow');
  await expect(sample).toHaveCSS('animation-duration', '0.48s');
  await page.locator('#motion-entrance-duration').selectOption('default');
  for (const [effect, animation] of list) {
    await page.locator('#motion-effect').selectOption(effect);
    await expect(sample).toHaveAttribute('data-vf-motion', effect);
    await expect.poll(async () => sample.evaluate((node) => getComputedStyle(node).animationName))
      .toBe(animation);
  }
  await page.locator('#motion-effect').selectOption('slide');
  await page.locator('#motion-origin').selectOption('inline-start');
  await page.locator('#motion-direction').selectOption('ltr');
  const ltr = await sample.evaluate((node) => {
    const animation = node.getAnimations()[0];
    animation.pause();
    animation.currentTime = 0;
    return getComputedStyle(node).translate;
  });
  await page.locator('#motion-direction').selectOption('rtl');
  const rtl = await sample.evaluate((node) => {
    const animation = node.getAnimations()[0];
    animation.pause();
    animation.currentTime = 0;
    return getComputedStyle(node).translate;
  });
  expect(ltr).not.toBe(rtl);
  await page.locator('#motion-target').selectOption('button');
  await expect(sample.getByRole('button', { name: 'Sample action' })).toBeVisible();
  await sample.getByRole('button', { name: 'Sample action' }).click();
  await expect(area.locator('[data-vf-docs-motion-sample-status]')).toContainText('Sample actions: 1');
  await page.locator('#motion-target').selectOption('switch');
  await expect(area.locator('pre')).toContainText('<Switch id="example-switch"');
  await sample.getByRole('switch', { name: 'Option' }).check();
  await expect(area.locator('[data-vf-docs-motion-sample-status]')).toContainText('Switch: on.');
  await page.locator('#motion-target').selectOption('group');
  await expect(sample.getByRole('button', { name: 'Sample action' })).toBeVisible();
  await expect(sample.getByRole('switch', { name: 'Option' })).toBeChecked();
  await area.getByRole('button', { name: 'Replay effect' }).click();
  await expect(sample).toHaveAttribute('data-vf-motion-sample', 'group');
  await page.screenshot({ path: testInfo.outputPath('motion-reusable-effects-react.png') });
});

test('Motion effects respect reduced motion even with consumer timing overrides', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/next/react/utilities/motion/');
  await page.locator('#motion-duration').selectOption('fast');
  await page.locator('#motion-effect').selectOption('zoom');
  await page.locator('#motion-entrance-duration').selectOption('slow');
  const sample = page.locator('[data-vf-docs-motion-preview]');
  await expect(sample).toHaveCSS('animation-name', 'none');
  await expect(sample.getByRole('button', { name: 'Sample action' })).toBeVisible();
  await sample.getByRole('button', { name: 'Sample action' }).click();
  await expect(page.locator('[data-vf-docs-motion-sample-status]')).toContainText('Sample actions: 1');
  await page.locator('#motion-target').selectOption('switch');
  await sample.getByRole('switch', { name: 'Option' }).check();
  await expect(sample.getByRole('switch', { name: 'Option' })).toBeChecked();
});

test('React built-in component motion uses the scoped tokens and never delays state', async ({ page }, testInfo) => {
  await page.goto('/next/react/utilities/motion/');
  await expect(page.locator('html')).toHaveAttribute('data-vf-react-hydrated', 'true');
  const area = page.locator('[data-vf-docs-component-motion]');
  const trigger = area.getByRole('button', { name: 'Show details' });
  const panel = area.locator('[data-vf-disclosure-panel]');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toHaveCSS('animation-name', 'vf-motion-enter-reveal');
  await expect(panel).toHaveCSS('animation-duration', '0.32s');
  await trigger.click();
  await expect(panel).toBeHidden();
  await page.locator('#motion-component-duration').selectOption('slow');
  await trigger.click();
  await expect(panel).toHaveCSS('animation-duration', '0.48s');
  await area.getByRole('tab', { name: 'Details' }).click();
  const tabPanel = area.getByRole('tabpanel', { name: 'Details' });
  await expect(tabPanel).toHaveCSS('animation-name', 'vf-motion-enter-reveal');
  await expect(tabPanel).toHaveCSS('animation-duration', '0.48s');
  await area.getByRole('button', { name: 'Show notification' }).click();
  const toast = area.locator('[data-vf-toast-root]');
  await expect(toast).toHaveCSS('animation-name', 'vf-motion-enter-reveal');
  await expect(toast).toHaveCSS('animation-duration', '0.48s');
  await page.screenshot({ path: testInfo.outputPath('motion-built-in-react.png') });
  await area.getByRole('button', { name: 'Dismiss motion notification' }).click();
  await expect(toast).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(panel).toHaveCSS('animation-name', 'none');
  await expect(tabPanel).toHaveCSS('animation-name', 'none');
  await area.getByRole('button', { name: 'Show notification' }).click();
  await expect(toast).toHaveCSS('animation-name', 'none');
  await area.getByRole('button', { name: 'Dismiss motion notification' }).click();
  await expect(toast).toHaveCount(0);
  await trigger.click();
  await expect(panel).toBeHidden();
});

test('React Motion active disables decoration while preserving the existing child state and node', async ({ page }) => {
  await page.goto('/next/react/utilities/motion/');
  const area = page.locator('[data-vf-docs-motion-effects]');
  const sample = area.locator('[data-vf-docs-motion-preview]');
  const child = sample.getByRole('switch', { name: 'Option' });
  await child.check();
  await child.evaluate((node) => { node.dataset.motionIdentity = 'preserved'; });
  await area.getByRole('switch', { name: 'Enable effect' }).uncheck();
  await expect(sample).toHaveCSS('animation-name', 'none');
  await expect(child).toBeChecked();
  await expect(child).toHaveAttribute('data-motion-identity', 'preserved');
  await area.getByRole('switch', { name: 'Enable effect' }).check();
  await expect(sample).toHaveCSS('animation-name', 'vf-motion-enter-fade');
  await expect(child).toHaveAttribute('data-motion-identity', 'preserved');
});
