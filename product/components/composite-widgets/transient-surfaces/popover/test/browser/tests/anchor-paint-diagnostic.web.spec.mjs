import { test, expect } from '@playwright/test';

test('diagnose native anchor fallback paint invalidation without changing production CSS', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.emulateMedia({ reducedMotion: 'reduce' });

  const results = [];
  for (const candidate of ['current', 'legacy', 'explicit-area', 'named-try', 'ancestor', 'pre-open']) {
    await page.goto('/components/popover/web.html');
    await page.locator('html').evaluate((root) => {
      root.dataset.vfTheme = 'light';
      root.style.fontSize = '200%';
    });
    const surface = page.locator('#c');
    await page.addStyleTag({ content: `
      @position-try --vf-qa-above { position-area: top span-right; }
    ` });
    await surface.evaluate((node, candidate) => {
      if (candidate === 'legacy')
        node.style.boxShadow =
          'var(--vf-shadow-popover, 0 0.5rem 1.5rem color-mix(in srgb, var(--vf-color-text) 18%, transparent))';
      if (candidate === 'explicit-area') node.style.positionTryFallbacks = 'top span-right';
      if (candidate === 'named-try') node.style.positionTryFallbacks = '--vf-qa-above';
      if (candidate === 'pre-open') node.style.setProperty('--vf-shadow-popover', '0 0 0 9px rgb(4 5 6)');
    }, candidate);
    await page.locator('#t').click();
    await expect(surface).toBeVisible();
    const read = () => surface.evaluate((node) => {
      const style = getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      const trigger = document.querySelector('#t').getBoundingClientRect();
      return {
        theme: document.documentElement.dataset.vfTheme,
        background: style.backgroundColor,
        color: style.color,
        shadow: style.boxShadow,
        component: style.getPropertyValue('--vf-shadow-popover'),
        area: style.positionArea,
        fallback: style.positionTryFallbacks,
        above: rect.bottom <= trigger.top + 1,
        contained: rect.top >= 0 && rect.bottom <= innerHeight + 1 && rect.left >= 0 && rect.right <= innerWidth + 1,
      };
    });
    const before = await read();
    await surface.evaluate((node, candidate) => {
      const scope = candidate === 'ancestor' ? document.documentElement : node;
      scope.style.setProperty('--vf-shadow-popover', '0 0 0 9px rgb(4 5 6)');
    }, candidate);
    const override = await read();
    await page.locator('html').evaluate((node) => { node.dataset.vfTheme = 'dark'; });
    const themed = await read();
    await surface.evaluate((node) => { node.style.boxShadow = '0 0 0 11px rgb(7 8 9)'; });
    const direct = await read();
    const result = { candidate, before, override, themed, direct };
    results.push(result);
    console.log('VF-ANCHOR-DIAGNOSTIC', JSON.stringify(result));
    await testInfo.attach(candidate, { body: JSON.stringify(result, null, 2), contentType: 'application/json' });
  }
  // This is a measurement experiment, not a passing override conformance test.
  // Require the production case to have actually selected the fallback and fit.
  expect(results[0].before.above).toBe(true);
  expect(results[0].before.contained).toBe(true);
});
