import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';

const port = process.env.VF_COMPONENT_PORT || 'web';

test('Text preserves native semantics, shared typography and local token scope across ports', async ({ page }) => {
  await page.goto(`/components/text/${port}.html`);

  const heading = page.locator('#heading');
  const body = page.locator('#body');
  const label = page.locator('#label');
  const overline = page.locator('#overline');
  const poster = page.locator('#poster');
  const quote = page.locator('#quote');
  const mark = page.locator('#mark');
  const time = page.locator('#time');

  await expect(heading).toHaveJSProperty('tagName', 'H2');
  await expect(body).toHaveJSProperty('tagName', 'P');
  await expect(label).toHaveJSProperty('tagName', 'SPAN');
  await expect(overline).toHaveJSProperty('tagName', 'SPAN');
  await expect(poster).toHaveJSProperty('tagName', 'P');
  await expect(quote).toHaveJSProperty('tagName', 'BLOCKQUOTE');
  await expect(mark).toHaveJSProperty('tagName', 'MARK');
  await expect(time).toHaveJSProperty('tagName', 'TIME');
  await expect(quote).toHaveAttribute('cite', 'https://example.com/source');
  await expect(time).toHaveAttribute('datetime', '2026-11-10');

  await expect(heading).toHaveAttribute('data-vf-text-variant', 'heading-md');
  await expect(body).toHaveAttribute('data-vf-text-variant', 'body-md');
  await expect(label).toHaveAttribute('data-vf-text-variant', 'label-md');
  await expect(overline).toHaveAttribute('data-vf-text-variant', 'overline');
  await expect(overline).toHaveText('Case-Sensitive Ωß');
  await expect(poster).toHaveAttribute('data-vf-text-variant', 'poster');
  await expect(quote).toHaveAttribute('data-vf-text-variant', 'body-lg');
  await expect(mark).toHaveAttribute('data-vf-text-variant', 'body-md');
  await expect(time).toHaveAttribute('data-vf-text-variant', 'caption');

  expect(await heading.evaluate((element) => getComputedStyle(element).fontSize)).toBe('30px');
  expect(await body.evaluate((element) => getComputedStyle(element).fontSize)).toBe('16px');
  expect(await label.evaluate((element) => getComputedStyle(element).fontSize)).toBe('14px');
  expect(await label.evaluate((element) => getComputedStyle(element).fontWeight)).toBe('600');
  expect(await overline.evaluate((element) => getComputedStyle(element).textTransform)).toBe('none');
  expect(await poster.evaluate((element) => getComputedStyle(element).fontSize)).toBe('42px');
  expect(await poster.evaluate((element) => getComputedStyle(element).fontWeight)).toBe('700');

  
  await expectNoAxeViolations(page);

  // Apply the scoped authoring scenario only after baseline semantics and
  // accessibility have been checked on the same actual port fixture.
  await page.locator('#body').evaluate(node => {
    const scope = document.createElement('section');
    scope.setAttribute('data-vf-theme', 'local-type');
    scope.style.setProperty('--vf-font-size-md', '1.125rem');
    scope.style.setProperty('--vf-font-family-sans', 'Georgia, serif');
    node.before(scope);
    scope.append(node);
  });
  await expect(page.locator('#body')).toHaveCSS('font-size', '18px');
  await expect(page.locator('#body')).toHaveCSS('font-family', /Georgia/);
  const fits = await body.evaluate(node => {
    node.style.inlineSize = '10rem';
    node.textContent = 'UnbrokenIdentifier'.repeat(10);
    return node.scrollWidth <= node.clientWidth;
  });
  expect(fits).toBe(true);
  await expect(page.locator('#label')).toHaveCSS('font-size', '14px');
});
