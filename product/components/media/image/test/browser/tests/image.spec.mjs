import { test, expect } from '@playwright/test';
import { expectHiddenAndRestored, expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';

const imagePort = process.env.VF_COMPONENT_PORT === 'react' ? 'react' : 'web';
const imageFixtureUrl = '/components/image/' + imagePort + '.html';

test('Image preserves native semantics, responsive ratio and authored presentation', async ({ page }) => {
  await page.goto(imageFixtureUrl);
  const image = page.locator('#image');
  if (imagePort === 'react') {
    await expect(page.locator('body')).toHaveAttribute('data-image-ref-attached', 'true');
    await expect(page.locator('img[data-vf-image]')).toHaveCount(4);
  }

  await expect(image).toHaveJSProperty('tagName', 'IMG');
  await expectHiddenAndRestored(image);
  await expect(image).toHaveCSS('display', 'block');
  await expect(image).toHaveAttribute('alt', 'Sample placeholder');
  await expect(image).toHaveAttribute('width', '16');
  await expect(image).toHaveAttribute('height', '16');
  await expect(image).toHaveAttribute('loading', 'lazy');
  await expect(image).toHaveAttribute('decoding', 'async');
  await expect(image).toHaveAttribute('fetchpriority', 'low');
  await expect(image).toHaveAttribute('referrerpolicy', 'no-referrer');
  await expect(image).toHaveAttribute('sizes', '16px');
  // The explicit dimensions alone can mask a missing or broken source.
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((node) => ({ complete: node.complete, width: node.naturalWidth, height: node.naturalHeight })))
    .toEqual({ complete: true, width: 8, height: 8 });

  expect(await image.evaluate((el) => getComputedStyle(el).display)).toBe('block');
  expect(await image.evaluate((el) => getComputedStyle(el).maxInlineSize)).toBe('100%');
  expect(await image.evaluate((el) => getComputedStyle(el).blockSize)).toBe('16px');

  const responsive = page.locator('#responsive-image');
  await expect(responsive).toHaveAttribute('width', '640');
  await expect(responsive).toHaveAttribute('height', '320');
  await expect(responsive).toHaveAttribute('alt', 'Pale blue rectangle');
  await expect.poll(() => responsive.evaluate((node) => ({ complete: node.complete, width: node.naturalWidth, height: node.naturalHeight })))
    .toEqual({ complete: true, width: 640, height: 320 });

  const dimensions = await responsive.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  });
  expect(dimensions.width).toBeGreaterThan(0);
  expect(dimensions.width).toBeLessThanOrEqual(120);
  expect(Math.abs(dimensions.height - dimensions.width / 2)).toBeLessThan(1);

  const decorative = page.locator('#decorative-image');
  await expect(decorative).toHaveAttribute('alt', '');
  await expect(decorative).toHaveJSProperty('tabIndex', -1);
  expect(await decorative.getAttribute('role')).toBeNull();
  expect(await decorative.getAttribute('aria-hidden')).toBeNull();

  const figure = page.locator('#captioned-figure');
  await expect(figure).toHaveJSProperty('tagName', 'FIGURE');
  await expect(figure.locator('img')).toHaveAttribute('alt', 'Blue circle on a light background');
  await expect(figure.locator('figcaption')).toHaveText('Simple geometric study');
  for (const target of [decorative, figure.locator('img')]) {
    await expect.poll(() => target.evaluate((node) => ({ complete: node.complete, width: node.naturalWidth, height: node.naturalHeight })))
      .toEqual({ complete: true, width: 40, height: 20 });
  }
  await expectNoAxeViolations(page);
});
