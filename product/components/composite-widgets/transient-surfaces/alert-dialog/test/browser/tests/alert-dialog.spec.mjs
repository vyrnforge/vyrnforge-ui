import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';

async function openFixture(page) {
  await page.goto(`/components/alert-dialog/${port}.html`);
  if (port === 'elements') await expect(page.locator('body')).toHaveAttribute('data-modal-ready', 'true');
  const trigger = page.locator('#trigger');
  const modal = page.locator('#modal');
  await expect(modal).not.toHaveAttribute('open', '');
  await trigger.click();
  await expect(modal).toHaveAttribute('open', '');
  expect(await modal.evaluate((el) => el.matches(':modal'))).toBe(true);
  await expect(page.getByRole('alertdialog', { name: 'Confirm changes', exact: true })).toBeVisible();
  await expect(page.locator('#close')).toBeFocused();
  return { modal, trigger };
}

test('alert-dialog public ports preserve native modality, naming, dismissal and focus', async ({ page }) => {
  const { modal, trigger } = await openFixture(page);
  if (port === 'react') await expect(modal).toHaveCSS('animation-name', 'vf-motion-enter-reveal');
  await expect(modal).toHaveAccessibleDescription('Review the consequences before confirming.');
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

test('alert-dialog controlled rejection keeps committed native modality', async ({ page }) => {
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

test('AlertDialog backdrop never dismisses or commits a decision', async ({ page }) => {
  const { modal } = await openFixture(page);
  await page.mouse.click(3, 3);
  await expect(modal).toHaveAttribute('open', '');
  await expect(page.locator('body')).not.toHaveAttribute('data-dismiss-reason', /.+/);
  if (port === 'elements') {
    await page.locator('#owner').evaluate((el) => el.setAttribute('backdrop-dismiss', ''));
    await page.mouse.click(3, 3);
    await expect(modal).toHaveAttribute('open', '');
  }
});

async function openReactAlertDialog(page) {
  const trigger = page.getByRole('button', { name: 'Delete shared collection' });
  await trigger.click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();
  return { trigger, dialog };
}

test.describe('STD-11 destructive AlertDialog workflow', () => {
  test.skip(
    port !== 'react',
    'STD-11 commit-boundary evidence is intentionally bound to the React public entrypoint and deterministic application service.',
  );

  test('Cancel, Escape, and backdrop interaction do not commit and restore focus predictably', async ({ page }) => {
    await page.goto('/components/alert-dialog/destructive-react.html');

    let { trigger, dialog } = await openReactAlertDialog(page);
    await expect(page.getByRole('heading', { name: 'Delete “Quarterly planning”?' })).toBeVisible();
    await expect(
      page.getByText('This permanently removes 14 shared items from the workspace. There is no self-service restore.'),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await expect(page.locator('body')).toHaveAttribute('data-delete-requests', '0');

    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.locator('[data-collection-state]')).toHaveText('Quarterly planning is available.');
    await expect(page.locator('body')).toHaveAttribute('data-delete-requests', '0');

    ({ trigger, dialog } = await openReactAlertDialog(page));
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.locator('body')).toHaveAttribute('data-last-dismiss-reason', 'escape');
    await expect(page.locator('body')).toHaveAttribute('data-delete-requests', '0');

    ({ dialog } = await openReactAlertDialog(page));
    await dialog.evaluate((element) => {
      element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    await expect(dialog).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-delete-requests', '0');
    await page.getByRole('button', { name: 'Cancel' }).click();
  });

  test('delayed and rejected commits preserve decision context until authoritative success', async ({ page }) => {
    await page.goto('/components/alert-dialog/destructive-react.html');
    const { dialog } = await openReactAlertDialog(page);
    const action = page.getByRole('button', { name: 'Delete collection' });

    await action.click();
    await expect(page.getByRole('status')).toHaveText('Deleting collection…');
    await expect(dialog).toBeVisible();
    await expect(action).toBeFocused();
    await expect(page.locator('body')).toHaveAttribute('data-delete-requests', '1');
    await expect(page.locator('[data-collection-state]')).toHaveText('Quarterly planning is available.');

    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-last-dismiss-reason', 'escape');

    await page.evaluate(() => globalThis.__vfAlertDialogTestService.reject());
    await expect(page.getByRole('alert')).toHaveText(
      'Deletion failed. Nothing was deleted. Review the consequence and retry.',
    );
    await expect(dialog).toBeVisible();
    await expect(action).toBeFocused();
    await expect(page.locator('[data-collection-state]')).toHaveText('Quarterly planning is available.');

    await action.click();
    await expect(page.getByRole('status')).toHaveText('Deleting collection…');
    await expect(page.locator('body')).toHaveAttribute('data-delete-requests', '2');
    await expect(page.locator('[data-collection-state]')).toHaveText('Quarterly planning is available.');

    await page.evaluate(() => globalThis.__vfAlertDialogTestService.resolve());
    await expect(dialog).toBeHidden();
    await expect(page.locator('[data-collection-state]')).toHaveText('Quarterly planning deleted.');
    await expect(page.getByRole('button', { name: 'Collection deleted' })).toBeFocused();
  });
});

test('AlertDialog structured sibling regions preserve native dismissal', async ({ page }, testInfo) => {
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
  await modal.screenshot({ path: testInfo.outputPath(`${port}-alert-dialog-normal.png`), animations: 'disabled' });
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
  await modal.screenshot({ path: testInfo.outputPath(`${port}-alert-title.png`), animations: 'disabled' });
  const close = modal.locator('#close');
  await close.scrollIntoViewIfNeeded();
  await close.focus();
  await expect(close).toBeFocused();
  await modal.screenshot({ path: testInfo.outputPath(`${port}-alert-dialog-structured.png`), animations: 'disabled' });
  await page.keyboard.press('Enter');
  await expect(modal).toBeHidden();
  await expect(trigger).toBeFocused();
});
