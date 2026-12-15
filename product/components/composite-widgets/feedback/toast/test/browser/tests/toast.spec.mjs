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
  // Advance scheduled framework work without skipping intermediate callbacks.
  await page.clock.runFor(20);
}

async function startTimedFixture(page) {
  // Install before navigation and freeze time before any fixture timer can start.
  const origin = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({ time: origin });
  await page.clock.pauseAt(new Date(origin.getTime() + 1000));
  await page.goto(fixture);
  // Angular's hydration can require scheduled frame work. Keep this bounded and
  // advance only virtual time, rather than relying on runner wall-clock speed.
  for (let step = 0; step < 10; step++) {
    if ((await page.locator('body').getAttribute('data-controlled-requests')) === '0') break;
    await flushScheduledRender(page);
  }
  await waitForClient(page);
}

async function fixtureCommand(page, id) {
  // These buttons change fixture-owned state; native activation has its own tests.
  await page.locator(id).dispatchEvent('click');
  await flushScheduledRender(page);
}

async function movePointerTo(page, locator) {
  await expect(locator).toBeVisible();
  const bounds = await locator.boundingBox();
  expect(bounds).not.toBeNull();
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await expect.poll(() => locator.evaluate((element) => element.matches(':hover'))).toBe(true);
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
    light: { surface: 'rgb(255, 255, 255)', border: 'rgb(196, 208, 223)' },
    dark: { surface: 'rgb(28, 40, 56)', border: 'rgb(52, 69, 91)' },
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
  await expect(toast).toHaveCSS('min-inline-size', '0px');
  await expect(toast.locator('[data-vf-toast-description]')).toHaveCSS('overflow-wrap', 'anywhere');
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
  await startTimedFixture(page);
  await expect(page.locator('#timer-toast')).toBeHidden();
  await fixtureCommand(page, '#timer-open');
  await expect(page.locator('#timer-toast')).toBeVisible();
  await page.clock.runFor(800);
  expect(await requests(page, 'timerRequests')).toBe(0);
  await page.clock.runFor(250);
  await expect.poll(() => requests(page, 'timerRequests')).toBe(1);
  await expect(page.locator('#timer-toast')).toBeVisible();
  await page.clock.runFor(5000);
  expect(await requests(page, 'timerRequests')).toBe(1);
  await fixtureCommand(page, '#timer-force-close');
  await expect(page.locator('#timer-toast')).toBeHidden();
  await fixtureCommand(page, '#timer-force-open');
  await expect(page.locator('#timer-toast')).toBeVisible();
  await page.clock.runFor(1050);
  await expect.poll(() => requests(page, 'timerRequests')).toBe(2);
});

test('duration changes restart the active cycle and persistent or invalid values cancel timing', async ({ page }) => {
  test.skip(port === 'web', 'Web fixture is static CSS/semantic evidence only.');
  await startTimedFixture(page);
  const toast = page.locator('#timer-toast');
  await fixtureCommand(page, '#timer-open');
  await expect(toast).toBeVisible();
  await page.clock.runFor(250);
  await fixtureCommand(page, '#timer-duration-500');
  await page.clock.runFor(350);
  expect(await requests(page, 'timerRequests')).toBe(0);
  await page.clock.runFor(200);
  await expect.poll(() => requests(page, 'timerRequests')).toBe(1);

  await fixtureCommand(page, '#timer-force-close');
  await expect(toast).toBeHidden();
  await fixtureCommand(page, '#timer-force-open');
  await expect(toast).toBeVisible();
  await fixtureCommand(page, '#timer-duration-zero');
  await page.clock.runFor(5000);
  expect(await requests(page, 'timerRequests')).toBe(1);

  await fixtureCommand(page, '#timer-duration-negative');
  await page.clock.runFor(5000);
  expect(await requests(page, 'timerRequests')).toBe(1);

  await fixtureCommand(page, '#timer-duration-nonfinite');
  await page.clock.runFor(5000);
  expect(await requests(page, 'timerRequests')).toBe(1);
});

test('ordinary rerender and callback identity changes do not restart the timer deadline', async ({ page }) => {
  test.skip(port === 'web', 'Web fixture is static CSS/semantic evidence only.');
  await startTimedFixture(page);
  await fixtureCommand(page, '#timer-open');
  await page.clock.runFor(250);
  await fixtureCommand(page, '#timer-rerender');
  await expect(page.locator('#timer-toast')).toHaveAttribute('data-fixture-rerender', /\d+/);
  await page.clock.runFor(500);
  expect(await requests(page, 'timerRequests')).toBe(0);
  await page.clock.runFor(300);
  await expect.poll(() => requests(page, 'timerRequests')).toBe(1);
});

test('hover and focus pause independently; duration replacement stays paused and resumes fresh', async ({ page }) => {
  test.skip(port === 'web', 'Web fixture is static CSS/semantic evidence only.');
  await startTimedFixture(page);
  // Remove the unrelated expiring toast before testing pointer persistence. Its
  // disappearance would otherwise reflow the fixed stack under a stationary pointer.
  await fixtureCommand(page, '#teardown-toggle');
  await expect(page.locator('#teardown-toast')).toBeHidden();
  await fixtureCommand(page, '#timer-open');
  await page.clock.runFor(250);
  const toast = page.locator('#timer-toast');
  await movePointerTo(page, toast);
  await page.clock.runFor(1000);
  expect(await requests(page, 'timerRequests')).toBe(0);
  await page.locator('#timer-close').focus();
  await expect(page.locator('#timer-close')).toBeFocused();
  await fixtureCommand(page, '#timer-duration-500');
  await page.clock.runFor(1000);
  expect(await requests(page, 'timerRequests')).toBe(0);
  await movePointerTo(page, page.locator('#outside-focus'));
  await expect.poll(() => toast.evaluate((element) => element.matches(':hover'))).toBe(false);
  await page.clock.runFor(1000);
  expect(await requests(page, 'timerRequests')).toBe(0);
  await page.locator('#outside-focus').focus();
  await expect(page.locator('#outside-focus')).toBeFocused();
  await page.clock.runFor(350);
  expect(await requests(page, 'timerRequests')).toBe(0);
  await page.clock.runFor(200);
  await expect.poll(() => requests(page, 'timerRequests')).toBe(1);
});

test('teardown clears an old timer and reconnect or remount gets one fresh cycle', async ({ page }) => {
  test.skip(port === 'web', 'Web fixture is static CSS/semantic evidence only.');
  await startTimedFixture(page);
  await fixtureCommand(page, '#teardown-toggle');
  await expect(page.locator('#teardown-toast')).toBeHidden();
  await page.clock.runFor(1000);
  expect(await requests(page, 'teardownRequests')).toBe(0);
  await fixtureCommand(page, '#teardown-toggle');
  await expect(page.locator('#teardown-toast')).toBeVisible();
  await page.clock.runFor(350);
  expect(await requests(page, 'teardownRequests')).toBe(0);
  await page.clock.runFor(200);
  await expect.poll(() => requests(page, 'teardownRequests')).toBe(1);
});

test('reconnecting the same Elements toast clears stale interaction pauses', async ({ page }) => {
  test.skip(port !== 'elements', 'Same-node reconnect is owned by the Elements lifecycle.');
  await startTimedFixture(page);
  await page.evaluate(() => {
    const toast = document.querySelector('#teardown-toast');
    toast.dispatchEvent(new Event('pointerenter'));
    document.querySelector('#teardown-close').focus();
    const host = toast.parentElement;
    toast.remove();
    host.append(toast);
    document.querySelector('#outside-focus').focus();
  });
  await page.clock.runFor(550);
  await expect.poll(() => requests(page, 'teardownRequests')).toBe(1);
  await expect(page.locator('#teardown-toast')).toBeHidden();
});
