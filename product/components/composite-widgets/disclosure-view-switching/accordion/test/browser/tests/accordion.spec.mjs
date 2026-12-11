import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';

const port = process.env.VF_COMPONENT_PORT || 'react';

test('native Web disclosure baseline preserves native activation', async ({ page }) => {
  test.skip(port !== 'web', 'Web supplies authored native markup, not an accordion runtime.');
  await page.goto('/components/accordion/web.html');
  const summary = page.locator('#first');
  await summary.focus();
  await summary.press('Space');
  await expect(page.locator('#first-panel')).toBeHidden();
  await summary.press('Enter');
  await expect(page.locator('#first-panel')).toBeVisible();
  await expectNoAxeViolations(page);
});

test('Accordion initial relationships and unique IDs are valid before activation', async ({ browser }) => {
  test.skip(port === 'web', 'Managed accordion semantics apply to runtime ports.');
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(`/components/accordion/${port}.html`);
    const root = page.locator('#root');
    const first = root.getByRole('button', { name: 'First section', exact: true });
    const third = root.getByRole('button', { name: 'Third section', exact: true });
    await expect(first).toHaveAttribute('aria-expanded', 'true');
    await expect(third).toHaveAttribute('aria-expanded', 'false');
    const firstId = await first.getAttribute('aria-controls');
    const thirdId = await third.getAttribute('aria-controls');
    expect(firstId).not.toBe(thirdId);
    const firstPanel = root.locator(`[id="${firstId}"]`);
    const thirdPanel = root.locator(`[id="${thirdId}"]`);
    await expect(firstPanel).toBeVisible();
    await expect(thirdPanel).toBeHidden();
    await expect(firstPanel).toHaveAttribute('role', 'region');
    await expect(firstPanel).toHaveAttribute('aria-labelledby', await first.getAttribute('id'));
    await expect(thirdPanel).not.toHaveAttribute('role', 'region');
    await expect(root.getByRole('heading', { level: 2, name: 'First section' })).toBeVisible();
  } finally {
    await context.close();
  }
});

test('Accordion native activation, nested focus ownership, and disabled skipping', async ({ page }) => {
  test.skip(port === 'web', 'Managed accordion runtime only.');
  await page.goto(`/components/accordion/${port}.html`);
  const root = page.locator('#root');
  const first = root.getByRole('button', { name: 'First section', exact: true });
  const third = root.getByRole('button', { name: 'Third section', exact: true });
  const inner = root.getByRole('button', { name: 'Inner section', exact: true });
  await expect(root.getByRole('button', { name: 'Disabled section' })).toBeDisabled();
  await first.focus();
  for (const key of ['ArrowDown', 'End']) {
    const notCanceled = await first.evaluate((node, key) => {
      return node.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, isComposing: true }),
      );
    }, key);
    expect(notCanceled).toBe(true);
    await expect(first).toBeFocused();
    await expect(first).toHaveAttribute('aria-expanded', 'true');
    await expect(third).toHaveAttribute('aria-expanded', 'false');
  }
  await first.press('ArrowDown');
  await expect(third).toBeFocused();
  await third.press('Home');
  await expect(first).toBeFocused();
  await inner.focus();
  await inner.press('End');
  await expect(inner).toBeFocused();
  await inner.press('Space');
  await expect(inner).toHaveAttribute('aria-expanded', 'false');
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  await first.focus();
  await first.press('Space');
  await expect(first).toHaveAttribute('aria-expanded', 'false');
  await expect(root.locator(`[id="${await first.getAttribute('aria-controls')}"]`)).toBeHidden();
  await first.press('Enter');
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  await first.press('End');
  await expect(third).toBeFocused();
  await third.press('Enter');
  await expect(third).toHaveAttribute('aria-expanded', 'true');
  if (port === 'react') {
    const motionSurface = root.locator(`[id="${await third.getAttribute('aria-controls')}"]`);
    await expect(motionSurface).toHaveCSS('animation-name', 'vf-motion-enter-reveal');
  }
  await expect(first).toHaveAttribute('aria-expanded', 'false');
  await expect(third).toBeFocused();
  await expectNoAxeViolations(page);
});

test('noncollapsible expanded trigger remains focusable without redundant intent', async ({ page }) => {
  test.skip(port === 'web', 'Managed accordion runtime only.');
  await page.goto(`/components/accordion/${port}.html`);
  const root = page.locator('#locked');
  const first = root.getByRole('button', { name: 'Locked first' });
  await expect(first).toHaveAttribute('aria-disabled', 'true');
  await first.focus();
  await first.press('Enter');
  await expect(first).toBeFocused();
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  await expect(root).not.toHaveAttribute('data-requested');
  const second = root.getByRole('button', { name: 'Locked second' });
  await second.focus();
  await second.press('Space');
  await expect(second).toHaveAttribute('aria-expanded', 'true');
  await expect(second).toHaveAttribute('aria-disabled', 'true');
  await expect(first).not.toHaveAttribute('aria-disabled', 'true');
});

test('controlled Accordion requests a change without committing rejection', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Framework controlled state only.');
  await page.goto(`/components/accordion/${port}.html`);
  const root = page.locator('#controlled');
  await root.getByRole('button', { name: 'Controlled second' }).click();
  await expect(root).toHaveAttribute('data-requested', '"b"');
  await expect(root.getByRole('button', { name: 'Controlled first' })).toHaveAttribute('aria-expanded', 'true');
  await expect(root.getByRole('button', { name: 'Controlled second' })).toHaveAttribute('aria-expanded', 'false');
});

test('multiple Accordion preserves arbitrary string values without delimiter collisions', async ({ page }) => {
  test.skip(port === 'web', 'Managed accordion runtime only.');
  await page.goto(`/components/accordion/${port}.html`);
  const root = page.locator('#multiple');
  const comma = root.getByRole('button', { name: 'Comma item' });
  const other = root.getByRole('button', { name: 'Other item' });
  await expect(comma).toHaveAttribute('aria-expanded', 'true');
  await other.click();
  await expect(other).toHaveAttribute('aria-expanded', 'true');
  await expect(comma).toHaveAttribute('aria-expanded', 'true');
  await expect(root).toHaveAttribute('data-requested', '["a,b","c"]');
});

test('Elements navigation uses owned triggers even when a nested panel precedes its header', async ({ page }) => {
  test.skip(port !== 'elements', 'Elements DOM ownership regression.');
  await page.goto('/components/accordion/elements.html');
  await page.waitForFunction(() => Boolean(customElements.get('vf-accordion')));
  const root = page.locator('#root');
  const first = root.getByRole('button', { name: 'First section', exact: true });
  const third = root.getByRole('button', { name: 'Third section', exact: true });
  await first.evaluate((trigger) => {
    const item = trigger.closest('[data-vf-accordion-item]');
    item.prepend(item.querySelector('[data-vf-accordion-panel]'));
  });
  await first.focus();
  await first.press('ArrowDown');
  await expect(third).toBeFocused();
  await third.press('Home');
  await expect(first).toBeFocused();
});

test('Accordion heading semantics are independent of control typography', async ({ page }, testInfo) => {
  test.skip(port === 'web', 'Managed Accordion presentation.');
  await page.setViewportSize({ width: 900, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/components/accordion/${port}.html`);
  const root = page.locator('#root');
  const outer = root.getByRole('heading', { level: 2, name: 'First section' }).getByRole('button');
  const inner = root.getByRole('heading', { level: 3, name: 'Inner section' }).getByRole('button');
  for (const trigger of [outer, inner]) {
    await expect(trigger).toHaveCSS('font-size', '15px');
    await expect(trigger).toHaveCSS('font-weight', '600');
    await expect(trigger).toHaveCSS('line-height', '22.5px');
  }
  const panel = root.locator('[data-vf-accordion-panel]').first();
  await expect(panel).toHaveCSS('font-family', /system-ui/);
  await expect(panel).toHaveCSS('font-size', '16px');
  await expect(panel).toHaveCSS('font-weight', '400');
  await expect(panel).toHaveCSS('line-height', '24px');
  await root.screenshot({ path: testInfo.outputPath('accordion-heading-roles-light.png') });

  await page.locator('html').evaluate((node) => {
    node.dataset.vfTheme = 'dark';
    node.style.fontSize = '200%';
  });
  await page.setViewportSize({ width: 320, height: 900 });
  await root.evaluate((node) => {
    node.style.setProperty('--vf-control-font-family', 'monospace');
    node.style.setProperty('--vf-control-font-size', '1.0625rem');
    node.style.setProperty('--vf-control-font-weight', '500');
    node.style.setProperty('--vf-font-family-sans', 'Arial, sans-serif');
    node.style.setProperty('--vf-font-size-md', '1.125rem');
  });
  await outer.evaluate((node) => {
    node.textContent = 'A longer localized disclosure heading that must wrap without clipping';
  });
  for (const trigger of [root.locator('[data-vf-accordion-trigger]').first(), inner]) {
    await expect(trigger).toHaveCSS('font-family', 'monospace');
    await expect(trigger).toHaveCSS('font-size', '34px');
    await expect(trigger).toHaveCSS('font-weight', '500');
    await expect(trigger).toHaveCSS('line-height', '51px');
    expect(await trigger.evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  }
  await expect(panel).toHaveCSS('font-family', /Arial/);
  await expect(panel).toHaveCSS('font-size', '36px');
  await expect(panel).toHaveCSS('line-height', '54px');
  expect(await panel.evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  await root.screenshot({ path: testInfo.outputPath('accordion-heading-roles-dark-320-200.png') });
  await expectNoAxeViolations(page, { include: ['#root'] });
});

test('Angular accordion initializes uncontrolled default once', async ({ page }) => {
  test.skip(port !== 'angular', 'Angular default-input ownership regression.');
  await page.goto('/components/accordion/angular.html');
  const change = page.locator('#change-default-probe');
  const root = page.locator('#locked');
  const first = root.getByRole('button', { name: 'Locked first' });
  const second = root.getByRole('button', { name: 'Locked second' });
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  await expect(second).toHaveAttribute('aria-expanded', 'false');
  await expect(root).not.toHaveAttribute('data-requested');
  await expect
    .poll(async () => {
      await change.evaluate((node) => node.click());
      return change.getAttribute('data-default');
    })
    .toBe('b');
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  await expect(second).toHaveAttribute('aria-expanded', 'false');
  await expect(root).not.toHaveAttribute('data-requested');
  await second.press('Enter');
  await expect(second).toHaveAttribute('aria-expanded', 'true');
  await expect(first).toHaveAttribute('aria-expanded', 'false');
  await expect(root).toHaveAttribute('data-requested', '"b"');
});

test('multiple Accordion intent snapshots cannot mutate committed membership or later Vue notifications', async ({ page }) => {
  test.skip(port === 'web', 'Managed accordion runtime only.');
  await page.goto(`/components/accordion/${port}.html`);
  const root = page.locator('#multiple');
  const comma = root.getByRole('button', { name: 'Comma item' });
  const other = root.getByRole('button', { name: 'Other item' });
  await root.evaluate((element) => {
    element.dataset.mutatePayload = 'true';
  });
  await other.click();
  await expect(root).toHaveAttribute('data-requested', '["a,b","c"]');
  if (port === 'vue') await expect(root).toHaveAttribute('data-secondary', '["a,b","c"]');
  await expect(comma).toHaveAttribute('aria-expanded', 'true');
  await expect(other).toHaveAttribute('aria-expanded', 'true');
  await comma.click();
  await expect(root).toHaveAttribute('data-requested', '["c"]');
  if (port === 'vue') await expect(root).toHaveAttribute('data-secondary', '["c"]');
  await expect(comma).toHaveAttribute('aria-expanded', 'false');
  await expect(other).toHaveAttribute('aria-expanded', 'true');
});
