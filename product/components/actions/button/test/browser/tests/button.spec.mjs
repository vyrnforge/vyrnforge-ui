import { test, expect } from '@playwright/test';
import { build } from 'esbuild';
import { expectHiddenAndRestored, expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';

const port = process.env.VF_COMPONENT_PORT || 'web';

// Forced colors are user-agent owned. Compare real system paint in the
// same document, after transitions settle, rather than assuming RGB values.
async function expectSystemButtonPaint(button) {
  await expect(button).toBeVisible();
  const paint = await button.evaluate(el => {
    const probe = document.createElement('button');
    probe.style.cssText = 'color:ButtonText;background-color:ButtonFace;border:1px solid ButtonText;forced-color-adjust:auto';
    probe.textContent = 'System color probe';
    el.parentElement.append(probe);
    const read = node => {
      const style = getComputedStyle(node);
      return { foreground: style.color, background: style.backgroundColor, border: style.borderTopColor };
    };
    const expected = read(probe);
    probe.remove();
    return { expected, actual: read(el) };
  });
  expect(paint.actual).toEqual(paint.expected);
}

test.describe('Button real-browser contract', () => {
  test.skip(port !== 'web', 'Native Web contract evidence');

  test('Button uses scoped label sizes and preserves the control font override', async ({ page }) => {
    await page.goto('/components/button/web.html');
    const sizes = await page.evaluate(() => {
      const scope = document.createElement('section');
      scope.style.cssText = '--vf-font-size-sm: 17px; --vf-control-font-size: 18px; --vf-font-size-md: 19px';
      document.body.append(scope);
      const measure = attributes => {
        const node = document.createElement('button');
        for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
        scope.append(node);
        return getComputedStyle(node).fontSize;
      };
      const button = size => measure({ 'data-vf-action': '', 'data-vf-button': '', 'data-vf-size': size });
      return {
        labels: ['label-md', 'label-lg'].map(role => measure({ 'data-vf-typography': role })),
        actions: ['xs', 'sm', 'md', 'lg', 'xl'].map(button),
        legacy: measure({ 'data-vf-button': '', 'data-vf-size': 'sm' }),
      };
    });
    expect(sizes.labels).toEqual(['17px', '19px']);
    expect(sizes.actions).toEqual(['17px', '17px', '18px', '19px', '19px']);
    expect(sizes.legacy).toBe('17px');
  });

  test('prototype scoped Button geometry matches explicit nominal size across densities', async ({ page }) => {
    await page.goto('/components/button/web.html');
    const foundation = await build({
      entryPoints: ['packages/web/dist/styles/foundation.css'],
      bundle: true, write: false,
    });
    await page.addStyleTag({ content: foundation.outputFiles[0].text });
    const automatic = page.locator('#external-submit');
    const explicit = page.locator('#activation');
    await expect(automatic).not.toHaveAttribute('data-vf-size');
    await expect(automatic).toHaveCSS('min-height', '40px');
    await page.locator('html').evaluate(el => { el.dataset.vfDensity = 'compact'; });
    await expect(automatic).toHaveCSS('min-height', '32px');
    const geometry = (control) => control.evaluate(el => {
      const style = getComputedStyle(el);
      return [style.minHeight, style.paddingBlockStart, style.paddingInlineStart, style.columnGap, style.fontSize];
    });
    for (const density of ['comfortable', 'compact']) {
      await page.locator('html').evaluate((el, value) => { el.dataset.vfDensity = value; }, density);
      for (const [size, height] of [['sm', '32px'], ['md', '40px'], ['lg', '48px']]) {
        await page.locator('html').evaluate((el, value) => { el.dataset.vfControlSize = value; }, size);
        await expect(automatic).toHaveCSS('min-height', height);
        await expect(explicit).toHaveCSS('min-height', '40px');
        const inherited = await geometry(automatic);
        await automatic.evaluate((el, value) => { el.dataset.vfSize = value; }, size);
        expect(await geometry(automatic)).toEqual(inherited);
        await automatic.evaluate(el => { delete el.dataset.vfSize; });
      }
    }
    const group = page.locator('#grouped-specimens');
    await group.evaluate(el => { el.hidden = false; el.dataset.vfControlSize = 'sm'; });
    const nested = page.locator('#joined-a');
    await expect(nested).toHaveCSS('min-height', '32px');
    await expect(automatic).toHaveCSS('min-height', '48px');
    await group.evaluate(el => { el.style.setProperty('--vf-control-height-sm', '35px'); });
    await expect(nested).toHaveCSS('min-height', '35px');
    await group.evaluate(el => { delete el.dataset.vfControlSize; });
    await expect(nested).toHaveCSS('min-height', '48px');
    await page.locator('html').evaluate(el => { delete el.dataset.vfControlSize; });
    await expect(automatic).toHaveCSS('min-height', '32px');
    await expect(explicit).toHaveCSS('min-height', '40px');
  });

  test('native activation, disabled, loading, forms, focus, accessibility, theme, direction, and media states', async ({ page, browserName }) => {
    await page.goto('/components/button/web.html');

    const small = page.getByRole('button', { name: 'Primary small' });
    const medium = page.getByRole('button', { name: 'Secondary medium' });
    const large = page.getByRole('button', { name: 'Ghost large' });
    await expect(small).toHaveCSS('box-sizing', 'border-box');
    await expect(small).toHaveCSS('height', '32px');
    await expect(medium).toHaveCSS('height', '40px');
    await expect(large).toHaveCSS('height', '48px');

    const activation = page.locator('#activation');
    await activation.click();
    await expect(page.locator('body')).toHaveAttribute('data-activations', '1');
    await activation.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await expect(page.locator('body')).toHaveAttribute('data-activations', '3');

    const disabled = page.locator('#disabled');
    await expect(disabled).toBeDisabled();
    await expect(disabled).not.toHaveAttribute('aria-disabled', 'true');
    const busy = page.locator('#busy');
    await expect(busy).toHaveAttribute('aria-busy', 'true');
    await expect(busy).toBeEnabled();
    await busy.click();
    await expect(page.locator('body')).toHaveAttribute('data-busy-activated', 'true');

    const loadingMotion = await busy.evaluate((element) => {
      const style = getComputedStyle(element, '::before');
      return {
        name: style.animationName,
        duration: style.animationDuration,
        timing: style.animationTimingFunction,
      };
    });
    expect(loadingMotion).toEqual({
      name: 'vf-loading-spin',
      duration: '0.7s',
      timing: 'linear',
    });

    await page.locator('#plain').click();
    await expect(page.locator('body')).not.toHaveAttribute('data-submitted', 'true');
    await page.locator('#submit').click();
    await expect(page.locator('body')).toHaveAttribute('data-submitted', 'true');
    expect(JSON.parse(await page.locator('body').getAttribute('data-form-data'))).toEqual([
      ['field', 'changed'],
      ['intent', 'submit'],
    ]);
    await page.locator('#external-submit').click();
    expect(JSON.parse(await page.locator('body').getAttribute('data-form-data'))).toEqual([
      ['field', 'changed'],
      ['intent', 'external'],
    ]);
    await page.locator('input[name="field"]').fill('new');
    await page.locator('#reset').click();
    await expect(page.locator('input[name="field"]')).toHaveValue('changed');

    await page.locator('#reset').focus();
    await page.keyboard.press('Tab');
    const plain = page.locator('#plain');
    await expect(plain).toBeFocused();
    await expect(plain).toHaveCSS('outline-style', 'solid');
    await expect(plain).toHaveCSS('outline-width', '2px');
    await expect(plain).toHaveCSS('outline-offset', '1px');
    await expect(plain).toHaveCSS('outline-color', 'rgb(20, 35, 55)');

    // Capture a known focused Button inside the padded visual matrix.
    await small.focus();
    await expect(small).toBeFocused();
    await expect(small).toHaveCSS('outline-style', 'solid');
    await expect(small).toHaveCSS('outline-width', '2px');

    await expectNoAxeViolations(page);

    if (browserName === 'chromium') {
      await expect(page.locator('[data-visual-matrix]')).toHaveScreenshot('button-visual-matrix.png');
      await page.screenshot({ path: test.info().outputPath('button-native-light.png'), fullPage: true });
    }

    // The public semantic token remains consumer-overrideable without !important.
    await activation.evaluate((element) => {
      element.style.setProperty('--vf-color-accent-background', 'rgb(12 34 56)');
    });
    await expect.poll(() => activation.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe('rgb(12, 34, 56)');
    await activation.evaluate((element) => {
      element.style.removeProperty('--vf-color-accent-background');
    });

    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await page.evaluate(() => {
      document.documentElement.dataset.vfTheme = 'dark';
      document.body.style.background = 'var(--vf-color-surface)';
      document.body.style.color = 'var(--vf-color-text)';
    });
    expect(await busy.evaluate((element) => getComputedStyle(element).colorScheme)).toContain('dark');
    await expectNoAxeViolations(page);
    if (browserName === 'chromium') {
      await page.screenshot({ path: test.info().outputPath('button-native-dark.png'), fullPage: true });
    }

    await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
    expect(await busy.evaluate((element) => getComputedStyle(element).direction)).toBe('rtl');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await busy.evaluate((element) => getComputedStyle(element).transitionDuration)).toBe('0s');
    expect(await busy.evaluate((element) => getComputedStyle(element, '::before').animationName)).toBe('none');

    await page.setViewportSize({ width: 320, height: 680 });
    const iconSpecimens = page.locator('#icon-specimens');
    await iconSpecimens.evaluate(el => { el.hidden = false; });
    await expect(iconSpecimens.getByRole('button', { name: 'Search', exact: true })).toBeVisible();
    const iconMatrix = await iconSpecimens.evaluate(el => ({
      width: el.scrollWidth,
      available: el.clientWidth,
    }));
    expect(iconMatrix.available).toBeGreaterThan(0);
    expect(iconMatrix.width).toBeLessThanOrEqual(iconMatrix.available + 1);
    // Forced colors must work without relying on reduced-motion preferences.
    await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'active' });
    expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
    await expect(small).toHaveCSS('transition-duration', '0s');
    const systemColors = await small.evaluate((element) => {
      const reference = document.createElement('span');
      reference.style.cssText = 'color:ButtonText;background:ButtonFace;forced-color-adjust:none';
      element.ownerDocument.body.append(reference);
      const expected = { color: getComputedStyle(reference).color, background: getComputedStyle(reference).backgroundColor };
      reference.remove();
      const actual = getComputedStyle(element);
      return { expected, actual: { color: actual.color, background: actual.backgroundColor } };
    });
    expect(systemColors.actual).toEqual(systemColors.expected);
    await expect(busy).toBeVisible();
    const borderWidth = await busy.evaluate((element) => parseFloat(getComputedStyle(element).borderTopWidth));
    expect(borderWidth).toBeGreaterThan(0);
    if (browserName === 'chromium') {
      await page.screenshot({ path: test.info().outputPath('button-native-forced-colors.png'), fullPage: true });
    }
  });
});

test.describe('React Button action slots and layout', () => {
  test.skip(port !== 'react', 'React Button contract');

  test('a standalone hidden button cannot receive focus', async ({ page }) => {
    await page.goto('/components/button/react.html');
    const hidden = page.locator('#react-hidden');
    await expect(hidden).toHaveCount(1);
    await expect(hidden).toHaveCSS('display', 'none');
    await hidden.evaluate(button => button.focus());
    await expect(hidden).not.toBeFocused();
  });

  test('loading follows rendered artwork and retains a single visible spinner', async ({ page }) => {
    await page.goto('/components/button/react.html');
    const button = page.locator('#react-optional-artwork');
    const label = button.locator('[data-vf-action-content]');
    const visible = button.locator('[data-vf-action-loader]:visible');
    await expect(visible).toHaveCount(1);
    await expect(label).toHaveCSS('opacity', '0');
    await expect(button).toHaveAccessibleName('Publish');
    await button.click();
    await expect(button.locator('[data-vf-action-leading] [data-vf-action-loader]')).toBeVisible();
    await expect(visible).toHaveCount(1);
    await expect(label).toHaveCSS('opacity', '1');
    await button.click();
    await expect(label).toHaveCSS('opacity', '0');
    await expect(visible).toHaveCount(1);
  });

  test('joined buttons keep the outer corners and skip hidden siblings', async ({ page }) => {
    await page.goto('/components/button/react.html');
    const group = page.locator('#react-joined');
    await expectHiddenAndRestored(group);
    const actions = group.getByRole('button');
    await expect(actions).toHaveCount(2);
    const first = actions.first();
    const last = actions.last();
    await expect(first).not.toHaveCSS('border-start-start-radius', '0px');
    await expect(first).toHaveCSS('border-start-end-radius', '0px');
    await expect(last).toHaveCSS('margin-inline-start', '-1px');
    await expect(last).not.toHaveCSS('border-end-end-radius', '0px');
    await group.evaluate(el => { el.dataset.vfButtonGroupOrientation = 'vertical'; });
    await expect(first).toHaveCSS('border-end-start-radius', '0px');
    await expect(last).toHaveCSS('margin-block-start', '-1px');
    await expect(last).toHaveCSS('margin-inline-start', '0px');
  });
});

test.describe('Button framework hydration', () => {
  for (const framework of ['react', 'angular', 'vue'].filter((candidate) => candidate === port)) {
    test(`${framework} hydrates native Button and FAB contracts`, async ({ page }) => {
      const errors = [];
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
      await page.goto(`/components/button/${framework}.html`);
      const button = page.locator(`#${framework}-button`);
      await expect(button).toHaveAttribute('data-vf-button', '');
      await expect(button).toHaveAttribute('aria-busy', 'true');
      await expect(button).toBeEnabled();
      await button.click();
      await expect(page.locator('body')).toHaveAttribute('data-activated', 'true');

      const consumerBusy = page.locator(`#${framework}-consumer-busy`);
      await expect(consumerBusy).toHaveAttribute('aria-busy', 'false');
      await expect(consumerBusy).not.toHaveAttribute('data-vf-loading', '');
      await expect(consumerBusy).toBeEnabled();

      const iconOnly = page.getByRole('button', { name: 'Search' });
      await expect(iconOnly).toHaveAttribute('data-vf-icon-only', '');
      await expect(iconOnly).toHaveAttribute('type', 'button');
      const iconBounds = await iconOnly.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return { width: rect.width, height: rect.height };
      });
      expect(iconBounds).toEqual({ width: 40, height: 40 });
      await expect(iconOnly).toHaveAttribute('data-vf-size', 'md');
      await expect(button).not.toHaveAttribute('data-vf-size');
      // This isolated hydration fixture loads component CSS, not the opt-in
      // application foundation. Bundle the real public foundation entrypoint.
      const foundation = await build({
        entryPoints: ['packages/web/dist/styles/foundation.css'],
        bundle: true, write: false,
      });
      const densityStyles = await page.addStyleTag({ content: foundation.outputFiles[0].text });
      await page.locator('html').evaluate(el => { el.dataset.vfDensity = 'compact'; });
      await expect(button).toHaveCSS('min-height', '32px');
      await expect(iconOnly).toHaveCSS('height', '40px');
      await page.locator('html').evaluate(el => { el.dataset.vfControlSize = 'lg'; });
      await expect(button).toHaveCSS('min-height', '48px');
      await expect(iconOnly).toHaveCSS('height', '40px');
      await expect(page.getByRole('button', { name: 'Floating bookmark' })).toHaveCSS('height', '64px');
      await expect(page.getByRole('button', { name: 'Create project' })).toHaveCSS('height', '56px');
      await page.locator('html').evaluate(el => { delete el.dataset.vfControlSize; delete el.dataset.vfDensity; });
      await densityStyles.evaluate(el => el.remove());
      await iconOnly.click();
      await expect(page.locator('body')).toHaveAttribute('data-icon-activated', 'true');

      const disabled = page.locator(`#${framework}-disabled`);
      await expect(disabled).toBeDisabled();
      await expect(disabled).not.toHaveAttribute('aria-disabled', 'true');
      await disabled.evaluate((element) => element.click());
      await expect(page.locator('body')).not.toHaveAttribute('data-disabled-activated', 'true');

      const form = page.locator(`#${framework}-form`);
      const field = form.locator('input[name="field"]');
      const submit = form.locator(`#${framework}-submit`);
      const reset = form.locator(`#${framework}-reset`);
      const plain = form.locator(`#${framework}-plain`);
      await expect(field).toHaveValue('changed');
      expect(await submit.getAttribute('type')).toBeNull(); // native default submit
      await expect(reset).toHaveAttribute('type', 'reset');
      await expect(plain).toHaveAttribute('type', 'button');
      await plain.click();
      await expect(page.locator('body')).not.toHaveAttribute('data-form-submitted', 'true');
      await field.fill('edited');
      await reset.click();
      await expect(field).toHaveValue('changed');
      await submit.click();
      await expect(page.locator('body')).toHaveAttribute('data-form-submitted', 'true');

      await expectNoAxeViolations(page, {
        include: [`#${framework}-button`, `#${framework}-consumer-busy`, `#${framework}-disabled`, `#${framework}-form`],
      });
      // The same hydrated fixture already contains both FAB specimens.
      await test.step('FAB geometry and independent loading semantics', async () => {
        const fab = page.getByRole('button', { name: 'Floating bookmark' });
        await expect(fab).toHaveAttribute('data-vf-fab', '');
        await expect(fab).toHaveAttribute('data-vf-icon-only', '');
        await expect(fab).toHaveAttribute('type', 'button');
        await expect(fab).toHaveAttribute('aria-busy', 'true');
        await expect(fab).toBeEnabled();
        await expect(fab).toHaveCSS('width', '64px');
        await expect(fab).toHaveCSS('height', '64px');
        const extended = page.getByRole('button', { name: 'Create project' });
        await expect(extended).toHaveAttribute('data-vf-fab', '');
        await expect(extended).not.toHaveAttribute('data-vf-icon-only', '');
        await expect(extended).toHaveCSS('height', '56px');
        await extended.focus();
        await expect(extended).toBeFocused();
        if (framework === 'react') {
          const flat = page.locator('#react-fab-flat');
          const raised = page.locator('#react-fab-raised');
          await expect(extended).not.toHaveCSS('box-shadow', 'none');
          await expect(flat).toHaveCSS('box-shadow', 'none');
          await raised.evaluate(node => {
            node.style.setProperty('--vf-shadow-lg', '0 0 11px red');
            node.style.setProperty('--vf-shadow-md', '0 0 7px red');
          });
          await expect(raised).toHaveCSS('box-shadow', /11px/);
          await raised.hover();
          await page.mouse.down();
          await expect(raised).toHaveCSS('box-shadow', /7px/);
          await page.mouse.up();
          await raised.evaluate(node => { node.disabled = true; });
          await expect(raised).toHaveCSS('box-shadow', 'none');
          await page.emulateMedia({ forcedColors: 'active' });
          await expect(extended).toHaveCSS('box-shadow', 'none');
        }
      });
      expect(errors.filter((error) => /hydration|mismatch/i.test(error))).toEqual([]);
      expect(pageErrors).toEqual([]);
    });
  }
});


test.describe('Button Group presentation (independent commands, native grouping)', () => {
  test.skip(port !== 'web', 'Canonical native Web CSS contract');

  test('joined and vertical actions keep individual Tab stops, logical corners, focus and disabled state', async ({ page }) => {
    await page.goto('/components/button/web.html');
    await page.locator('#grouped-specimens').evaluate(el => { el.hidden = false; });
    const joined = page.getByRole('group', { name: 'Document actions', exact: true });
    const buttons = joined.getByRole('button');
    await expect(buttons).toHaveCount(3);
    await expect(joined.getByRole('button', { name: 'Archive' })).toBeDisabled();
    expect(await page.locator('#joined-a').evaluate(el =>
      getComputedStyle(el).borderStartStartRadius)).not.toBe('0px');
    await expect(page.locator('#joined-b')).toHaveCSS('border-start-start-radius', '0px');
    expect(await page.locator('#joined-b').evaluate(el =>
      getComputedStyle(el).marginInlineStart)).toBe('-1px');

    const joinedIcons = page.getByRole('group', { name: 'Quick document actions' });
    const iconButtons = joinedIcons.getByRole('button');
    await expect(iconButtons).toHaveCount(2);
    for (const icon of await iconButtons.all()) {
      await expect(icon).toHaveAttribute('data-vf-icon-only', '');
      const box = await icon.evaluate(el => el.getBoundingClientRect());
      expect({ width: box.width, height: box.height }).toEqual({ width: 40, height: 40 });
    }
    await joinedIcons.evaluate(el => { el.style.inlineSize = '60px'; });
    for (const icon of await iconButtons.all()) {
      const box = await icon.evaluate(el => el.getBoundingClientRect());
      expect({ width: box.width, height: box.height }).toEqual({ width: 40, height: 40 });
    }
    await joinedIcons.evaluate(el => { el.style.removeProperty('inline-size'); });
    await iconButtons.first().hover();
    await expect(iconButtons.first()).toHaveCSS('z-index', '1');
    await iconButtons.last().focus();
    await expect(iconButtons.last()).toHaveCSS('z-index', '2');

    const vertical = page.getByRole('group', { name: 'Vertical actions' });
    await expect(vertical.getByRole('button')).toHaveCount(2);
    await expect(page.locator('#vertical-b')).toHaveCSS('margin-block-start', '-1px');
    await page.locator('#joined-a').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#joined-b')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#vertical-a')).toBeFocused(); // disabled Archive skipped
    await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
    expect(await page.locator('#joined-a').evaluate(el =>
      getComputedStyle(el).borderStartStartRadius)).not.toBe('0px');
    // The ordinary Button fixture is scanned in its own contract. Only the
    // newly revealed grouped specimens need a separate scan here.
    await expectNoAxeViolations(page, { include: '#grouped-specimens' });
    await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
    await page.locator('#joined-b').focus();
    await expect(page.locator('#joined-b')).toHaveCSS('z-index', '2');
    await expect(page.locator('#joined-b')).toHaveCSS('outline-style', 'solid');
    await page.locator('#joined-b').evaluate(el => el.blur());
    await page.locator('h1').first().hover();
    await expectSystemButtonPaint(page.locator('#joined-a'));
    await expectSystemButtonPaint(page.locator('#joined-b'));
  });
});


test.describe('Icon-only Button visual and native behavior', () => {
  test.skip(port !== 'web', 'Canonical Web style contract');

  test('square token-sized hit areas, named icons, disabled and busy states', async ({ page }) => {
    await page.goto('/components/button/web.html');
    await page.locator('#icon-specimens').evaluate(element => {
      element.hidden = false;
      Object.assign(element.style, {
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem', padding: '1rem',
      });
    });
    const expectedSizes = { 'icon-sm': 32, 'icon-md': 40, 'icon-lg': 48 };
    for (const [id, size] of Object.entries(expectedSizes)) {
      const button = page.locator('#' + id);
      const dimensions = await button.evaluate(element => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return { width: rect.width, height: rect.height, paddingLeft: style.paddingInlineStart,
          paddingRight: style.paddingInlineEnd };
      });
      expect(dimensions, id).toEqual({ width: size, height: size, paddingLeft: '0px', paddingRight: '0px' });
      await expect(button).toHaveAttribute('data-vf-icon-only', '');
    }
    const busy = page.getByRole('button', { name: 'Save' });
    await expect(busy).toHaveAttribute('aria-busy', 'true');
    await expect(busy).toBeEnabled();
    await expect(busy.locator('svg')).toHaveCSS('visibility', 'hidden');
    const indicator = await busy.evaluate(element => {
      const buttonRect = element.getBoundingClientRect();
      const before = getComputedStyle(element, '::before');
      return {
        position: before.position,
        visible: before.display !== 'none',
        inset: before.inset,
        size: parseFloat(before.width),
        buttonSize: buttonRect.width,
      };
    });
    expect(indicator.position).toBe('absolute');
    expect(indicator.visible).toBe(true);
    expect(indicator.size).toBeGreaterThan(0);
    expect(indicator.buttonSize).toBe(40);
    await expect(page.getByRole('button', { name: 'Unavailable' })).toBeDisabled();
    await page.locator('#icon-md').focus();
    await expect(page.locator('#icon-md')).toBeFocused();
    expect(await page.locator('#icon-md').evaluate(el => getComputedStyle(el).outlineStyle)).not.toBe('none');
    await expectNoAxeViolations(page, { include: '#icon-specimens' });
    await page.locator('#icon-specimens').screenshot({
      path: test.info().outputPath('button-icon-only-light.png'),
    });
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await page.evaluate(() => {
      document.documentElement.dataset.vfTheme = 'dark';
      document.body.style.background = 'var(--vf-color-surface)';
      document.body.style.color = 'var(--vf-color-text)';
    });
    await expectNoAxeViolations(page, { include: '#icon-specimens' });
    await page.locator('#icon-specimens').screenshot({
      path: test.info().outputPath('button-icon-only-dark.png'),
    });
  });

  test('icon-only remains square under compact density, RTL, forced colors and reduced motion', async ({ page }) => {
    await page.goto('/components/button/web.html');
    await page.locator('#icon-specimens').evaluate(element => {
      element.hidden = false;
      Object.assign(element.style, {
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem', padding: '1rem',
      });
    });
    await page.evaluate(() => {
      document.documentElement.dataset.vfDensity = 'compact';
      document.documentElement.dir = 'rtl';
      document.documentElement.dataset.vfTheme = 'dark';
    });
    for (const [id, nominal] of [['icon-sm', 32], ['icon-md', 40], ['icon-lg', 48]]) {
      const dims = await page.locator('#' + id).evaluate(element => {
        const rect = element.getBoundingClientRect();
        return { width: rect.width, height: rect.height };
      });
      expect(dims.width, id).toBe(dims.height);
      expect(dims.width, id).toBe(nominal);
    }
    await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
    const busy = page.locator('#icon-busy');
    expect(await busy.evaluate(el => getComputedStyle(el, '::before').animationName)).toBe('none');
    const disabled = page.locator('#icon-disabled');
    await expect(disabled).toBeDisabled();
    await expect(page.locator('#icon-sm')).toBeVisible();
    await expectSystemButtonPaint(page.locator('#icon-sm'));
    await expectSystemButtonPaint(page.locator('#icon-md'));
    await expectSystemButtonPaint(page.locator('#icon-lg'));
    await expectSystemButtonPaint(busy);
    await page.locator('#icon-md').focus();
    await expect(page.locator('#icon-md')).toBeFocused();
    await expect(page.locator('#icon-md')).toHaveCSS('outline-style', 'solid');
    await page.locator('#icon-specimens').screenshot({
      path: test.info().outputPath('button-icon-only-forced-colors-rtl.png'),
    });
  });
});

test('FAB preserves native button semantics and independent busy state with token-sized geometry', async ({ page }) => {
  test.skip(port !== 'web', 'Canonical native Web CSS evidence');
  await page.goto('/components/button/web.html');
  await page.evaluate(() => {
    const host = document.createElement('section');
    host.innerHTML = '<button type="button" data-vf-button data-vf-fab data-vf-icon-only data-vf-size="sm" aria-label="Create" id="fab-test"><svg aria-hidden="true" viewBox="0 0 24 24"></svg></button>';
    document.body.append(host);
    host.querySelector('button').addEventListener('click', () => host.setAttribute('data-clicked', 'true'));
  });
  const fab = page.getByRole('button', { name: 'Create', exact: true });
  await expect(fab).toHaveCSS('height', '44px');
  await expect(fab).toHaveCSS('width', '44px');
  await fab.focus();
  await fab.press('Enter');
  await expect(page.locator('section[data-clicked]')).toHaveCount(1);
  await fab.evaluate(el => {
    el.setAttribute('data-vf-loading', '');
    el.setAttribute('aria-busy', 'true');
    el.style.setProperty('--vf-fab-height-sm', '3rem');
  });
  await expect(fab).toBeEnabled();
  await expect(fab).toHaveAttribute('aria-busy', 'true');
  await expect(fab).toHaveCSS('height', '48px');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await fab.evaluate(el => getComputedStyle(el, '::before').animationName)).toBe('none');
  await fab.evaluate(el => { el.disabled = true; });
  await expect(fab).toBeDisabled();
});


test('text actions reflow without shrinking icon targets and FAB press lowers elevation', async ({ page }, testInfo) => {
  test.skip(port !== 'web', 'Shared CSS presentation witness');
  await page.goto('/components/button/web.html');
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'none' });
  await page.evaluate(() => {
    const section = document.createElement('section');
    section.id = 'precision-action-reflow';
    section.style.inlineSize = '160px';
    section.innerHTML = '<button type="button" data-vf-button>InternationalizationSettings</button><button type="button" data-vf-button data-vf-fab>WorkspacePreferences</button>';
    document.body.append(section);
    document.documentElement.style.fontSize = '200%';
    document.documentElement.dir = 'rtl';
  });
  const host = page.locator('#precision-action-reflow');
  for (const action of await host.getByRole('button').all()) {
    expect(await action.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const parent = element.parentElement.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(element);
      return bounds.width <= parent.width + 1 && Array.from(range.getClientRects()).every((rect) => rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1);
    })).toBe(true);
  }
  const fab = host.getByRole('button', { name: 'WorkspacePreferences' });
  const resting = await fab.evaluate((element) => getComputedStyle(element).boxShadow);
  expect(resting).not.toBe('none');
  await fab.hover();
  await page.mouse.down();
  await expect(fab).not.toHaveCSS('box-shadow', resting);
  await page.mouse.up();
  await expect(fab).toHaveCSS('box-shadow', resting);
  await fab.focus();
  await expect(fab).toBeFocused();
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await expect(fab).toHaveCSS('box-shadow', 'none');
  await host.screenshot({ path: testInfo.outputPath('precision-actions-narrow-rtl.png') });
});
