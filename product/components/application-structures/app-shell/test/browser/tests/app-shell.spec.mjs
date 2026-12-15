import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';

test('app shell preserves landmarks, shared chrome, full-bleed desktop structure, and responsive structure', async ({ page }) => {
  test.skip(port !== 'web', 'Static native HTML and shared CSS; real framework mounts are covered by optional-navigation.spec.mjs.');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/components/app-shell/web.html');
  await expect(page.locator('main')).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'Primary' })).toHaveCount(1);
  const presentation = await page.evaluate(() => {
    const shell = document.querySelector('[data-vf-app-shell]');
    const header = document.querySelector('[data-vf-app-shell-header]');
    const body = document.querySelector('[data-vf-app-shell-body]');
    const navigation = document.querySelector('[data-vf-app-shell-navigation]');
    const shellStyle = getComputedStyle(shell);
    const headerStyle = getComputedStyle(header);
    const navigationStyle = getComputedStyle(navigation);
    return {
      viewport: document.documentElement.clientWidth,
      shell: shell.getBoundingClientRect().width,
      body: body.getBoundingClientRect().width,
      headerBorder: headerStyle.borderBlockEndWidth,
      headerShadow: headerStyle.boxShadow,
      navBorder: navigationStyle.borderInlineEndWidth,
      shellBackground: shellStyle.backgroundColor,
      navBackground: navigationStyle.backgroundColor,
    };
  });
  expect(Math.abs(presentation.shell - presentation.viewport)).toBeLessThanOrEqual(1);
  expect(Math.abs(presentation.body - presentation.viewport)).toBeLessThanOrEqual(1);
  expect(presentation.headerBorder).toBe('1px');
  expect(presentation.headerShadow).toBe('none');
  await page.locator('html').evaluate((node) => node.setAttribute('data-vf-theme', 'dark'));
  await expect(page.locator('[data-vf-app-shell-header]')).toHaveCSS('box-shadow', 'none');
  await expect(page.locator('[data-vf-app-shell-header]')).toHaveCSS('border-block-end-width', '1px');
  await page.locator('html').evaluate((node) => node.setAttribute('data-vf-theme', 'light'));
  expect(presentation.navBorder).toBe('1px');
  expect(presentation.navBackground).not.toBe(presentation.shellBackground);
  expect(presentation.shellBackground).toBe('rgb(242, 245, 250)');
  expect(presentation.navBackground).toBe('rgb(255, 255, 255)');
  await page.locator('html').evaluate((node) => node.setAttribute('data-vf-theme', 'dark'));
  await expect(page.locator('[data-vf-app-shell]')).toHaveCSS('background-color', 'rgb(11, 16, 24)');
  await expect(page.locator('[data-vf-app-shell-navigation]')).toHaveCSS('background-color', 'rgb(21, 30, 43)');
  await page.locator('html').evaluate((node) => node.setAttribute('data-vf-theme', 'light'));
  await page.setViewportSize({ width: 640, height: 800 });
  await expect(page.locator('[data-vf-app-shell-body]')).toBeVisible();
  const mobileNavigation = await page.locator('[data-vf-app-shell-navigation]').evaluate((node) => {
    const style = getComputedStyle(node);
    return { inlineEnd: style.borderInlineEndWidth, blockEnd: style.borderBlockEndWidth };
  });
  expect(mobileNavigation.inlineEnd).toBe('0px');
  expect(mobileNavigation.blockEnd).toBe('1px');
  
  await expectNoAxeViolations(page);
});
