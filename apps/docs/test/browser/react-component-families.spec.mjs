import { test, expect } from '@playwright/test';

test('Button family Studio switches actual component adapters and pattern examples', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/next/react/components/button/');
  const studio = page.locator('[data-vf-docs-family-studio]');
  const choices = studio.getByRole('group', { name: 'Button capability', exact: true });
  const choice = unit => choices.locator('[data-vf-docs-capability="' + unit + '"]');
  const choose = async unit => {
    await choice(unit).click();
    await expect(choice(unit)).toHaveAttribute('aria-pressed', 'true');
    await expect(choices.locator('[aria-pressed="true"]')).toHaveCount(1);
  };
  await expect(choice('component:button')).toBeEnabled();
  await expect(choice('component:button')).toHaveAttribute('aria-pressed', 'true');
  expect(await choices.getByRole('button').count()).toBeGreaterThan(1);
  await choice('component:toggle-button').focus();
  await page.keyboard.press('Enter');
  await expect(choice('component:toggle-button')).toBeFocused();
  await expect(choice('component:toggle-button')).toHaveAttribute('aria-pressed', 'true');
  for (const id of ['toggle-button', 'split-button']) {
    await choose('component:' + id);
    await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveCount(1);
    await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveAttribute('data-vf-docs-has-measurement', '');
    await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/' + id);
  }
  await choose('component:split-button');
  await choices.scrollIntoViewIfNeeded();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('button-family-split-desktop.png') });
  await expect(studio.locator('[data-vf-docs-component-measurements="component:split-button"]')).toBeVisible();
  await studio.getByRole('button', { name: 'Inspect measurements', exact: true }).click();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.locator('.vf-docs-measurement-frame').screenshot({ path: testInfo.outputPath('button-family-split-measurement-desktop.png') });
  await choose('pattern:button-group');
  await expect(studio.locator('[data-vf-docs-component-playground]')).toHaveCount(0);
  await expect(studio.getByLabel('Pattern example')).toBeEnabled();
  await studio.getByLabel('Pattern example').selectOption('button-group/vertical');
  await expect(studio.locator('[data-vf-docs-family-pattern-example]')).toHaveAttribute('data-vf-docs-family-pattern-example', 'button-group/vertical');
  await expect(studio.locator('iframe')).toHaveAttribute('src', /examples\/button-group\/vertical\//);
  await studio.getByText('View checked-in React source', { exact: true }).click();
  await expect(studio.locator('pre')).toContainText('@vyrnforge/react/button');
  await page.setViewportSize({ width: 320, height: 900 });
  await choose('component:toggle-button');
  await choices.scrollIntoViewIfNeeded();
  await expect(studio.getByRole('region', { name: 'Generated React usage' })).toContainText('@vyrnforge/react/toggle-button');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({ path: testInfo.outputPath('button-family-toggle-mobile.png') });
  await expect(studio.locator('[data-vf-docs-component-measurements="component:toggle-button"]')).toBeVisible();
  await studio.getByRole('button', { name: 'Inspect measurements', exact: true }).click();
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.locator('.vf-docs-measurement-frame').screenshot({ path: testInfo.outputPath('button-family-toggle-measurement-mobile.png') });
});

test('React primary family navigation retains deep links and distinct API links', async ({ page }) => {
  await page.goto('/next/react/components/button/');
  const nav = page.getByRole('navigation', { name: 'Documentation', exact: true });
  await expect(nav.getByRole('link', { name: 'Button', exact: true })).toHaveAttribute('aria-current', 'page');
  for (const id of ['toggle-button', 'toggle-group', 'split-button']) {
    await expect(nav.locator('a[href="../' + id + '/"]')).toHaveCount(0);
    await expect(nav.locator('a[href="../../api/components/' + id + '/"]')).toBeVisible();
  }
  await expect(nav.locator('a[href="../../patterns/button-group/"]')).toHaveCount(0);
  await page.goto('/next/react/components/toggle-group/');
  await expect(nav.locator('a[aria-current="page"]')).toHaveText('Toggle Group');
  await expect(nav.getByRole('link', { name: 'Button', exact: true })).toHaveAttribute('href', '../button/');
  await page.getByRole('searchbox', { name: 'Search React documentation' }).fill('toggle group');
  await expect(page.locator('[data-vf-docs-react-results]').getByRole('link', { name: 'ToggleGroup', exact: true })).toBeVisible();
});
