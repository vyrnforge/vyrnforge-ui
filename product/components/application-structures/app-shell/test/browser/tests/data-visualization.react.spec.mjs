import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';
import { expectNoPageInlineOverflow, attachViewportScreenshot } from '../../../../../../../tooling/testing/responsive-evidence.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';

test('STD-22 trend distinguishes missing and estimated data and preserves an exact nonvisual data path', async ({ page }, testInfo) => {
  test.skip(port !== 'react', 'STD-22 representative consumer evidence is intentionally verified through the React public AppShell entrypoint.');

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/components/app-shell/data-visualization-react.html');

  await expect(page.getByRole('heading', { name: 'Weekly completion rate, 6 Jul–24 Aug 2026' })).toBeVisible();
  await expect(page.getByText('Completion increased from 71% to an estimated 85%; the 20 Jul observation is missing, and the 24 Aug estimate ranges from 82% to 88%.', { exact: true })).toBeVisible();
  await expect(page.locator('.viz-observed-line[data-segment="before-gap"]')).toHaveCount(1);
  await expect(page.locator('.viz-observed-line[data-segment="after-gap"]')).toHaveCount(1);
  await expect(page.locator('[data-status="missing"]')).toHaveCount(1);
  await expect(page.locator('[data-status="estimated"]')).toHaveCount(1);
  await expect(page.locator('.viz-uncertainty')).toHaveCount(1);
  const trend = page.getByRole('img', { name: /Weekly completion rate trend/ });
  await expect(trend).toBeVisible();
  // Verify the SVG actually omits the missing observation and connects only
  // the observed points, rather than trusting the authored data attributes.
  const geometry = await trend.evaluate((svg) => {
    const points = (selector) => {
      const list = svg.querySelector(selector).points;
      return Array.from({ length: list.numberOfItems }, (_, index) => {
        const point = list.getItem(index);
        return [point.x, point.y];
      });
    };
    const observed = Array.from(svg.querySelectorAll('.viz-observed-point'), point => [point.cx.baseVal.value, point.cy.baseVal.value]);
    const missing = svg.querySelector('.viz-missing-marker line');
    const estimated = svg.querySelector('.viz-estimated-point');
    const uncertainty = svg.querySelector('.viz-uncertainty');
    return {
      before: points('[data-segment="before-gap"]'),
      after: points('[data-segment="after-gap"]'),
      observed,
      missingX: (missing.x1.baseVal.value + missing.x2.baseVal.value) / 2,
      estimateY: estimated.cy.baseVal.value,
      uncertaintyY: [uncertainty.y1.baseVal.value, uncertainty.y2.baseVal.value],
      observedDash: getComputedStyle(svg.querySelector('.viz-observed-line')).strokeDasharray,
      estimatedDash: getComputedStyle(svg.querySelector('.viz-estimated-line')).strokeDasharray,
    };
  });
  expect(geometry.observed).toHaveLength(6);
  expect(geometry.before).toEqual(geometry.observed.slice(0, 2));
  expect(geometry.after).toEqual(geometry.observed.slice(2));
  expect(geometry.before[1][0]).toBeLessThan(geometry.missingX);
  expect(geometry.after[0][0]).toBeGreaterThan(geometry.missingX);
  expect(geometry.uncertaintyY[0]).toBeLessThan(geometry.estimateY);
  expect(geometry.uncertaintyY[1]).toBeGreaterThan(geometry.estimateY);
  expect(geometry.observedDash).toBe('none');
  expect(geometry.estimatedDash).not.toBe('none');

  const dashboardBox = await page.locator('.viz-dashboard').boundingBox();
  expect(dashboardBox?.width).toBeGreaterThan(900);

  const trendTable = page.getByRole('table', { name: 'Weekly completion rate data' });
  await expect(trendTable).toBeVisible();
  const missingRow = trendTable.getByRole('row', { name: /Jul 20/ });
  await expect(missingRow).toContainText('Missing observation');
  const estimateRow = trendTable.getByRole('row', { name: /Aug 24/ });
  await expect(estimateRow).toContainText('Estimated');
  await expect(estimateRow).toContainText('82%–88%');

  await expectNoPageInlineOverflow(page);
  await attachViewportScreenshot(page, testInfo, 'visualization-wide-1280');

  await page.setViewportSize({ width: 320, height: 900 });
  await expect(page.locator('.viz-trend')).toBeHidden();
  await expect(page.getByText('Completion increased from 71% to an estimated 85%; the 20 Jul observation is missing, and the 24 Aug estimate ranges from 82% to 88%.', { exact: true })).toBeVisible();
  await expect(trendTable).toBeVisible();
  await expect(missingRow).toContainText('Missing observation');
  await expect(estimateRow).toContainText('82%–88%');
  const trendDataRegion = page.getByLabel('Scrollable weekly completion rate data');
  await trendDataRegion.focus();
  await expect(trendDataRegion).toBeFocused();
  await expectNoPageInlineOverflow(page);
  await attachViewportScreenshot(page, testInfo, 'visualization-reflow-320');

  
  await expectNoAxeViolations(page);
});

test('STD-22 categorical comparison uses a zero-based magnitude encoding and localized exact values', async ({ page }) => {
  test.skip(port !== 'react', 'STD-22 representative consumer evidence is intentionally verified through the React public AppShell entrypoint.');

  await page.setViewportSize({ width: 960, height: 900 });
  await page.goto('/components/app-shell/data-visualization-react.html?locale=de-DE');

  await expect(page.locator('[data-example-locale="de-DE"]')).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Completed orders by channel' })).toBeVisible();
  const bars = page.locator('.viz-bars');
  await expect(bars).toHaveAttribute('data-scale-min', '0');
  await expect(bars.locator('.viz-zero-label')).toHaveText('0');
  const rows = bars.locator('.viz-bar-row');
  await expect(rows).toHaveCount(4);
  const widths = await rows.evaluateAll(nodes => nodes.map(node => ({
    name: node.querySelector('.viz-bar-label').textContent,
    track: node.querySelector('.viz-bar-track').clientWidth,
    bar: node.querySelector('.viz-bar').getBoundingClientRect().width,
  })));
  const expected = [['Web', 1248], ['Partner', 936], ['Retail', 812], ['Phone', 504]];
  for (const [index, [name, value]] of expected.entries()) {
    expect(widths[index].name).toBe(name);
    expect(widths[index].track).toBeGreaterThan(0);
    expect(widths[index].bar).toBeGreaterThan(0);
    expect(Math.abs(widths[index].bar - widths[index].track * value / 1248)).toBeLessThanOrEqual(1);
  }
  await expect(page.getByText('Web leads with 1.248 completed orders, followed by Partner at 936.', { exact: true })).toBeVisible();

  const comparisonTable = page.getByRole('table', { name: 'Completed order counts by channel' });
  await expect(comparisonTable).toBeVisible();
  await expect(comparisonTable.getByRole('row', { name: /Web/ })).toContainText('1.248');
  await expect(comparisonTable.getByRole('row', { name: /Partner/ })).toContainText('936');
  const comparisonDataRegion = page.getByLabel('Scrollable completed order counts by channel');
  await comparisonDataRegion.focus();
  await expect(comparisonDataRegion).toBeFocused();
  await expectNoPageInlineOverflow(page);

  
  await expectNoAxeViolations(page);
});
