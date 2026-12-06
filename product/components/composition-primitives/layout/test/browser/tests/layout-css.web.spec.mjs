import { test, expect } from '@playwright/test';

// These scenarios exercise shared Web CSS using native authored/injected markup.
// Actual React component rendering and composed form behavior stay in layout.spec.mjs.
test('granular CSS loads without reset in both import orders and permits consumer overrides', async ({ page }) => {
  await page.goto('/components/layout/web.html');
  const block = page.locator('#stack');
  for (const order of [['granular/styles/tokens.css', 'granular/components/layout/layout.css'], ['granular/components/layout/layout.css', 'granular/styles/tokens.css']]) {
    await page.evaluate((files) => {
      for (const node of Array.from(document.querySelectorAll('link[rel="stylesheet"]'))) node.remove();
      for (const file of files) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = file;
        document.head.append(link);
      }
    }, order);
    await page.waitForFunction(() => document.styleSheets.length >= 2 && Array.from(document.querySelectorAll('link[rel="stylesheet"]')).every(node => node.sheet));
    const imports = await page.evaluate(() => Array.from(document.styleSheets).flatMap(sheet => Array.from(sheet.cssRules).filter(rule => rule instanceof CSSImportRule).map(rule => ({ href: rule.href, loaded: Boolean(rule.styleSheet?.cssRules.length) }))));
    expect(imports).toContainEqual({ href: '../../styles/tokens.css', loaded: true });
    await expect(block).toHaveCSS('gap', '24px');
    await expect(page.locator('#auto-grid')).toHaveCSS('display', 'grid');
    await block.evaluate(node => { node.style.setProperty('--vf-space-lg', '2.5rem'); });
    await expect(block).toHaveCSS('gap', '40px');
    await block.evaluate(node => node.style.removeProperty('--vf-space-lg'));
  }
});

test('semantic AutoGrid ul/ol hosts use shared list spacing while preserving markers and list semantics', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/components/layout/web.html');
  await page.locator('#container').evaluate((host) => {
    for (const tag of ['ul', 'ol']) {
      const list = document.createElement(tag);
      list.id = `semantic-${tag}-grid`;
      list.setAttribute('data-vf-auto-grid', '');
      for (let i = 0; i < 3; i++) {
        const item = document.createElement('li');
        item.textContent = `Item ${i + 1}`;
        list.append(item);
      }
      host.append(list);
    }
  });
  for (const [tag, marker] of [['ul', 'disc'], ['ol', 'decimal']]) {
    const list = page.locator(`#semantic-${tag}-grid`);
    await expect(list).toHaveCSS('display', 'grid');
    await expect(list).toHaveCSS('margin-block-start', '0px');
    await expect(list).toHaveCSS('margin-block-end', '0px');
    await expect(list).toHaveCSS('padding-inline-start', '0px');
    await expect(list).toHaveCSS('list-style-type', marker);
    await expect(list).toHaveCSS('list-style-position', 'inside');
    await expect(list).not.toHaveAttribute('style');
    await expect(list.locator('li')).toHaveCount(3);
    await expect(list.getByRole('listitem')).toHaveCount(3);
  }
  await expect(page.locator('#semantic-ul-grid')).toHaveCSS('gap', '16px');
  await page.locator('#container').evaluate((node) => { node.setAttribute('data-vf-density', 'compact'); });
  await expect(page.locator('#semantic-ul-grid')).toHaveCSS('gap', '8px');
  await page.evaluate(() => { document.documentElement.style.fontSize = '32px'; });
  await page.locator('html').evaluate((node) => { node.setAttribute('dir', 'rtl'); });
  const size = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(size.scrollWidth).toBeLessThanOrEqual(size.clientWidth);
});

test('default Flow and AutoGrid rhythm follows inherited density, explicit gaps stay authoritative', async ({ page }) => {
  await page.goto('/components/layout/web.html');
  await page.evaluate(() => {
    const root = document.querySelector('#container');
    const fixture = document.createElement('section');
    fixture.id = 'density-fixture';
    fixture.innerHTML = `
      <div id="default-flow" data-vf-flow><span>Label</span><span>Control</span></div>
      <div id="default-grid" data-vf-auto-grid><span>One</span><span>Two</span></div>
      <div id="explicit-flow" data-vf-flow data-vf-flow-gap="lg"><span>One</span><span>Two</span></div>
      <div id="explicit-grid" data-vf-auto-grid data-vf-auto-grid-gap="xs"><span>One</span><span>Two</span></div>
      <section data-vf-density="comfortable">
        <div id="nested-comfortable" data-vf-flow><span>One</span><span>Two</span></div>
        <section data-vf-density="compact">
          <div id="nested-compact" data-vf-flow><span>One</span><span>Two</span></div>
        </section>
      </section>`;
    root.append(fixture);
  });
  const flow = page.locator('#default-flow');
  const grid = page.locator('#default-grid');
  await expect(flow).toHaveCSS('gap', '16px');
  await expect(grid).toHaveCSS('gap', '16px');
  await expect(page.locator('#explicit-flow')).toHaveCSS('gap', '24px');
  await expect(page.locator('#explicit-grid')).toHaveCSS('gap', '4px');

  await page.locator('html').evaluate((node) => node.setAttribute('data-vf-density', 'compact'));
  await expect(flow).toHaveCSS('gap', '8px');
  await expect(grid).toHaveCSS('gap', '8px');
  await expect(page.locator('#nested-comfortable')).toHaveCSS('gap', '16px');
  await expect(page.locator('#nested-compact')).toHaveCSS('gap', '8px');
  await expect(page.locator('#explicit-flow')).toHaveCSS('gap', '24px');
  await expect(page.locator('#explicit-grid')).toHaveCSS('gap', '4px');

  await page.locator('#density-fixture').evaluate((node) => {
    node.setAttribute('data-vf-density', 'compact');
    node.style.setProperty('--vf-space-sm', '0.75rem');
  });
  await expect(flow).toHaveCSS('gap', '12px');
  await expect(grid).toHaveCSS('gap', '12px');
  await expect(page.locator('#nested-comfortable')).toHaveCSS('gap', '16px');
  await expect(page.locator('#explicit-flow')).toHaveCSS('gap', '24px');

  await page.locator('html').evaluate((node) => node.setAttribute('data-vf-density', 'comfortable'));
  await page.locator('#density-fixture').evaluate((node) => node.setAttribute('data-vf-density', 'comfortable'));
  await expect(flow).toHaveCSS('gap', '16px');
  await expect(grid).toHaveCSS('gap', '16px');
  await expect(page.locator('#nested-compact')).toHaveCSS('gap', '12px');
  await expect(page.locator('#stack')).toHaveCSS('gap', '24px');
});

test('Float supports logical corners within a positioned region and viewport', async ({ page }) => {
  await page.goto('/components/layout/web.html');
  await page.setViewportSize({ width: 320, height: 800 });
  await page.evaluate(() => {
    const region = document.createElement('section');
    region.id = 'float-region';
    region.style.cssText = 'position:relative;width:240px;height:180px';
    region.innerHTML = '<div id="floating" data-vf-float><button type="button">Add</button></div>';
    document.body.append(region);
  });
  const floating = page.locator('#floating');
  for (const direction of ['ltr', 'rtl']) {
    for (const placement of ['top-start', 'top-end', 'bottom-start', 'bottom-end']) {
      const geometry = await floating.evaluate((el, { direction, placement }) => {
        const parent = el.parentElement;
        parent.dir = direction;
        el.setAttribute('data-vf-float-placement', placement);
        const a = el.getBoundingClientRect(), b = parent.getBoundingClientRect();
        return { left: a.left - b.left, right: b.right - a.right, top: a.top - b.top, bottom: b.bottom - a.bottom };
      }, { direction, placement });
      expect(geometry[placement.startsWith('top') ? 'top' : 'bottom']).toBeCloseTo(16, 0);
      const left = direction === 'ltr' ? placement.endsWith('start') : placement.endsWith('end');
      expect(geometry[left ? 'left' : 'right']).toBeCloseTo(16, 0);
    }
  }
  await floating.evaluate(el => {
    el.setAttribute('data-vf-float-strategy', 'fixed');
    el.setAttribute('data-vf-float-placement', 'bottom-end');
    el.setAttribute('data-vf-float-safe-area', '');
    el.style.setProperty('--vf-float-block-offset', '24px');
  });
  await expect(floating).toHaveCSS('position', 'fixed');
  await expect(floating).toHaveCSS('bottom', '24px');
});
