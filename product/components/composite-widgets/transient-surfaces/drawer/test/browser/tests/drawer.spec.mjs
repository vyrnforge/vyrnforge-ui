import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';

async function openFixture(page) {
  await page.goto(`/components/drawer/${port}.html`);
  if (port === 'elements') await expect(page.locator('body')).toHaveAttribute('data-modal-ready', 'true');
  const trigger = page.locator('#trigger');
  const modal = page.locator('#modal');
  await expect(modal).not.toHaveAttribute('open', '');
  await trigger.click();
  await expect(modal).toHaveAttribute('open', '');
  expect(await modal.evaluate((el) => el.matches(':modal'))).toBe(true);
  await expect(page.getByRole('dialog', { name: 'Settings', exact: true })).toBeVisible();
  await expect(page.locator('#close')).toBeFocused();
  return { modal, trigger };
}

test('drawer public ports preserve native modality, naming, dismissal and focus', async ({ page }) => {
  const { modal, trigger } = await openFixture(page);
  await expect(modal).toHaveAccessibleDescription('Review your settings.');
  // An open attribute alone does not prove native modality or outside inertness.
  await trigger.evaluate((element) => element.focus());
  await expect(trigger).not.toBeFocused();
  await expect(page.locator('#close')).toBeFocused();
  await expectNoAxeViolations(page);
  await page.keyboard.press('Escape');
  await expect(modal).not.toHaveAttribute('open', '');
  await expect.poll(() => modal.evaluate((el) => el.matches(':modal'))).toBe(false);
  await expect(trigger).toBeFocused();
  if (port !== 'web') await expect(page.locator('body')).toHaveAttribute('data-dismiss-reason', 'escape');
  await trigger.click();
  await page.locator('#close').click();
  await expect(modal).not.toHaveAttribute('open', '');
  await expect(trigger).toBeFocused();
});

test('drawer controlled rejection keeps committed native modality', async ({ page }) => {
  test.skip(port === 'web', 'Native authored baseline has no framework owner.');
  const { modal } = await openFixture(page);
  await page.locator('body').evaluate((body) => {
    body.dataset.rejectClose = 'true';
  });
  await page.keyboard.press('Escape');
  await expect(modal).toHaveAttribute('open', '');
  await expect.poll(() => modal.evaluate((el) => el.matches(':modal'))).toBe(true);
  await expect(page.locator('body')).toHaveAttribute('data-dismiss-reason', 'escape');
  await page.locator('#close').click();
  await expect(modal).toHaveAttribute('open', '');
  await expect.poll(() => modal.evaluate((el) => el.matches(':modal'))).toBe(true);
  await page.locator('body').evaluate((body) => {
    delete body.dataset.rejectClose;
  });
  await page.locator('#close').click();
  await expect(modal).not.toHaveAttribute('open', '');
});

test('cancelable dismissal is forwarded once and suppresses open-state notifications', async ({ page }) => {
  test.skip(!['react', 'angular', 'vue'].includes(port), 'Framework cancelable request object contract.');
  const { modal, trigger } = await openFixture(page);
  const body = page.locator('body');
  await body.evaluate((node) => {
    node.dataset.preventDismiss = 'true';
  });
  await page.keyboard.press('Escape');
  await expect(body).toHaveAttribute('data-dismiss-count', '1');
  await expect(body).toHaveAttribute('data-dismiss-prevented', 'true');
  await expect(body).not.toHaveAttribute('data-open-count', /.+/);
  await expect(body).not.toHaveAttribute('data-model-count', /.+/);
  await expect(modal).toHaveAttribute('open', '');
  await expect.poll(() => modal.evaluate((el) => el.matches(':modal'))).toBe(true);

  await body.evaluate((node) => {
    delete node.dataset.preventDismiss;
  });
  await page.locator('#close').click();
  await expect(body).toHaveAttribute('data-dismiss-count', '2');
  await expect(body).toHaveAttribute('data-open-count', '1');
  if (port === 'vue') await expect(body).toHaveAttribute('data-model-count', '1');
  await expect(modal).not.toHaveAttribute('open', '');
  await expect(trigger).toBeFocused();
});

test('Drawer authored end placement follows logical direction and fits the viewport', async ({ page }) => {
  const { modal, trigger } = await openFixture(page);
  await expect(modal).toHaveAttribute('data-vf-placement', 'end');
  const expectEndPlacement = async (dir) => {
    await page.locator('html').evaluate((el, value) => (el.dir = value), dir);
    await expect
      .poll(() =>
        modal.evaluate(
          (el, direction) => {
            const rect = el.getBoundingClientRect();
            const right = window.innerWidth - rect.right;
            const bottom = window.innerHeight - rect.bottom;
            const edge = direction === 'rtl' ? rect.left : right;
            return {
              attached: Math.abs(edge) < 3,
              contained: rect.left >= -2 && right >= -2 && rect.top >= -2 && bottom >= -2,
              modal: el.matches(':modal'),
            };
          },
          dir,
        ),
      )
      .toEqual({ attached: true, contained: true, modal: true });
  };
  await expectEndPlacement('ltr');
  await expectEndPlacement('rtl');

  // Framework fixtures prove their real rendered placement and responsive
  // integration. The full authored-attribute CSS matrix belongs to Web.
  if (port !== 'web') {
    await page.setViewportSize({ width: 320, height: 480 });
    await page.locator('html').evaluate((el) => {
      el.style.fontSize = '200%';
    });
    await expectEndPlacement('rtl');
    await expect(modal).toHaveAttribute('data-vf-placement', 'end');
  }
  await page.keyboard.press('Escape');
  await expect(modal).not.toHaveAttribute('open', '');
  await expect(trigger).toBeFocused();
});

if (port === 'web') {
  test('Web Drawer placement covers all edges, RTL and enlarged text', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    const { modal, trigger } = await openFixture(page);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });

    for (const dir of ['ltr', 'rtl']) {
      await page.locator('html').evaluate((el, value) => el.setAttribute('dir', value), dir);
      for (const placement of ['start', 'end', 'top', 'bottom']) {
        await modal.evaluate((el, value) => el.setAttribute('data-vf-placement', value), placement);
        await expect
          .poll(() =>
            modal.evaluate(
              (el, context) => {
                const rect = el.getBoundingClientRect();
                const width = window.innerWidth;
                const height = window.innerHeight;
                const left = rect.left;
                const right = width - rect.right;
                const top = rect.top;
                const bottom = height - rect.bottom;
                const edge =
                  context.placement === 'start'
                    ? context.dir === 'rtl'
                      ? right
                      : left
                    : context.placement === 'end'
                      ? context.dir === 'rtl'
                        ? left
                        : right
                      : context.placement === 'top'
                        ? top
                        : bottom;
                return {
                  attached: Math.abs(edge) < 3,
                  contained: left >= -2 && right >= -2 && top >= -2 && bottom >= -2,
                  modal: el.matches(':modal'),
                };
              },
              { placement, dir },
            ),
          )
          .toEqual({ attached: true, contained: true, modal: true });
      }
    }

    await page.keyboard.press('Escape');
    await expect(modal).not.toHaveAttribute('open', '');
    await expect(trigger).toBeFocused();
  });
}

test('Drawer opt-in backdrop dismissal remains distinct from clicking interior padding', async ({ page }) => {
  test.skip(port === 'web', 'Native Web fixture does not author backdrop dismissal policy.');
  const { modal, trigger } = await openFixture(page);
  const box = await modal.boundingBox();
  if (!box) throw new Error('Missing dialog geometry');

  await page.mouse.click(box.x + 4, box.y + 4);
  await expect(modal).toHaveAttribute('open', '');
  await expect(page.locator('body')).not.toHaveAttribute('data-dismiss-reason', /.+/);

  await page.mouse.click(5, 5);
  await expect(modal).not.toHaveAttribute('open', '');
  await expect(page.locator('body')).toHaveAttribute('data-dismiss-reason', 'backdrop');
  await expect(trigger).toBeFocused();
});

test('React Drawer animates content without moving its modal shell and dismisses during motion', async ({ page }) => {
  test.skip(port !== 'react', 'React public component motion evidence.');
  await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'none' });
  const { modal, trigger } = await openFixture(page);
  const title = modal.locator('[data-vf-dialog-title]');
  await expect(modal).toHaveCSS('animation-name', 'vf-motion-enter-reveal');
  await expect(title).toHaveCSS('animation-name', 'vf-motion-enter-slide');
  await expect(title).toHaveCSS('animation-duration', '0.22s');
  const offset = (node) => getComputedStyle(node).getPropertyValue('--_vf-motion-slide-x').trim();
  const logicalOffset = await modal.evaluate(offset);
  await page.locator('html').evaluate((node) => {
    node.dir = 'rtl';
  });
  expect(await modal.evaluate(offset)).not.toBe(logicalOffset);
  await expect(modal).toHaveCSS('translate', 'none');
  await page.keyboard.press('Escape');
  await expect(modal).not.toHaveAttribute('open', '');
  await expect(trigger).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await trigger.click();
  await expect(modal).toHaveCSS('animation-name', 'none');
  await expect(title).toHaveCSS('animation-name', 'none');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('Drawer structured sibling regions preserve native dismissal', async ({ page }, testInfo) => {
  test.skip(!['angular', 'vue', 'elements'].includes(port), 'Sibling named region evidence.');
  await page.setViewportSize({ width: 800, height: 600 });
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'none' });
  const { modal, trigger } = await openFixture(page);
  const header = modal.locator(':scope > [data-vf-dialog-header]');
  const body = modal.locator(':scope > [data-vf-dialog-body]');
  const footer = modal.locator(':scope > [data-vf-dialog-footer]');
  await expect(header).toHaveAttribute('data-vf-dialog-divider', '');
  await expect(footer).not.toHaveAttribute('data-vf-dialog-divider', '');
  await expect(body).toBeVisible();
  await expect(modal).toHaveCSS('display', 'flex');
  expect(await modal.evaluate((node) => node.matches(':modal'))).toBe(true);
  await modal.screenshot({ path: testInfo.outputPath(`${port}-drawer-normal.png`), animations: 'disabled' });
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
  await modal.screenshot({ path: testInfo.outputPath(`${port}-drawer-structured-title.png`), animations: 'disabled' });
  const close = modal.locator('#close');
  await close.scrollIntoViewIfNeeded();
  await close.focus();
  await expect(close).toBeFocused();
  await modal.screenshot({ path: testInfo.outputPath(`${port}-drawer-structured.png`), animations: 'disabled' });
  await page.keyboard.press('Enter');
  await expect(modal).toBeHidden();
  await expect(trigger).toBeFocused();
});
