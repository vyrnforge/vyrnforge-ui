import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';

const port = process.env.VF_COMPONENT_PORT || 'web';

test.describe('Dialog Web semantic and styling contract', () => {
  test.skip(port !== 'web', 'Web owns canonical Dialog CSS evidence.');

  test('dialog styling remains usable with focus, reduced motion, forced colors, and accessibility', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'none' });
    await page.goto('/components/dialog/web.html');
    const dialog = page.locator('#web-dialog');
    const close = dialog.locator('[data-vf-dialog-close]');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveCSS('animation-name', 'vf-motion-enter-reveal');
    expect(await dialog.evaluate((element) => parseFloat(getComputedStyle(element).animationDuration))).toBeGreaterThan(
      0,
    );
    // Native scroll containers may enter sequential focus navigation before the close button.
    // Require actual keyboard reachability, without assuming the first Tab's target.
    for (let step = 0; step < 4; step++) {
      await page.keyboard.press('Tab');
      if (await close.evaluate((element) => element === document.activeElement)) break;
    }
    await expect(close).toBeFocused();
    await expect.poll(() => close.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
    await expect(close).toHaveCSS('outline-style', 'solid');
    await expect(close).toHaveCSS('outline-width', '3px');

    await expectNoAxeViolations(page);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    await expect(dialog).toHaveCSS('animation-name', 'none');
    await expect(dialog).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
    expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
    await expect(dialog).toHaveCSS('animation-name', 'none');
    // Some engines match the media query without implementing this CSSOM property.
    // Always require the observable system-color border and focus paint.
    const paint = await dialog.evaluate((element) => {
      const probe = document.createElement('span');
      probe.style.cssText = 'border: 1px solid CanvasText; outline: 3px solid Highlight';
      element.append(probe);
      const reference = getComputedStyle(probe);
      const result = {
        border: reference.borderTopColor,
        focus: reference.outlineColor,
        supportsAdjustment: CSS.supports('forced-color-adjust', 'auto'),
      };
      probe.remove();
      return result;
    });
    if (paint.supportsAdjustment) await expect(dialog).toHaveCSS('forced-color-adjust', 'auto');
    await expect(dialog).toHaveCSS('border-top-color', paint.border);
    await expect(close).toHaveCSS('outline-color', paint.focus);
    await expect(dialog).toHaveCSS('border-style', 'solid');
    await expect(dialog).toHaveCSS('border-width', '1px');
    await expect(close).toBeFocused();
    await expect(close).toHaveCSS('outline-style', 'solid');
    await expect(close).toHaveCSS('outline-width', '3px');
    await expect(dialog).toBeVisible();
  });
});

test.describe('Dialog framework native modality and hydration', () => {
  for (const framework of ['react', 'angular', 'vue', 'elements'].filter((candidate) => candidate === port)) {
    test(`${framework} uses showModal, Escape intent, close controls, backdrop dismissal, focus lifecycle, and hydrates cleanly`, async ({
      page,
    }) => {
      const errors = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await page.goto(`/components/dialog/${framework}.html`);

      const trigger = page.locator(`#${framework}-open`);
      const dialog = page.locator(`#${framework}-dialog`);
      const initial = page.locator(`#${framework}-initial`);
      const close = page.locator(`#${framework}-close`);

      await expect(dialog).not.toHaveAttribute('open', '');
      await trigger.focus();
      await trigger.click();
      await expect(dialog).toHaveAttribute('open', '');
      await expect(dialog).toHaveAttribute('data-vf-open', '');
      await expect(initial).toBeFocused();
      expect(
        await page.evaluate((id) => {
          const triggerElement = document.querySelector(`#${id}-open`);
          triggerElement.focus();
          return document.activeElement === triggerElement;
        }, framework),
      ).toBe(false);

      await expectNoAxeViolations(page, { include: `#${framework}-dialog` });

      await page.keyboard.press('Escape');
      await expect(dialog).not.toHaveAttribute('open', '');
      await expect(page.locator('body')).toHaveAttribute('data-dismiss-reason', 'escape');
      await expect(trigger).toBeFocused();

      await trigger.click();
      await expect(dialog).toHaveAttribute('open', '');
      await close.click();
      await expect(dialog).not.toHaveAttribute('open', '');
      await expect(page.locator('body')).toHaveAttribute('data-dismiss-reason', 'close-control');
      await expect(trigger).toBeFocused();

      await trigger.click();
      await expect(dialog).toHaveAttribute('open', '');
      await page.mouse.click(5, 5);
      await expect(dialog).not.toHaveAttribute('open', '');
      await expect(page.locator('body')).toHaveAttribute('data-dismiss-reason', 'backdrop');
      await expect(trigger).toBeFocused();

      expect(errors.filter((error) => /hydration|mismatch/i.test(error))).toEqual([]);
    });

    test(`${framework} keeps nested dismissal scoped to the topmost modal`, async ({ page }) => {
      await page.goto(`/components/dialog/${framework}.html`);

      const parentTrigger = page.locator(`#${framework}-parent-open`);
      const parent = page.locator(`#${framework}-parent-dialog`);
      const childTrigger = page.locator(`#${framework}-child-open`);
      const child = page.locator(`#${framework}-child-dialog`);

      await parentTrigger.click();
      await expect(parent).toHaveAttribute('open', '');
      await childTrigger.click();
      await expect(child).toHaveAttribute('open', '');
      await expect(parent).toHaveAttribute('open', '');

      await page.locator(`#${framework}-child-close`).click();
      await expect(child).not.toHaveAttribute('open', '');
      await expect(parent).toHaveAttribute('open', '');
      await expect(childTrigger).toBeFocused();
      await childTrigger.click();
      await expect(child).toHaveAttribute('open', '');
      await page.keyboard.press('Escape');
      await expect(child).not.toHaveAttribute('open', '');
      await expect(parent).toHaveAttribute('open', '');
      await expect(childTrigger).toBeFocused();

      await page.keyboard.press('Escape');
      await expect(parent).not.toHaveAttribute('open', '');
      await expect(parentTrigger).toBeFocused();
    });
  }
});

test('modal interior padding is not backdrop and rejected dismissal retains the committed modal', async ({ page }) => {
  test.skip(port === 'web', 'Runtime modal state owns dismissal requests.');
  await page.goto(`/components/dialog/${port}.html`);
  const trigger = page.locator(`#${port}-open`);
  const dialog = page.locator(`#${port}-dialog`);
  await trigger.click();
  await expect(dialog).toHaveAttribute('open', '');
  const box = await dialog.boundingBox();
  if (!box) throw new Error('Missing dialog geometry');
  await page.mouse.click(box.x + 3, box.y + 3);
  await expect(dialog).toHaveAttribute('open', '');
  await expect(page.locator('body')).not.toHaveAttribute('data-dismiss-reason', /.+/);
  // Crossing the surface boundary in either direction is not a backdrop click.
  for (const [from, to] of [
    [
      [box.x + 3, box.y + 3],
      [5, 5],
    ],
    [
      [5, 5],
      [box.x + 3, box.y + 3],
    ],
  ]) {
    await page.mouse.move(...from);
    await page.mouse.down();
    await page.mouse.move(...to);
    await page.mouse.up();
    await expect(dialog).toHaveAttribute('open', '');
    await expect(page.locator('body')).not.toHaveAttribute('data-dismiss-reason', /.+/);
  }
  await page.locator('body').evaluate((body) => {
    body.dataset.rejectClose = 'true';
  });
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveAttribute('open', '');
  await expect(page.locator('body')).toHaveAttribute('data-dismiss-reason', 'escape');
  await page.locator(`#${port}-close`).click();
  await expect(dialog).toHaveAttribute('open', '');
  await expect(page.locator('body')).toHaveAttribute('data-dismiss-reason', 'close-control');
  await page.locator('body').evaluate((body) => {
    delete body.dataset.rejectClose;
  });
  await page
    .locator(`#${port}-close`)
    .evaluate((button) =>
      button.addEventListener('click', (event) => event.preventDefault(), { once: true, capture: true }),
    );
  await page.locator(`#${port}-close`).click();
  await expect(dialog).toHaveAttribute('open', '');
  await page.locator(`#${port}-close`).click();
  await expect(dialog).not.toHaveAttribute('open', '');
});

test('accepted native close restores meaningful focus without fabricating dismissal intent', async ({ page }) => {
  test.skip(!['react', 'angular', 'vue'].includes(port), 'Framework-owned controlled close reconciliation.');
  await page.goto(`/components/dialog/${port}.html`);
  const trigger = page.locator(`#${port}-open`);
  const modal = page.locator(`#${port}-dialog`);
  await trigger.click();
  await expect(modal).toHaveAttribute('open', '');
  await modal.evaluate((dialog, triggerId) => {
    const target = document.getElementById(triggerId);
    if (!(target instanceof HTMLButtonElement)) throw new Error('Missing restoration target');
    // Make native immediate restoration unavailable; the still-meaningful
    // target returns before the asynchronously delivered native close event.
    target.disabled = true;
    dialog.close();
    target.disabled = false;
    document.body.tabIndex = -1;
    document.body.focus();
  }, `${port}-open`);
  await expect(modal).not.toHaveAttribute('open', '');
  await expect(modal).not.toHaveAttribute('data-vf-open', '');
  await expect(trigger).toBeFocused();
  await expect(page.locator('body')).not.toHaveAttribute('data-dismiss-reason', /.+/);
});

test('rejected native close retains the original restoration target without dismissal intent', async ({ page }) => {
  test.skip(port === 'web', 'Runtime-controlled modal recovery.');
  await page.goto(`/components/dialog/${port}.html`);
  const trigger = page.locator(`#${port}-open`);
  const modal = page.locator(`#${port}-dialog`);
  const body = page.locator('body');
  await trigger.focus();
  await trigger.click();
  await expect(modal).toHaveAttribute('open', '');
  await body.evaluate((element) => {
    element.dataset.rejectClose = 'true';
  });
  await modal.evaluate((dialog, triggerId) => {
    const target = document.getElementById(triggerId);
    if (!(target instanceof HTMLButtonElement)) throw new Error('Missing restoration target');
    // Native restoration cannot occur during the rejected close.
    target.disabled = true;
    dialog.close();
    target.disabled = false;
    document.body.tabIndex = -1;
    document.body.focus();
  }, `${port}-open`);
  await expect(modal).toHaveAttribute('open', '');
  await expect.poll(() => modal.evaluate((element) => element.matches(':modal'))).toBe(true);
  await expect(body).not.toHaveAttribute('data-dismiss-reason', /.+/);
  await body.evaluate((element) => {
    delete element.dataset.rejectClose;
  });
  await page.keyboard.press('Escape');
  await expect(modal).not.toHaveAttribute('open', '');
  await expect(body).toHaveAttribute('data-dismiss-reason', 'escape');
  await expect(trigger).toBeFocused();
});

test('React Dialog enters using the shared recipe and never waits for an animation to close', async ({ page }) => {
  test.skip(port !== 'react', 'React public component motion evidence.');
  await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'none' });
  await page.goto('/components/dialog/react.html');
  const trigger = page.locator('#react-open');
  const dialog = page.locator('#react-dialog');
  await trigger.click();
  await expect(dialog).toHaveCSS('animation-name', 'vf-motion-enter-reveal');
  await expect(dialog).toHaveCSS('animation-duration', '0.32s');
  await expect(page.locator('#react-initial')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toHaveAttribute('open', '');
  await expect(trigger).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await trigger.click();
  await expect(dialog).toHaveCSS('animation-name', 'none');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('Web structured regions preserve closed visibility, scrollable body and reachable footer', async ({ page }) => {
  test.skip(port !== 'web', 'Web owns canonical anatomy styling.');
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto('/components/dialog/web.html');
  const dialog = page.locator('#web-structured-dialog');
  await expect(dialog).toBeHidden();
  await dialog.evaluate((element) => {
    element.dir = 'rtl';
    element.showModal();
  });
  const body = dialog.locator('[data-vf-dialog-body]');
  const footer = dialog.locator('[data-vf-dialog-footer]');
  await expect(dialog).toBeVisible();
  await expect(footer).toBeVisible();
  // Equivalent computed serialization differs across browser versions.
  await expect(footer).toHaveCSS('justify-content', /^(flex|flow)-end$/);
  const endAlignment = await footer.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const child = element.firstElementChild.getBoundingClientRect();
    const style = getComputedStyle(element);
    return Math.abs(child.left - rect.left - parseFloat(style.paddingLeft) - parseFloat(style.borderLeftWidth)) < 1;
  });
  expect(endAlignment).toBe(true);
  expect(await body.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  const bounds = await dialog.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(321);
  await body.focus();
  await page.keyboard.press('End');
  await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await expect(footer).toBeVisible();
  await dialog.evaluate((element) => element.close());
  await expect(dialog).toBeHidden();
});

test('Web flat and structured modal content remains operable in a short enlarged viewport', async ({
  page,
}, testInfo) => {
  test.skip(port !== 'web', 'Web owns the shared native surface geometry.');
  await page.setViewportSize({ width: 320, height: 256 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/components/dialog/web.html');
  await page.locator('html').evaluate((element) => {
    element.dir = 'rtl';
    element.style.fontSize = '200%';
  });
  for (const id of ['web-dialog', 'web-structured-dialog']) {
    const modal = page.locator('#' + id);
    await modal.evaluate((dialog) => {
      if (dialog.open) dialog.close();
      const title = dialog.querySelector('[data-vf-dialog-title]');
      title.textContent = 'Review your account settings before continuing';
      const content = dialog.querySelector('[data-vf-dialog-body]');
      content.tabIndex = 0;
      for (let index = 0; index < 20; index++) {
        const paragraph = document.createElement('p');
        paragraph.textContent = 'Review detail ' + (index + 1);
        content.append(paragraph);
      }
      const close = dialog.querySelector('[data-vf-dialog-close]');
      close.addEventListener('click', () => dialog.close(), { once: true });
      dialog.showModal();
    });
    await expect(modal).toBeInViewport({ ratio: 1 });
    expect(await modal.evaluate((element) => element.matches(':modal'))).toBe(true);
    const title = modal.locator('[data-vf-dialog-title]');
    // The whole long title need not fit at once. Its start must be reachable,
    // all line boxes must stay within the surface, and scrolling must work.
    await modal.evaluate((element) => {
      element.scrollTop = 0;
    });
    await expect(title).toBeInViewport();
    expect(
      await title.evaluate((element) => {
        const bounds = element.closest('dialog').getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(element);
        return Array.from(range.getClientRects()).every(
          (rect) => rect.left >= bounds.left && rect.right <= bounds.right,
        );
      }),
    ).toBe(true);
    await modal.screenshot({ path: testInfo.outputPath(id + '-short-title.png'), animations: 'disabled' });
    const geometry = await modal.evaluate((element) => ({
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight,
    }));
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth + 1);
    expect(geometry.scrollHeight).toBeGreaterThan(geometry.clientHeight);
    const close = modal.locator('[data-vf-dialog-close]');
    await close.focus();
    await expect(close).toBeFocused();
    await expect(close).toBeInViewport({ ratio: 1 });
    await modal.screenshot({ path: testInfo.outputPath(id + '-short-action.png'), animations: 'disabled' });
    await page.keyboard.press('Enter');
    await expect(modal).toBeHidden();
  }
});

test('Dialog structured sibling regions preserve native dismissal', async ({ page }, testInfo) => {
  test.skip(!['angular', 'vue', 'elements'].includes(port), 'Sibling named region evidence.');
  await page.setViewportSize({ width: 800, height: 600 });
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'none' });
  await page.goto(`/components/dialog/${port}.html`);
  const modal = page.locator(`#${port}-dialog`);
  const trigger = page.locator(`#${port}-open`);
  await expect(modal).toBeHidden();
  await trigger.click();
  await expect(modal).toBeVisible();
  const header = modal.locator(':scope > [data-vf-dialog-header]');
  const body = modal.locator(':scope > [data-vf-dialog-body]');
  const footer = modal.locator(':scope > [data-vf-dialog-footer]');
  await expect(header).toHaveAttribute('data-vf-dialog-divider', '');
  await expect(footer).not.toHaveAttribute('data-vf-dialog-divider', '');
  await expect(body).toBeVisible();
  await expect(modal).toHaveCSS('display', 'flex');
  expect(await modal.evaluate((node) => node.matches(':modal'))).toBe(true);
  await modal.screenshot({ path: testInfo.outputPath(`${port}-dialog-normal.png`), animations: 'disabled' });
  await page.setViewportSize({ width: 320, height: 480 });
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
  await page.locator('html').evaluate((node) => {
    node.dir = 'rtl';
    node.style.fontSize = '200%';
  });
  const title = header.locator('[data-vf-dialog-title]');
  await title.scrollIntoViewIfNeeded();
  await expect(title).toHaveCSS('font-size', '40px');
  const titleFits = await title.evaluate((element) => {
    const dialog = element.closest('dialog');
    const bounds = dialog.getBoundingClientRect();
    const node = element.firstChild;
    const text = node.textContent;
    // Short words in the authored example should fit on intact lines.
    const range = document.createRange();
    return Array.from(text.matchAll(/\S+/g)).every((match) => {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const rects = Array.from(range.getClientRects());
      return rects.length === 1 && rects.every((rect) => rect.left >= bounds.left && rect.right <= bounds.right);
    });
  });
  expect(titleFits).toBe(true);
  await modal.screenshot({ path: testInfo.outputPath(`${port}-dialog-structured-title.png`), animations: 'disabled' });
  const close = modal.locator(`#${port}-close`);
  await close.scrollIntoViewIfNeeded();
  await close.focus();
  await expect(close).toBeFocused();
  await modal.screenshot({ path: testInfo.outputPath(`${port}-dialog-structured.png`), animations: 'disabled' });
  await page.keyboard.press('Enter');
  await expect(modal).toBeHidden();
  await expect(trigger).toBeFocused();
});
