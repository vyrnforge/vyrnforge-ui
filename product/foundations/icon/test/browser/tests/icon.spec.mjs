import { test, expect } from '@playwright/test';
import { expectHiddenAndRestored, expectNoAxeViolations } from '../../../../../../tooling/testing/accessibility.mjs';

const port = process.env.VF_COMPONENT_PORT || 'web';

test('Icon exposes one semantic contract across ports', async ({ page }) => {
  await page.goto(`/components/icon/${port}.html`);
  const custom = page.locator('#custom').locator('[data-vf-icon]').or(page.locator('#custom[data-vf-icon]'));
  const decorative = page.locator('#decorative').locator('[data-vf-icon]').or(page.locator('#decorative[data-vf-icon]'));
  const meaningful = page.locator('#meaningful').locator('[data-vf-icon]').or(page.locator('#meaningful[data-vf-icon]'));

  await expect(custom).toHaveAttribute('data-vf-icon-name', 'custom-diamond');
  await expectHiddenAndRestored(custom);
  await expect(custom).toHaveAttribute('aria-hidden', 'true');
  await expect(custom).not.toHaveAttribute('tabindex');
  await expect(custom).not.toHaveAttribute('role');
  await expect(custom).not.toHaveAttribute('aria-label');
  if (port !== 'web') {
    const path = custom.locator('path');
    for (const [key, value] of Object.entries({
      transform: 'translate(0 0)', 'fill-rule': 'evenodd', 'fill-opacity': '0',
      'stroke-opacity': '0.9', 'stroke-miterlimit': '4', 'stroke-dasharray': '40 2',
      'stroke-dashoffset': '0', opacity: '0.8',
    })) await expect(path).toHaveAttribute(key, value);
  }
  await expect(decorative).toHaveAttribute('aria-hidden', 'true');
  await expect(decorative).toHaveAttribute('data-vf-variant', 'outlined');
  await expect(decorative).toHaveAttribute('data-vf-shape', 'rounded');
  await expect(meaningful).toHaveAttribute('role', 'img');
  await expect(meaningful).toHaveAttribute('aria-label', 'Bookmark');
  await expect(meaningful).toHaveAttribute('data-vf-variant', port === 'web' ? 'outlined' : 'filled');
  await expect(meaningful).toHaveAttribute('data-vf-size', 'lg');
  expect(await meaningful.evaluate((element) => getComputedStyle(element).inlineSize)).toBe('24px');

  await expectNoAxeViolations(page);
});

if (port === 'react') {
  test('Icon preserves the check and gear cutouts at consumer sizes', async ({ page }) => {
    await page.goto('/components/icon/react.html');
    const results = await page.locator('#samples svg').evaluateAll((icons) =>
      icons.map((svg) => {
        const path = svg.querySelector('path');
        const check = svg.dataset.vfIconName === 'check-circle';
        return {
          width: svg.getBoundingClientRect().width,
          cutout: path.isPointInFill(check ? new DOMPoint(10.3, 14) : new DOMPoint(12, 12)),
          body: path.isPointInFill(new DOMPoint(12, 6)),
        };
      })
    );
    expect(results).toEqual(Array.from({ length: 12 }, (_, i) => ({
      width: [16, 20, 24][i % 3], cutout: false, body: true,
    })));
  });
}
