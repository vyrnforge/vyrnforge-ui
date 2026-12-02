import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../tooling/testing/accessibility.mjs';
import { expectNoPageInlineOverflow, attachViewportScreenshot } from '../../../../../../tooling/testing/responsive-evidence.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';

test('settings navigation preserves deep links, route history, title and focus while local state remains local', async ({ page }) => {
  test.skip(port !== 'react', 'STD-07 representative route integration is intentionally verified through the React public entrypoints.');

  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/components/app-shell/settings-navigation-react.html?route=%2Fsettings%2Fprofile&tab=preferences');

  const main = page.locator('[data-vf-app-shell-main]');
  const profileLink = page.getByRole('link', { name: 'Profile', exact: true });
  const securityLink = page.getByRole('link', { name: 'Security', exact: true });
  const detailsTab = page.getByRole('tab', { name: 'Details', exact: true });
  const preferencesTab = page.getByRole('tab', { name: 'Preferences', exact: true });

  await expect(page).toHaveTitle('Profile settings');
  await expect(page.getByRole('heading', { level: 1, name: 'Profile settings' })).toBeVisible();
  await expect(profileLink).toHaveAttribute('aria-current', 'page');
  await expect(securityLink).not.toHaveAttribute('aria-current', 'page');
  await expect(preferencesTab).toHaveAttribute('aria-selected', 'true');
  await expect(main).not.toBeFocused();

  await detailsTab.click();
  await expect(detailsTab).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL(/tab=details/);
  await expect(page).toHaveTitle('Profile settings');
  await expect(profileLink).toHaveAttribute('aria-current', 'page');
  await expect(detailsTab).toBeFocused();

  await securityLink.click();
  await expect(page).toHaveURL(/route=%2Fsettings%2Fsecurity/);
  await expect(page).toHaveTitle('Security settings');
  await expect(page.getByRole('heading', { level: 1, name: 'Security settings' })).toBeVisible();
  await expect(securityLink).toHaveAttribute('aria-current', 'page');
  await expect(main).toBeFocused();

  await page.goBack();
  await expect(page).toHaveURL(/route=%2Fsettings%2Fprofile/);
  await expect(page).toHaveURL(/tab=details/);
  await expect(page).toHaveTitle('Profile settings');
  await expect(profileLink).toHaveAttribute('aria-current', 'page');
  await expect(detailsTab).toHaveAttribute('aria-selected', 'true');
  await expect(main).toBeFocused();

  await page.getByRole('link', { name: 'Edit profile', exact: true }).click();
  await expect(page).toHaveURL(/route=%2Fsettings%2Fprofile%2Fedit/);
  await expect(page).toHaveTitle('Edit profile');
  await expect(page.getByRole('heading', { level: 1, name: 'Edit profile' })).toBeVisible();
  await expect(profileLink).toHaveAttribute('aria-current', 'page');
  await expect(main).toBeFocused();

  await page.getByRole('link', { name: 'Return to profile settings', exact: true }).click();
  await expect(page).toHaveURL(/route=%2Fsettings%2Fprofile/);
  await expect(page).toHaveURL(/tab=details/);
  await expect(page).toHaveTitle('Profile settings');
  await expect(main).toBeFocused();

  await page.setViewportSize({ width: 640, height: 800 });
  await expect(page.locator('.settings-persistent-navigation')).toBeHidden();
  const navigationTrigger = page.getByRole('button', { name: 'Settings navigation', exact: true });
  await expect(navigationTrigger).toBeVisible();
  await navigationTrigger.click();
  await expect(page.getByRole('dialog', { name: 'Settings navigation' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Settings' }).getByRole('link', { name: 'Profile', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'Close navigation', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Settings navigation' })).toBeHidden();
  await expect(navigationTrigger).toBeFocused();

  
  await expectNoAxeViolations(page);
});

test('saved display name commits before later Cancel restores that saved value', async ({ page }) => {
  test.skip(port !== 'react', 'The reference settings form is intentionally a React-only consumer task.');

  await page.goto('/components/app-shell/settings-navigation-react.html?route=%2Fsettings%2Fprofile&tab=details');

  const name = page.getByRole('textbox', { name: 'Display name' });
  const status = page.getByRole('status');
  await expect(name).toHaveValue('Avery Example');

  await name.fill('New Visible Name');
  await expect(status).toHaveText('Display name has unsaved changes.');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(name).toHaveValue('New Visible Name');
  await expect(status).toHaveText('Saved display name New Visible Name.');

  await name.fill('Uncommitted Draft');
  await expect(status).toHaveText('Display name has unsaved changes.');
  await page.getByRole('button', { name: 'Cancel edits' }).click();
  await expect(name).toHaveValue('New Visible Name');
  await expect(status).toHaveText('Unsaved profile changes discarded.');
});

test('collapsed rail, mobile Drawer and hierarchy breadcrumb preserve destination names and focus', async ({ page }, testInfo) => {
  test.skip(port !== 'react', 'React representative settings navigation pattern');
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/components/app-shell/settings-navigation-react.html?route=%2Fsettings%2Fprofile%2Fedit&returnTab=details');
  const rail = page.locator('.settings-persistent-navigation');
  const profile = rail.getByRole('link', { name: 'Profile', exact: true });
  const toggle = page.getByRole('button', { name: 'Compact navigation' });
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });
  await expect(breadcrumb.getByRole('link', { name: 'Profile settings' })).toHaveAttribute('href', /route=/);
  await expect(breadcrumb.getByRole('listitem')).toHaveCount(2);
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText('Edit profile');
  await expect(profile).toHaveAttribute('aria-current', 'page');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(profile).toHaveAccessibleName('Profile');
  await expect(profile.locator('[data-vf-side-nav-label]')).toHaveCSS('clip-path', 'inset(50%)');
  await profile.focus();
  await expect(profile).toBeFocused();
  const path = testInfo.outputPath('collapsed-settings-shell.png');
  await page.screenshot({ path, animations: 'disabled' });
  await testInfo.attach('collapsed-settings-shell', { path, contentType: 'image/png' });
  await page.setViewportSize({ width: 360, height: 800 });
  const trigger = page.getByRole('button', { name: 'Settings navigation', exact: true });
  await expect(trigger).toBeFocused();
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Settings navigation' });
  await expect(dialog.getByRole('link', { name: 'Profile', exact: true })).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Profile', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(dialog).toBeHidden();
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(profile).toBeFocused();
  await toggle.click();
  await expect(profile.locator('[data-vf-side-nav-label]')).toHaveCSS('clip-path', 'none');
  await expectNoAxeViolations(page);
});

test('settings navigation preserves responsive draft, actions, focus, reflow and recovery across rail and Drawer transitions', async ({ page }, testInfo) => {
  test.skip(port !== 'react', 'Settings navigation pattern uses the React public-entrypoint fixture.');

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/components/app-shell/settings-navigation-react.html?route=%2Fsettings%2Fprofile&tab=details');

  const draft = page.getByLabel('Display name');
  const save = page.getByRole('button', { name: 'Save profile', exact: true });
  const cancel = page.getByRole('button', { name: 'Cancel edits', exact: true });
  const trigger = page.getByRole('button', { name: 'Settings navigation', exact: true });
  const rail = page.locator('.settings-persistent-navigation');
  const profile = rail.getByRole('link', { name: 'Profile', exact: true });
  const security = rail.getByRole('link', { name: 'Security', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Settings navigation' });

  await draft.fill('Unsaved responsive draft');
  await draft.focus();
  await expect(draft).toBeFocused();
  await expect(draft).toHaveValue('Unsaved responsive draft');
  await expect(page.getByText('Display name has unsaved changes.', { exact: true })).toBeVisible();
  await expect(rail).toBeVisible();
  await expect(trigger).toBeHidden();
  await expectNoPageInlineOverflow(page);
  await attachViewportScreenshot(page, testInfo, 'settings-wide-1280');

  await page.setViewportSize({ width: 640, height: 800 });
  await expect(draft).toHaveValue('Unsaved responsive draft');
  await expect(draft).toBeFocused();
  await expect(save).toBeVisible();
  await expect(cancel).toBeVisible();
  await expect(rail).toBeHidden();
  await expect(trigger).toBeVisible();
  await expectNoPageInlineOverflow(page);
  await attachViewportScreenshot(page, testInfo, 'settings-zoom-equivalent-640');

  await page.setViewportSize({ width: 320, height: 800 });
  await expect(draft).toHaveValue('Unsaved responsive draft');
  await expect(draft).toBeFocused();
  await expect(save).toBeVisible();
  await expect(cancel).toBeVisible();
  await expect(trigger).toBeVisible();
  await expectNoPageInlineOverflow(page);
  await attachViewportScreenshot(page, testInfo, 'settings-reflow-320');

  await draft.press('Tab');
  await expect(save).toBeFocused();

  await trigger.click();
  await expect(page.getByRole('dialog', { name: 'Settings navigation' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Settings' }).getByRole('link', { name: 'Profile', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'Close navigation', exact: true }).click();
  await expect(trigger).toBeFocused();
  await expect(draft).toHaveValue('Unsaved responsive draft');

  
  await expectNoAxeViolations(page);

  // Widen with focus on a surviving control before testing focus transfer
  // from disappearing navigation and dismissal of an open Drawer.
  await draft.focus();
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(draft).toBeFocused();
  await expect(draft).toHaveValue('Unsaved responsive draft');

  await profile.focus();
  await page.setViewportSize({ width: 640, height: 800 });
  await expect(rail).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.press('Enter');
  await expect(drawer).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.press('Enter');
  await expect(drawer).toBeVisible();
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(drawer).toBeHidden();
  await expect(profile).toBeFocused();
  await expect(trigger).toBeHidden();

  await security.click();
  await expect(page).toHaveTitle('Security settings');
  await expect(security).toHaveAttribute('aria-current', 'page');
  await page.goBack();
  await expect(page).toHaveTitle('Profile settings');
  await expect(draft).toHaveValue('Unsaved responsive draft');
  await page.getByRole('button', { name: 'Cancel edits', exact: true }).click();
  await expect(draft).toHaveValue('Avery Example');

  await profile.focus();
  await page.setViewportSize({ width: 640, height: 800 });
  await expect(trigger).toBeFocused();
  await expect(drawer).toBeHidden();
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(profile).toBeFocused();

  await page.goto('/components/app-shell/settings-navigation-react.html?route=unknown');
  await expect(page.getByRole('heading', { level: 1, name: 'Settings page not found' })).toBeVisible();
  await expect(rail.locator('a[aria-current="page"]')).toHaveCount(0);
  await rail.getByRole('link', { name: 'Profile', exact: true }).focus();
  await page.setViewportSize({ width: 640, height: 800 });
  await expect(trigger).toBeFocused();
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(rail.getByRole('link', { name: 'Profile', exact: true })).toBeFocused();
  await page.getByRole('link', { name: 'Return to profile settings' }).click();
  await expect(page).toHaveTitle('Profile settings');
});
