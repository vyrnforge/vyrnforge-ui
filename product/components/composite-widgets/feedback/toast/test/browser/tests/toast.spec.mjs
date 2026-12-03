import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';
const fixture = `/components/toast/${port}.html`;

async function requests(page, name) {
  return page.evaluate((key) => Number(document.body.dataset[key] || 0), name);
}

async function waitForClient(page) {
  if (port === 'web') return;
  await expect(page.locator('body')).toHaveAttribute('data-controlled-requests', '0');
}

async function flushScheduledRender(page) {
  await page.clock.fastForward(20);
}

test('uses polite real output with authored English and localized naming', async ({ page }) => {
  await page.goto(fixture);
  const viewport = page.locator('#viewport');
  await expect(viewport).toHaveAttribute('aria-live', 'polite');
  await expect(page.locator('#controlled-toast')).toHaveAttribute('role', 'status');
  await expect(page.locator('#controlled-close')).toHaveAccessibleName('Tutup notifikasi');
  if (port !== 'web') await expect(page.locator('#sibling-b-close')).toHaveAccessibleName('Close notification');
  await expect(page.locator('body')).not.toContainText('Dismiss notification');

  await expectNoAxeViolations(page);
});

test('public Toast CSS preserves surface, token rhythm, elevation, close focus and forced-colors boundaries', async ({
  page,
}) => {
  test.skip(port !== 'web', 'Public CSS resolution evidence is owned by the Web lane.');
  await page.goto('/components/toast/web.html');
  const viewport = page.locator('#viewport');
  const toast = page.locator('#controlled-toast');
  const close = page.locator('#controlled-close');
  const colorsByTheme = {
    light: { surface: 'rgb(255, 255, 255)', border: 'rgb(212, 212, 216)' },
    dark: { surface: 'rgb(24, 24, 27)', border: 'rgb(63, 63, 70)' },
  };

  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((element, value) => element.setAttribute('data-vf-theme', value), theme);
    await expect(toast).toHaveCSS('background-color', colorsByTheme[theme].surface);
    await expect(toast).toHaveCSS('border-top-color', colorsByTheme[theme].border);
  }

  await expect(viewport).toHaveCSS('gap', '8px');
  await expect(viewport).toHaveCSS('right', '16px');
  await expect(viewport).toHaveCSS('bottom', '16px');
  await expect(viewport).toHaveCSS('z-index', 'auto');
  await expect(toast).toHaveCSS('row-gap', '4px');
  await expect(toast).toHaveCSS('column-gap', '16px');
  await expect(toast).toHaveCSS('padding-left', '16px');
  await expect(toast).not.toHaveCSS('box-shadow', 'none');

  const bounds = await close.boundingBox();
  expect(bounds?.width).toBeGreaterThanOrEqual(24);
  expect(bounds?.height).toBeGreaterThanOrEqual(24);
  // Reach the close button through the actual native keyboard sequence.
  await page.locator('#teardown-toggle').focus();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await expect(close).toHaveCSS('outline-style', 'solid');

  await viewport.evaluate((element) => {
    element.style.setProperty('--vf-space-xs', '6px');
    element.style.setProperty('--vf-space-sm', '10px');
    element.style.setProperty('--vf-space-md', '20px');
    element.style.setProperty('--vf-shadow-md', '0 0 0 7px rgb(1 2 3)');
  });
  await expect(viewport).toHaveCSS('gap', '10px');
  await expect(viewport).toHaveCSS('right', '20px');
  await expect(toast).toHaveCSS('row-gap', '6px');
  await expect(toast).toHaveCSS('column-gap', '20px');
  await expect(toast).toHaveCSS('padding-left', '20px');
  await expect(toast).toHaveCSS('box-shadow', 'rgb(1, 2, 3) 0px 0px 0px 7px');

  await page.emulateMedia({ forcedColors: 'active' });
  await expect(toast).toBeVisible();
  await expect(toast).toHaveCSS('border-top-width', '1px');
  await expect(toast).toHaveCSS('padding-left', '20px');
  await expect(toast).toHaveCSS('box-shadow', 'none');
  await expect(close).toBeFocused();
  await expect(close).toHaveCSS('outline-style', 'solid');
});

test('controlled close is intent until the owner commits it', async ({ page }) => {
  test.skip(port === 'web', 'Web fixture is static CSS/semantic evidence only.');
  await page.goto(fixture);
  await waitForClient(page);
  // The unrelated teardown fixture expires after 500 ms and moves the fixed toast stack.
  // Observe its settled state before exercising real pointer clicks on the controlled toast.
  await expect(page.locator('#teardown-toast')).toBeHidden();
  const toast = page.locator('#controlled-toast');
  await page.locator('#controlled-close').click();
  await expect.poll(() => requests(page, 'controlledRequests')).toBe(1);
  await expect(toast).toBeVisible();
  await page.locator('#controlled-accept').click();
  await page.locator('#controlled-close').click();
  await expect.poll(() => requests(page, 'controlledRequests')).toBe(2);
  await expect(toast).toBeHidden();
});

test('uncontrolled close commits locally exactly once', async ({ page }) => {
  test.skip(port === 'web', 'Web fixture is static CSS/semantic evidence only.');
  await page.goto(fixture);
  await waitForClient(page);
  await page.locator('#uncontrolled-close').click();
  await expect.poll(() => requests(page, 'uncontrolledRequests')).toBe(1);
  await expect(page.locator('#uncontrolled-toast')).toBeHidden();
});

test('consumer cancellation, native keyboard activation, and sibling ownership are preserved', async ({ page }) => {
  test.skip(port === 'web', 'Web fixture is static CSS/semantic evidence only.');
  await page.goto(fixture);
  await waitForClient(page);
  await page.locator('#cancel-close').click();
  await expect(page.locator('#cancel-toast')).toBeVisible();
  await page.locator('#sibling-a-close').press('Enter');
  await expect(page.locator('#sibling-a')).toBeHidden();
  await expect(page.locator('#sibling-b')).toBeVisible();
  await page.locator('#sibling-b-close').press('Space');
  await expect(page.locator('#sibling-b')).toBeHidden();
});

test('nested close is owned by the nearest toast root only', async ({ page }) => {
  test.skip(port === 'web', 'Web fixture is static CSS/semantic evidence only.');
  await page.goto(fixture);
  await waitForClient(page);
  await expect(page.locator('#nested-outer')).toBeVisible();
  await expect(page.locator('#nested-inner')).toBeVisible();
  await page.locator('#nested-inner-close').click();
  await expect(page.locator('#nested-inner')).toBeHidden();
  await expect(page.locator('#nested-outer')).toBeVisible();
});

test('showing a dynamic status does not move focus', async ({ page }) => {
  test.skip(port === 'web', 'Web fixture is static CSS/semantic evidence only.');
  await page.goto(fixture);
  await waitForClient(page);
  const show = page.locator('#show-dynamic');
  await show.focus();
  await show.press('Enter');
  await expect(page.locator('#dynamic-toast')).toBeVisible();
  await expect(show).toBeFocused();
});

test('timer starts only after committed open and rejected timeout fires once per cycle', async ({ page }) => {
  test.skip(port === 'web', 'Web fixture is static CSS/semantic evidence only.');
  await page.clock.install();
  await page.goto(fixture);
  await waitForClient(page);
  await expect(page.locator('#timer-toast')).toBeHidden();
  await page.locator('#timer-open').click();
  await flushScheduledRender(page);
  await expect(page.locator('#timer-toast')).toBeVisible();
  await page.clock.fastForward(800);
  expect(await requests(page, 'timerRequests')).toBe(0);
  await page.clock.fastForward(250);
  await expect.poll(() => requests(page, 'timerRequests')).toBe(1);
  await expect(page.locator('#timer-toast')).toBeVisible();
  await page.clock.fastForward(5000);
  expect(await requests(page, 'timerRequests')).toBe(1);
  await page.locator('#timer-force-close').click();
  await flushScheduledRender(page);
  await expect(page.locator('#timer-toast')).toBeHidden();
  await page.locator('#timer-force-open').click();
  await flushScheduledRender(page);
  await expect(page.locator('#timer-toast')).toBeVisible();
  await page.clock.fastForward(1050);
  await expect.poll(() => requests(page, 'timerRequests')).toBe(2);
});

test('duration changes restart the active cycle and persistent or invalid values cancel timing', async ({ page }) => {
  test.skip(port === 'web', 'Web fixture is static CSS/semantic evidence only.');
  await page.clock.install();
  await page.goto(fixture);
  await waitForClient(page);
  const toast = page.locator('#timer-toast');
  await page.locator('#timer-open').click();
  await flushScheduledRender(page);
  await expect(toast).toBeVisible();
  await page.clock.fastForward(250);
  await page.locator('#timer-duration-500').click();
  await flushScheduledRender(page);
  await page.clock.fastForward(350);
  expect(await requests(page, 'timerRequests')).toBe(0);
  await page.clock.fastForward(200);
  await expect.poll(() => requests(page, 'timerRequests')).toBe(1);

  await page.locator('#timer-force-close').click();
  await flushScheduledRender(page);
  await expect(toast).toBeHidden();
  await page.locator('#timer-force-open').click();
  await flushScheduledRender(page);
  await expect(toast).toBeVisible();
  await page.locator('#timer-duration-zero').click();
  await flushScheduledRender(page);
  await page.clock.fastForward(5000);
  expect(await requests(page, 'timerRequests')).toBe(1);

  await page.locator('#timer-duration-negative').click();
  await flushScheduledRender(page);
  await page.clock.fastForward(5000);
  expect(await requests(page, 'timerRequests')).toBe(1);

  await page.locator('#timer-duration-nonfinite').click();
  await flushScheduledRender(page);
  await page.clock.fastForward(5000);
  expect(await requests(page, 'timerRequests')).toBe(1);
});

test('ordinary rerender and callback identity changes do not restart the timer deadline', async ({ page }) => {
  test.skip(port === 'web', 'Web fixture is static CSS/semantic evidence only.');
  await page.clock.install();
  await page.goto(fixture);
  await waitForClient(page);
  await page.locator('#timer-open').click();
  await flushScheduledRender(page);
  await page.clock.fastForward(250);
  // The fixture intentionally renders many simultaneous toasts; bypass pointer actionability so geometry cannot consume fake-clock time.
  await page.evaluate(() => document.querySelector('#timer-rerender').click());
  await flushScheduledRender(page);
  await page.clock.fastForward(500);
  expect(await requests(page, 'timerRequests')).toBe(0);
  await page.clock.fastForward(300);
  await expect.poll(() => requests(page, 'timerRequests')).toBe(1);
});

test('hover and focus pause independently; duration replacement stays paused and resumes fresh', async ({ page }) => {
  test.skip(port === 'web', 'Web fixture is static CSS/semantic evidence only.');
  await page.clock.install();
  await page.goto(fixture);
  await waitForClient(page);
  await page.locator('#timer-open').click();
  await flushScheduledRender(page);
  await page.clock.fastForward(250);
  const toast = page.locator('#timer-toast');
  await toast.hover();
  await page.clock.fastForward(1000);
  expect(await requests(page, 'timerRequests')).toBe(0);
  await page.locator('#timer-close').focus();
  await page.locator('#timer-duration-500').dispatchEvent('click');
  await flushScheduledRender(page);
  await page.clock.fastForward(1000);
  expect(await requests(page, 'timerRequests')).toBe(0);
  await page.locator('#outside-focus').hover();
  await page.clock.fastForward(1000);
  expect(await requests(page, 'timerRequests')).toBe(0);
  await page.locator('#outside-focus').focus();
  await page.clock.fastForward(350);
  expect(await requests(page, 'timerRequests')).toBe(0);
  await page.clock.fastForward(200);
  await expect.poll(() => requests(page, 'timerRequests')).toBe(1);
});

test('teardown clears an old timer and reconnect or remount gets one fresh cycle', async ({ page }) => {
  test.skip(port === 'web', 'Web fixture is static CSS/semantic evidence only.');
  await page.clock.install();
  await page.goto(fixture);
  await waitForClient(page);
  await page.locator('#teardown-toggle').click();
  await flushScheduledRender(page);
  await expect(page.locator('#teardown-toast')).toBeHidden();
  await page.clock.fastForward(1000);
  expect(await requests(page, 'teardownRequests')).toBe(0);
  await page.locator('#teardown-toggle').click();
  await flushScheduledRender(page);
  await expect(page.locator('#teardown-toast')).toBeVisible();
  await page.clock.fastForward(350);
  expect(await requests(page, 'teardownRequests')).toBe(0);
  await page.clock.fastForward(200);
  await expect.poll(() => requests(page, 'teardownRequests')).toBe(1);
});

test('reconnecting the same Elements toast clears stale interaction pauses', async ({ page }) => {
  test.skip(port !== 'elements', 'Same-node reconnect is owned by the Elements lifecycle.');
  await page.clock.install();
  await page.goto(fixture);
  await waitForClient(page);
  await page.evaluate(() => {
    const toast = document.querySelector('#teardown-toast');
    toast.dispatchEvent(new Event('pointerenter'));
    document.querySelector('#teardown-close').focus();
    const host = toast.parentElement;
    toast.remove();
    host.append(toast);
    document.querySelector('#outside-focus').focus();
  });
  await page.clock.fastForward(550);
  await expect.poll(() => requests(page, 'teardownRequests')).toBe(1);
  await expect(page.locator('#teardown-toast')).toBeHidden();
});
