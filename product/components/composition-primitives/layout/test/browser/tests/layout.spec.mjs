import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';

const port = process.env.VF_COMPONENT_PORT || 'web';
const trackCount = value => value.trim().split(/\s+/).filter(Boolean).length;

test('Flow and AutoGrid preserve native composition across application surfaces', async ({ page }, testInfo) => {
  await page.goto(`/components/layout/${port}.html`);
  const block = page.locator('#stack');
  const actions = page.locator('#actions');
  const inline = page.locator('#inline');
  const autoGrid = page.locator('#auto-grid');
  await expect(page.locator('#container')).toHaveJSProperty('tagName', 'MAIN');
  await expect(block).toHaveJSProperty('tagName', 'SECTION');
  await expect(autoGrid).toHaveJSProperty('tagName', 'SECTION');
  await expect(block).toHaveCSS('display', 'flex');
  await expect(block).toHaveCSS('flex-direction', 'column');
  await expect(block).toHaveCSS('gap', '24px');
  // Chromium may serialize the equivalent flex-flow-relative start as flow-start.
  await expect(block).toHaveCSS('align-items', /^(flex|flow)-start$/);
  // Preserve a behavioral check: children align to the actual left edge in LTR.
  const startAlignment = await block.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return Array.from(element.children).every((child) => Math.abs(child.getBoundingClientRect().left - rect.left) < 1);
  });
  expect(startAlignment).toBe(true);
  await expect(actions).toHaveCSS('flex-direction', 'row');
  await expect(actions).toHaveCSS('flex-wrap', 'wrap');
  await expect(actions).toHaveCSS('gap', '8px');
  await expect(inline).toHaveCSS('flex-direction', 'row');
  await expect(inline).toHaveCSS('flex-wrap', 'nowrap');
  await expect(inline).toHaveCSS('align-items', 'baseline');
  await expect(autoGrid).toHaveCSS('display', 'grid');
  await expect(autoGrid).toHaveCSS('gap', '8px');
  expect(trackCount(await autoGrid.evaluate(el => getComputedStyle(el).gridTemplateColumns))).toBe(3);
  await autoGrid.evaluate(el => { el.style.inlineSize = '19rem'; });
  expect(trackCount(await autoGrid.evaluate(el => getComputedStyle(el).gridTemplateColumns))).toBe(2);

  const first = await page.locator('#first').boundingBox();
  const second = await page.locator('#second').boundingBox();
  expect(first).not.toBeNull();
  expect(second).not.toBeNull();
  expect(Math.abs(first.y - second.y)).toBeLessThan(1);
  expect(first.x).toBeGreaterThan(second.x);
  const input = page.locator('#search');
  await input.focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#controls button')).toBeFocused();
  await expect(page.locator('#controls')).not.toHaveAttribute('role');

  for (const old of ['stack', 'inline', 'cluster', 'container', 'control-group', 'grid', 'aspect-ratio', 'field', 'fieldset', 'radio-group']) {
    await expect(page.locator(`[data-vf-${old}]`)).toHaveCount(0);
  }
  for (const tag of ['vf-stack', 'vf-inline', 'vf-cluster', 'vf-auto-grid', 'vf-container', 'vf-control-group']) {
    await expect(page.locator(tag)).toHaveCount(0);
  }
  await expectNoAxeViolations(page);
  await page.screenshot({ path: testInfo.outputPath(`layout-flow-${port}.png`), fullPage: true });
});

test('intrinsic narrow and RTL compositions preserve reading and focus order', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`/components/layout/${port}.html`);
  const actions = page.locator('#actions');
  const grid = page.locator('#auto-grid');
  await expect(actions).toHaveCSS('flex-wrap', 'wrap');
  await expect(actions).toHaveAttribute('dir', 'rtl');
  expect(trackCount(await grid.evaluate(el => getComputedStyle(el).gridTemplateColumns))).toBe(1);
  const size = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(size.scroll).toBeLessThanOrEqual(size.client);
  await page.locator('#search').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#controls button')).toBeFocused();
});

test('theme, consumer overrides, density and forced-colors do not change structural semantics', async ({ page }) => {
  await page.goto(`/components/layout/${port}.html`);
  const block = page.locator('#stack');
  await block.evaluate(el => {
    el.setAttribute('data-vf-theme', 'dark');
    el.setAttribute('data-vf-density', 'compact');
    el.style.setProperty('--vf-space-lg', '2rem');
  });
  await expect(block).toHaveCSS('gap', '32px');
  await expect(block).toHaveCSS('flex-direction', 'column');
  await page.emulateMedia({ forcedColors: 'active' });
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  await expect(page.locator('#search')).toBeVisible();
  await page.locator('#search').focus();
  await expect(page.locator('#search')).toBeFocused();
});

test('granular CSS loads without reset in both import orders and permits consumer overrides', async ({ page }) => {
  await page.goto(`/components/layout/${port}.html`);
  const block = page.locator('#stack');
  for (const order of [['tokens-only.css', 'layout-only.css'], ['layout-only.css', 'tokens-only.css']]) {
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
    await expect(block).toHaveCSS('gap', '24px');
    await expect(page.locator('#auto-grid')).toHaveCSS('display', 'grid');
    await block.evaluate(node => { node.style.setProperty('--vf-space-lg', '2.5rem'); });
    await expect(block).toHaveCSS('gap', '40px');
    await block.evaluate(node => node.style.removeProperty('--vf-space-lg'));
  }
});


test('semantic AutoGrid ul/ol hosts use shared list spacing while preserving markers and list semantics', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`/components/layout/${port}.html`);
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

test('200 percent root text scaling preserves responsive Flow and AutoGrid access at 320 CSS px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`/components/layout/${port}.html`);
  await page.evaluate(() => { document.documentElement.style.fontSize = '32px'; });
  await expect(page.locator('#auto-grid')).toHaveCSS('display', 'grid');
  const dimensions = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
  await expect(page.locator('#controls button')).toBeVisible();
  await expect(page.locator('#first')).toBeVisible();
});

test('default Flow and AutoGrid rhythm follows inherited density, explicit gaps stay authoritative', async ({ page }) => {
  await page.goto(`/components/layout/${port}.html`);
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

test('default density rhythm works without reset at 320 CSS pixels and preserves source focus order', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`/components/layout/${port}.html`);
  await page.locator('html').evaluate((node) => {
    node.setAttribute('data-vf-density', 'compact');
    node.style.fontSize = '200%';
    node.dir = 'rtl';
  });
  const actions = page.locator('#actions');
  await expect(actions).toHaveCSS('gap', '16px');
  await expect(actions).toHaveCSS('flex-wrap', 'wrap');
  const size = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    width: document.documentElement.clientWidth,
  }));
  expect(size.scroll).toBeLessThanOrEqual(size.width);
  await page.locator('#search').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#controls button')).toBeFocused();
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(page.locator('#search')).toBeVisible();
});

test('default-first React form retains accessible relationships across actual-size density and theme states', async ({ page }, testInfo) => {
  test.skip(port !== 'react', 'Only React ships the typed Flow/Input/Text form composition');

  for (const viewport of [{ name: 'wide', width: 1024, height: 768 }, { name: '320', width: 320, height: 768 }]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    for (const theme of ['light', 'dark']) {
      for (const density of ['comfortable', 'compact']) {
        await page.goto('/components/layout/react-form.html');
        await page.locator('html').evaluate((node, config) => {
          node.setAttribute('data-vf-theme', config.theme);
          node.setAttribute('data-vf-density', config.density);
        }, { theme, density });
        const flow = page.locator('#react-flow-block');
        const input = page.getByRole('textbox', { name: 'Contact email' });
        const help = page.locator('#layout-react-email-help');
        await expect(flow).toHaveCSS('gap', density === 'comfortable' ? '16px' : '8px');
        await expect(input).toHaveCSS('min-height', density === 'comfortable' ? '40px' : '32px');
        await expect(input).toHaveAttribute('aria-describedby', 'layout-react-email-help');
        await expect(help).toHaveCSS('margin-top', '0px');
        await expect(help).toHaveCSS('margin-bottom', '0px');
        await expect(input).toBeVisible();
        const widths = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
        }));
        expect(widths.scroll).toBeLessThanOrEqual(widths.client);
        await input.focus();
        await expect(input).toBeFocused();
        expect(await input.evaluate(node => getComputedStyle(node).outlineStyle)).not.toBe('none');
        // Keep representative narrow captures. All eight actual-size states
        // still exercise the same relationships, geometry and focus above.
        if (viewport.name === '320' && ((theme === 'light' && density === 'comfortable') || (theme === 'dark' && density === 'compact'))) {
          await page.screenshot({
            path: testInfo.outputPath(`react-default-form-${theme}-${density}-${viewport.name}.png`),
            fullPage: true,
          });
        }
      }
    }
  }

  await page.setViewportSize({ width: 320, height: 768 });
  await page.goto('/components/layout/react-form.html');
  await page.locator('html').evaluate(node => {
    node.setAttribute('data-vf-theme', 'dark');
    node.setAttribute('data-vf-density', 'comfortable');
    node.style.fontSize = '200%';
    node.dir = 'rtl';
  });
  const flow = page.locator('#react-flow-block');
  await expect(flow).toHaveCSS('gap', '32px');
  await page.locator('#form-example').evaluate(node => node.setAttribute('data-vf-density', 'compact'));
  await expect(flow).toHaveCSS('gap', '16px');
  const nestedInput = page.getByRole('textbox', { name: 'Contact email' });
  await nestedInput.focus();
  // Run axe against normal rendered colors: Chromium forced-colors emulation paints
  // system colors that axe's computed-style contrast calculation does not observe.
  await expectNoAxeViolations(page);
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(nestedInput).toBeFocused();
  expect(await nestedInput.evaluate(node => getComputedStyle(node).outlineStyle)).not.toBe('none');
  const dimensions = await page.evaluate(() => {
    const client = document.documentElement.clientWidth;
    return {
      scroll: document.documentElement.scrollWidth,
      client,
      overflowing: [...document.querySelectorAll('main, main *')].flatMap(element => {
        const rect = element.getBoundingClientRect();
        if (rect.left >= -1 && rect.right <= client + 1) return [];
        return [{ element: element.id || element.tagName, left: rect.left, right: rect.right, width: rect.width }];
      }),
    };
  });
  expect(dimensions.scroll, JSON.stringify(dimensions.overflowing)).toBeLessThanOrEqual(dimensions.client);
  expect(dimensions.overflowing).toEqual([]);
  await expect(nestedInput).toHaveAttribute('aria-describedby', 'layout-react-email-help');
  await page.screenshot({ path: testInfo.outputPath('react-default-form-rtl-320-200pct-forced-colors.png'), fullPage: true });
});

test('Float supports logical corners within a positioned region and viewport', async ({ page }) => {
  await page.goto(`/components/layout/${port}.html`);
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
