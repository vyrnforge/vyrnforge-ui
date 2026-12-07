import { test, expect } from '@playwright/test';

const fixture = `<!doctype html>
<style>
  :root { --surface: rgb(255, 255, 255); --ink: rgb(24, 24, 27); --shadow: 0 0 0 5px red; }
  :root[data-theme="dark"] { --surface: rgb(24, 24, 27); --ink: rgb(250, 250, 250); --shadow: 0 0 0 5px blue; }
  body { margin: 0; background: #999; }
  #trigger { position: fixed; bottom: 8px; left: 16px; anchor-name: --source; }
  #panel { position: fixed; position-anchor: --source; inset: auto; margin: 0;
    position-area: bottom span-right; position-try-fallbacks: flip-block;
    width: 160px; height: 100px; padding: 8px; border: 1px solid; color: var(--ink);
    background: var(--surface); box-shadow: var(--shadow); box-sizing: border-box; }
  #text { color: var(--ink); }
  #panel::after { content: ""; display: block; width: 32px; height: 16px; background: var(--surface); }
  @media (forced-colors: active) { #panel { box-shadow: none; } }
</style>
<button id="trigger" popovertarget="panel">Open</button>
<div id="panel" popover><span id="text">Readable text</span></div>`;

async function read(page) {
  return page.evaluate(() => {
    const panel = document.querySelector('#panel');
    const text = document.querySelector('#text');
    const p = getComputedStyle(panel);
    const t = getComputedStyle(text);
    const rect = panel.getBoundingClientRect();
    const anchor = document.querySelector('#trigger').getBoundingClientRect();
    return {
      engine: navigator.userAgent,
      area: p.positionArea,
      above: rect.bottom <= anchor.top + 1,
      contained: rect.top >= 0 && rect.bottom <= innerHeight + 1,
      color: p.color,
      childColor: t.color,
      background: p.backgroundColor,
      pseudoBackground: getComputedStyle(panel, '::after').backgroundColor,
      shadow: p.boxShadow,
      forcedColors: matchMedia('(forced-colors: active)').matches,
    };
  });
}

test('standards-only native anchor fallback diagnostic without library CSS or runtime', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.setContent(fixture);
  await page.locator('#trigger').click();
  const before = await read(page);
  expect(before.above).toBe(true);
  expect(before.contained).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('native-anchor-light.png') });
  await page.locator('html').evaluate((root) => { root.dataset.theme = 'dark'; });
  const dark = await read(page);
  await page.screenshot({ path: testInfo.outputPath('native-anchor-dark.png') });
  await page.emulateMedia({ forcedColors: 'active' });
  const forced = await read(page);
  await page.screenshot({ path: testInfo.outputPath('native-anchor-forced.png') });
  await page.emulateMedia({ forcedColors: 'none' });
  const measurements = { before, dark, forced };
  console.log('VF-NATIVE-ANCHOR-REPRO', JSON.stringify(measurements));
  await testInfo.attach('native-anchor-observations', {
    body: JSON.stringify(measurements, null, 2),
    contentType: 'application/json',
  });
  // Measurement only; do not infer paint conformance from this diagnostic passing.
});
