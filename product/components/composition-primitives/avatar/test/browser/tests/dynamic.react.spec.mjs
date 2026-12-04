import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';

const route = '/components/avatar/react.html';

test('React Avatar ref forwards host and broken image switches to initials, then recovers on source change', async ({ page }) => {
  await page.goto(route);
  await expect(page.locator('body')).toHaveAttribute('data-avatar-ref-attached', 'true');
  const host = page.locator('#source-change');
  await expect(host).toHaveAttribute('aria-label', 'Alex Chen');
  const image = host.locator('img');
  await expect(image).toHaveCount(1);
  const loaded = () => image.evaluate((node) => ({ complete: node.complete, width: node.naturalWidth, height: node.naturalHeight }));
  await expect.poll(loaded).toEqual({ complete: true, width: 96, height: 96 });
  await page.locator('#break-source').click();
  await expect(host.locator('[data-vf-avatar-initials]')).toHaveText('AC');
  await expect(host.locator('img')).toHaveCount(0);
  await expect(host).toHaveAttribute('aria-label', 'Alex Chen');
  await page.locator('#restore-source').click();
  await expect(image).toHaveCount(1);
  await expect.poll(loaded).toEqual({ complete: true, width: 96, height: 96 });
  await expect(image).toHaveAttribute('alt', '');
  await expect(host).toHaveAttribute('role', 'img');
});

test('React AvatarGroup ref and changing visible limit keep total count and names coherent', async ({ page }) => {
  await page.goto(route);
  await expect(page.locator('body')).toHaveAttribute('data-avatar-group-ref-attached', 'true');
  const group = page.locator('#dynamic-group');
  await expect(group.locator('li')).toHaveCount(3);
  await expect(group.getByRole('img', { name: '5 more reviewers' })).toHaveText('+5');
  await page.locator('#increase-group-limit').click();
  await expect(group.locator('li')).toHaveCount(4);
  await expect(group.getByRole('img', { name: 'Maria García' })).toBeVisible();
  await expect(group.getByRole('img', { name: '4 more reviewers' })).toHaveText('+4');
  await expect(group.getByRole('img', { name: '5 more reviewers' })).toHaveCount(0);
  await expectNoAxeViolations(page);
});
