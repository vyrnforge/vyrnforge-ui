import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';

test('Native Web composes Text typography with semantic and component hooks on one element', async ({ page, browserName }) => {

  await page.goto('/components/text/web.html');

  const semanticHeading = page.locator('#semantic-heading');
  await expect(semanticHeading).toHaveJSProperty('tagName', 'H1');
  expect(await semanticHeading.evaluate((element) => getComputedStyle(element).fontSize)).toBe('14px');
  expect(await semanticHeading.evaluate((element) => getComputedStyle(element).fontWeight)).toBe('400');

  const link = page.locator('#composed-link');
  await expect(link).toHaveJSProperty('tagName', 'A');
  await expect(link).toHaveAttribute('href', '#target');
  expect(await link.evaluate((element) => getComputedStyle(element).fontSize)).toBe('14px');
  expect(await link.evaluate((element) => getComputedStyle(element).fontWeight)).toBe('500');
  expect(await link.evaluate((element) => getComputedStyle(element).textDecorationLine)).toContain('underline');
  expect(await link.evaluate((element) => getComputedStyle(element).color)).not.toBe('rgb(20, 35, 55)');

  const button = page.locator('#composed-button');
  await expect(button).toHaveJSProperty('tagName', 'BUTTON');
  expect(await button.evaluate((element) => getComputedStyle(element).fontSize)).toBe('15px');
  expect(await button.evaluate((element) => getComputedStyle(element).fontWeight)).toBe('600');
  expect(await button.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  expect(await button.evaluate((element) => getComputedStyle(element).color)).not.toBe('rgb(20, 35, 55)');

  const defaultCode = page.locator('#default-code');
  const composedCode = page.locator('#composed-code');
  expect(await defaultCode.evaluate((element) => getComputedStyle(element).fontSize)).toBe('14px');
  expect(await composedCode.evaluate((element) => getComputedStyle(element).fontSize)).toBe('20px');
  expect(await composedCode.evaluate((element) => getComputedStyle(element).fontFamily)).toMatch(/mono/i);

  const defaultKbd = page.locator('#default-kbd');
  const composedKbd = page.locator('#composed-kbd');
  expect(await defaultKbd.evaluate((element) => getComputedStyle(element).fontSize)).toBe('14px');
  expect(await composedKbd.evaluate((element) => getComputedStyle(element).fontSize)).toBe('14px');
  expect(await composedKbd.evaluate((element) => getComputedStyle(element).fontFamily)).toMatch(/mono/i);

  const mark = page.locator('#composed-mark');
  await expect(mark).toHaveJSProperty('tagName', 'MARK');
  expect(await mark.evaluate((element) => getComputedStyle(element).fontSize)).toBe('20px');
  expect(await mark.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');

  const proseHeading = page.locator('#prose-heading');
  const proseExplicit = page.locator('#prose-explicit');
  await expect(proseHeading).toHaveJSProperty('tagName', 'H1');
  await expect(proseExplicit).toHaveJSProperty('tagName', 'H2');
  expect(await proseHeading.evaluate((element) => getComputedStyle(element).fontSize)).toBe('36px');
  expect(await proseExplicit.evaluate((element) => getComputedStyle(element).fontSize)).toBe('14px');

  await expectNoAxeViolations(page);

  if (browserName === 'chromium') {
    await page.screenshot({
      path: test.info().outputPath('text-native-composition.png'),
      fullPage: true,
    });
  }
});


test('the neutral foundation hook works without a Text component and resolves nested scopes', async ({ page }) => {
  await page.goto('/components/text/web.html');
  await page.locator('main').evaluate(main => {
    const scope = document.createElement('section');
    scope.style.setProperty('--vf-font-size-sm', '1.25rem');
    scope.style.color = 'rgb(30, 60, 90)';
    scope.innerHTML = '<p id="neutral-role" data-vf-typography="label-md">Neutral host</p>' +
      '<p id="neutral-conflict" data-vf-text data-vf-text-variant="heading-lg" data-vf-typography="label-md">Neutral wins</p>';
    main.append(scope);
  });
  const neutral = page.locator('#neutral-role');
  await expect(neutral).toHaveCSS('font-size', '20px');
  await expect(neutral).toHaveCSS('font-weight', '600');
  await expect(neutral).toHaveCSS('color', 'rgb(30, 60, 90)');
  await expect(neutral).toHaveCSS('margin-block-start', '20px');
  await expect(page.locator('#neutral-conflict')).toHaveCSS('font-size', '20px');
  await expect(page.locator('#label')).toHaveCSS('font-size', '14px');
});
