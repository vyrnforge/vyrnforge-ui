import { test, expect } from '@playwright/test';
import { expectHiddenAndRestored, expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';

const port = process.env.VF_COMPONENT_PORT || 'react';

test('initial native toggle state is present before activation', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(`/components/toggle-group/${port}.html`);
    const root = page.locator('#group');
    await expectHiddenAndRestored(root);
    await expectHiddenAndRestored(root.locator('[data-vf-toggle-group-item]').first());
    if (port === 'react') {
      await expect(root).toHaveAttribute('role', 'group');
      await expect(root.getByRole('button', { name: 'Bold', exact: true })).toHaveAttribute('type', 'button');
    }
    await expect(root.getByRole('button', { name: 'Bold', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(root.getByRole('button', { name: 'Italic', exact: true })).toHaveAttribute('aria-pressed', 'false');
  } finally {
    await context.close();
  }
});

test('single ToggleGroup is exclusive, permits empty state, and preserves native button activation', async ({
  page,
}) => {
  test.skip(port === 'web', 'Web supplies static native semantics, not coordinated runtime.');
  await page.goto(`/components/toggle-group/${port}.html`);
  const root = page.locator('#group');
  const bold = root.getByRole('button', { name: 'Bold', exact: true });
  const italic = root.getByRole('button', { name: 'Italic', exact: true });
  await expect(root.getByRole('button', { name: 'Disabled' })).toBeDisabled();
  await italic.focus();
  // A selected command must not interpolate between semantic color pairs.
  await expect(italic).toHaveCSS('transition-duration', '0s');
  await italic.press('Space');
  await expect(italic).toHaveAttribute('aria-pressed', 'true');
  await expect(bold).toHaveAttribute('aria-pressed', 'false');
  await expect(root).toHaveAttribute('data-requested', '"italic"');
  await expect(italic).toBeFocused();
  await italic.press('Enter');
  await expect(italic).toHaveAttribute('aria-pressed', 'false');
  await expect(root).toHaveAttribute('data-requested', '""');
  await bold.evaluate((button) =>
    button.addEventListener('click', (event) => event.preventDefault(), { capture: true }),
  );
  await bold.click();
  await expect(bold).toHaveAttribute('aria-pressed', 'false');
  await expect(root).toHaveAttribute('data-requested', '""');
  await page.locator('#nested').getByRole('button', { name: 'Other inner choice' }).click();
  await expect(page.locator('#nested')).toHaveAttribute('data-requested', '"other"');
  await expect(root).toHaveAttribute('data-requested', '""');
  await expectNoAxeViolations(page);
});

test('multiple ToggleGroup retains arbitrary values and controlled rejection preserves committed state', async ({
  page,
}) => {
  test.skip(port === 'web', 'Managed runtime only.');
  await page.goto(`/components/toggle-group/${port}.html`);
  const multiple = page.locator('#multiple');
  const comma = multiple.getByRole('button', { name: 'Comma item' });
  const other = multiple.getByRole('button', { name: 'Other item' });
  await expect(comma).toHaveAttribute('aria-pressed', 'true');
  await other.click();
  await expect(comma).toHaveAttribute('aria-pressed', 'true');
  await expect(other).toHaveAttribute('aria-pressed', 'true');
  await expect(multiple).toHaveAttribute('data-requested', '["a,b","c"]');
  await comma.click();
  await expect(comma).toHaveAttribute('aria-pressed', 'false');
  await expect(multiple).toHaveAttribute('data-requested', '["c"]');
  const controlled = page.locator('#controlled');
  await controlled.getByRole('button', { name: 'Italic' }).click();
  await expect(controlled).toHaveAttribute('data-requested', '"italic"');
  await expect(controlled.getByRole('button', { name: 'Bold' })).toHaveAttribute('aria-pressed', 'true');
  await expect(controlled.getByRole('button', { name: 'Italic' })).toHaveAttribute('aria-pressed', 'false');
});

test('public ToggleGroup CSS resolves canonical subtle surface and control radii in light, dark, and forced-colors modes', async ({
  page,
}) => {
  test.skip(port !== 'web', 'Public CSS resolution evidence is owned by the Web lane.');
  await page.goto('/components/toggle-group/web.html');
  const group = page.locator('#group');
  const item = page.locator('#bold');
  const subtleSurfaceByTheme = {
    light: 'rgb(242, 245, 250)',
    dark: 'rgb(11, 16, 24)',
  };

  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((element, value) => element.setAttribute('data-vf-theme', value), theme);
    await expect(group).toHaveCSS('background-color', subtleSurfaceByTheme[theme]);
    await expect(group).toHaveCSS('border-radius', '8px');
    await expect(item).toHaveCSS('border-radius', '6px');
  }

  // Focusable aria-disabled is already guarded by the managed ports; Web
  // owns the same disabled paint without suppressing native keyboard focus.
  const native = group.getByRole('button', { name: 'Italic' });
  await native.evaluate((button) => {
    button.disabled = true;
  });
  await item.evaluate((button) => button.setAttribute('aria-disabled', 'true'));
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((element, value) => element.setAttribute('data-vf-theme', value), theme);
    const paint = await native.evaluate((button) => {
      const style = getComputedStyle(button);
      return { background: style.backgroundColor, color: style.color };
    });
    await item.hover({ force: true });
    await expect(item).toHaveCSS('background-color', paint.background);
    await expect(item).toHaveCSS('color', paint.color);
    await expect(item).toHaveCSS('cursor', 'not-allowed');
  }
  await item.focus();
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(group).toHaveCSS('border-top-width', '1px');
  await expect(item).toBeFocused();
  await expect(item).toHaveCSS('outline-width', '2px');
});

test('icon-only ToggleGroup options stay square and selected state is distinguishable', async ({ page }) => {
  test.skip(port !== 'web', 'Canonical Web choice styling contract');
  await page.goto('/components/toggle-group/web.html');
  const button = page.locator('#group').locator('#icon-choice');
  await page.locator('#group').evaluate((group) => {
    const icon = document.createElement('button');
    icon.type = 'button';
    icon.id = 'icon-choice';
    icon.setAttribute('data-vf-toggle-group-item', '');
    icon.setAttribute('data-vf-icon-only', '');
    icon.setAttribute('aria-label', 'Grid view');
    icon.setAttribute('aria-pressed', 'true');
    icon.innerHTML = '<svg width="20" height="20" aria-hidden="true"></svg>';
    group.append(icon);
  });
  await expect(button).toHaveCSS('width', '40px');
  await expect(button).toHaveCSS('height', '40px');
  await expect(button).toHaveCSS('padding-inline-start', '0px');
  await expect(button).toHaveCSS('background-color', 'rgb(237, 246, 255)');
  await page.evaluate(() => {
    document.body.style.background = 'var(--vf-color-surface)';
    document.body.style.color = 'var(--vf-color-text)';
  });
  await expectNoAxeViolations(page);
  await page.locator('html').evaluate((el) => {
    el.dataset.vfTheme = 'dark';
  });
  await expect(button).toHaveCSS('background-color', 'rgb(16, 43, 66)');
  await expectNoAxeViolations(page);
  await button.focus();
  await expect(button).toBeFocused();
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(button).toHaveCSS('outline-style', 'solid');
  // System Highlight/HighlightText is user/engine-owned paint. Ordinary
  // authored themes must pass axe; forced colors must preserve the paired
  // system palette and distinct selected/keyboard-focus indicators.
  const colors = await button.evaluate((element) => {
    const probe = document.createElement('span');
    probe.style.cssText = 'color:HighlightText;background-color:Highlight;forced-color-adjust:none';
    element.parentElement.append(probe);
    const expected = {
      foreground: getComputedStyle(probe).color,
      background: getComputedStyle(probe).backgroundColor,
    };
    probe.remove();
    const current = getComputedStyle(element);
    const selectedText = getComputedStyle(document.getElementById('bold'));
    const unselected = getComputedStyle(element.parentElement.querySelector('[data-vf-value="italic"]'));
    return {
      expected,
      icon: { foreground: current.color, background: current.backgroundColor },
      selected: { foreground: selectedText.color, background: selectedText.backgroundColor },
      unselected: unselected.backgroundColor,
    };
  });
  expect(colors.icon).toEqual(colors.expected);
  expect(colors.selected).toEqual(colors.expected);
  expect(colors.icon.background).not.toBe(colors.unselected);
  expect(colors.icon.foreground).not.toBe(colors.icon.background);
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS('outline-width', '2px');
  await button.screenshot({ path: test.info().outputPath('toggle-group-icon-forced-colors.png') });
});

test('Angular toggle group initializes uncontrolled default once', async ({ page }) => {
  test.skip(port !== 'angular', 'Angular default-input ownership regression.');
  await page.goto('/components/toggle-group/angular.html');
  const change = page.locator('#change-default-probe');
  const root = page.locator('#group');
  const bold = root.getByRole('button', { name: 'Bold', exact: true });
  const italic = root.getByRole('button', { name: 'Italic', exact: true });
  await expect(bold).toHaveAttribute('aria-pressed', 'true');
  await expect(italic).toHaveAttribute('aria-pressed', 'false');
  await expect(root).not.toHaveAttribute('data-requested');
  await expect
    .poll(async () => {
      await change.evaluate((node) => node.click());
      return change.getAttribute('data-default');
    })
    .toBe('italic');
  await expect(bold).toHaveAttribute('aria-pressed', 'true');
  await expect(italic).toHaveAttribute('aria-pressed', 'false');
  await expect(root).not.toHaveAttribute('data-requested');
  await italic.press('Space');
  await expect(italic).toHaveAttribute('aria-pressed', 'true');
  await expect(bold).toHaveAttribute('aria-pressed', 'false');
  await expect(root).toHaveAttribute('data-requested', '"italic"');
});

test('consumer mutation of requested arrays cannot alter uncontrolled ToggleGroup membership', async ({ page }) => {
  test.skip(port === 'web', 'Enhanced value ownership contract.');
  await page.goto(`/components/toggle-group/${port}.html`);
  await page.locator('body').evaluate((node) => {
    node.dataset.mutateSelectionRequests = 'true';
  });
  const multiple = page.locator('#multiple');
  const comma = multiple.getByRole('button', { name: 'Comma item' });
  const other = multiple.getByRole('button', { name: 'Other item' });
  await other.click();
  await expect(multiple).toHaveAttribute('data-requested', '["a,b","c"]');
  await expect(comma).toHaveAttribute('aria-pressed', 'true');
  await expect(other).toHaveAttribute('aria-pressed', 'true');
  await comma.click();
  await expect(multiple).toHaveAttribute('data-requested', '["c"]');
  await expect(comma).toHaveAttribute('aria-pressed', 'false');
  await expect(other).toHaveAttribute('aria-pressed', 'true');
});

// The same DOM scope is supported by each port's existing root and item markup.
// No framework-specific size prop or selection-state inheritance is implied.
test('ToggleGroup resolves scoped size, member override and density fallback', async ({ page }, testInfo) => {
  await page.goto(`/components/toggle-group/${port}.html`);
  const group = page.locator('#group');
  const bold = group.getByRole('button', { name: 'Bold', exact: true });
  const italic = group.getByRole('button', { name: 'Italic', exact: true });
  await expect(bold).toHaveCSS('min-height', '40px');
  await page.locator('html').evaluate((el) => el.setAttribute('data-vf-density', 'compact'));
  await expect(bold).toHaveCSS('min-height', '32px');
  await page.locator('html').evaluate((el) => el.setAttribute('data-vf-control-size', 'lg'));
  await expect(bold).toHaveCSS('min-height', '48px');
  await group.evaluate((el) => el.setAttribute('data-vf-control-size', 'sm'));
  await expect(bold).toHaveCSS('min-height', '32px');
  await italic.evaluate((el) => el.setAttribute('data-vf-size', 'md'));
  await expect(italic).toHaveCSS('min-height', '40px');
  await expect(bold).toHaveAttribute('aria-pressed', 'true');
  if (port !== 'web') {
    const nested = group.locator('#nested');
    const inner = nested.getByRole('button', { name: 'Inner choice', exact: true });
    await expect(inner).toHaveCSS('min-height', '32px');
    await nested.evaluate((el) => el.setAttribute('data-vf-control-size', 'lg'));
    await expect(inner).toHaveCSS('min-height', '48px');
    await expect(bold).toHaveCSS('min-height', '32px');
  }
  if (port === 'web') await group.screenshot({ path: testInfo.outputPath('toggle-group-scoped-size.png') });
  await group.evaluate((el) => el.removeAttribute('data-vf-control-size'));
  await expect(bold).toHaveCSS('min-height', '48px');
  await expect(italic).toHaveCSS('min-height', '40px');
});
