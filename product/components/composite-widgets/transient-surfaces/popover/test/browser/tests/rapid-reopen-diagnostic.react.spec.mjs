import { test, expect } from '@playwright/test';

test('React Popover same-task native close and immediate trigger activation', async ({ page }, testInfo) => {
  await page.goto('/components/popover/react.html');
  await page.waitForFunction(() => document.body.dataset.popoverReady === 'true');
  const trigger = page.locator('#t');
  const surface = page.locator('#c');
  await trigger.press('Enter');
  await expect(surface).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  const beforeNextTask = await page.evaluate(() => {
    const surface = document.querySelector('#c');
    const trigger = document.querySelector('#t');
    surface.hidePopover();
    const committedAfterClose = trigger.getAttribute('aria-expanded');
    trigger.click();
    return { committedAfterClose, nativeAfterClick: surface.matches(':popover-open') };
  });
  console.log('VF-RAPID-REOPEN', JSON.stringify(beforeNextTask));
  await testInfo.attach('same-task-close-reopen', {
    body: JSON.stringify(beforeNextTask),
    contentType: 'application/json',
  });
  await expect(surface).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(surface).toBeHidden();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});
