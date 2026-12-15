import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'web';

async function load(page) {
  await page.goto(`/components/listbox/${port}.html`);
  if (port !== 'web') await page.waitForFunction(() => document.body.dataset.listboxReady === 'true');
}

async function assertListboxSemantics(page) {
  await expect(page.getByRole('listbox', { name: 'Choose an item' })).toBeVisible();
  await expect(page.locator(`#${port}-one`)).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator(`#${port}-disabled`)).toHaveAttribute('aria-disabled', 'true');
  await expect(page.getByRole('listbox', { name: 'Choose several' })).toHaveAttribute('aria-multiselectable', 'true');
  const include = [`#${port}-list`, `#${port}-multi`];
  if (port !== 'web') include.push('#empty', '#empty-status');
  await expectNoAxeViolations(page, { include });
}

test('Web listbox exposes authored naming and selection semantics', async ({ page }) => {
  test.skip(port !== 'web', 'Runtime semantics are checked before keyboard interaction.');
  await load(page);
  await assertListboxSemantics(page);
});

test.describe('enhanced listbox interaction', () => {
  test.skip(
    port === 'web',
    'Native Web owns semantic/style baseline; framework ports own enhanced composite focus and selection behavior.',
  );

  test('single and multi-select listboxes preserve focus and selection independently', async ({ page }) => {
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await load(page);
    await assertListboxSemantics(page);

    const before = page.locator('#before');
    const listbox = page.getByRole('listbox', { name: 'Choose an item' });
    const one = page.locator(`#${port}-one`);
    const disabled = page.locator(`#${port}-disabled`);
    const three = page.locator(`#${port}-three`);
    const banana = page.locator(`#${port}-banana`);
    const multiOne = page.locator(`#${port}-multi-one`);

    await expect(listbox).not.toHaveAttribute('tabindex', '0');
    await expect(one).toHaveAttribute('tabindex', '0');
    await expect(disabled).toHaveAttribute('tabindex', '-1');
    await expect(three).toHaveAttribute('tabindex', '-1');
    await expect(banana).toHaveAttribute('tabindex', '-1');

    await before.focus();
    await page.keyboard.press('Tab');
    await expect(one).toBeFocused();
    for (const key of ['ArrowDown', 'End', 'b']) {
      const notCanceled = await one.evaluate((node, key) => {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, isComposing: true });
        return node.dispatchEvent(event);
      }, key);
      expect(notCanceled).toBe(true);
      await expect(one).toBeFocused();
    }
    await page.keyboard.press('ArrowDown');
    await expect(three).toBeFocused();
    await expect(one).toHaveAttribute('aria-selected', 'true');
    await expect(three).toHaveAttribute('aria-selected', 'false');
    for (const key of ['Enter', ' ']) {
      const notCanceled = await three.evaluate((node, key) => {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, isComposing: true });
        return node.dispatchEvent(event);
      }, key);
      expect(notCanceled).toBe(true);
      await expect(three).toBeFocused();
      await expect(one).toHaveAttribute('aria-selected', 'true');
      await expect(three).toHaveAttribute('aria-selected', 'false');
    }

    await page.keyboard.press('Space');
    await expect(one).toHaveAttribute('aria-selected', 'false');
    await expect(three).toHaveAttribute('aria-selected', 'true');

    await page.keyboard.press('End');
    await expect(banana).toBeFocused();
    await expect(three).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Home');
    await expect(one).toBeFocused();
    await page.keyboard.press('b');
    await expect(banana).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(multiOne).toBeFocused();
    const multiThree = page.locator(`#${port}-multi-three`);
    await expect(multiOne).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowDown');
    await expect(multiThree).toBeFocused();
    await expect(multiOne).toHaveAttribute('aria-selected', 'true');
    await expect(multiThree).toHaveAttribute('aria-selected', 'false');
    await page.keyboard.press('Space');
    await expect(multiOne).toHaveAttribute('aria-selected', 'true');
    await expect(multiThree).toHaveAttribute('aria-selected', 'true');
    expect(errors.filter((error) => /hydration|mismatch|uncaught|error/i.test(error))).toEqual([]);
  });
});

test('runtime root remains an entry fallback when all options are unavailable', async ({ page }) => {
  test.skip(port === 'web', 'Runtime focus contract.');
  await load(page);
  const empty = page.locator('#empty');
  await expect(empty).toHaveAttribute('tabindex', '0');
  await empty.focus();
  await expect(empty).toBeFocused();
  await expect(empty).toHaveAttribute('aria-busy', 'true');
  const root = page.locator(`#${port}-list`);
  const one = page.locator(`#${port}-one`);
  const three = page.locator(`#${port}-three`);
  await one.focus();
  await one.evaluate((node) => node.setAttribute('aria-disabled', 'true'));
  await expect(three).toBeFocused();
  await root
    .locator('[data-vf-listbox-option]')
    .evaluateAll((nodes) => nodes.forEach((node) => node.setAttribute('aria-disabled', 'true')));
  await expect(root).toBeFocused();
  await expect(root).toHaveAttribute('tabindex', '0');
  await expect(root.locator('[data-vf-listbox-option][tabindex="0"]')).toHaveCount(0);
  await expect(one).toHaveAttribute('aria-selected', 'true');
  await three.evaluate((node) => node.removeAttribute('aria-disabled'));
  await expect(three).toHaveAttribute('tabindex', '0');
  await expect(root).toHaveAttribute('tabindex', '-1');
  await expect(three).toBeFocused();
  await expect(one).toHaveAttribute('aria-selected', 'true');

  // A later availability change must not steal focus from another control.
  await page.locator('#after').focus();
  await one.evaluate((node) => node.removeAttribute('aria-disabled'));
  await expect(one).toHaveAttribute('tabindex', '0');
  await expect(page.locator('#after')).toBeFocused();
});

test('controlled selection rejection emits one request and preserves committed selection', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Framework controlled contract.');
  await load(page);
  await page.locator('#controlled-one').focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#controlled-three')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.locator('body')).toHaveAttribute('data-listbox-request', 'three');
  await expect(page.locator('body')).toHaveAttribute('data-listbox-count', '1');
  await expect(page.locator('#controlled-one')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#controlled-three')).toHaveAttribute('aria-selected', 'false');
  await expect(page.locator('#controlled-three')).toBeFocused();
});

test('listbox surface establishes semantic typography for authored content', async ({ page }, testInfo) => {
  test.skip(port !== 'web', 'Shared Web CSS presentation contract.');
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/components/listbox/web.html');
  const surface = page.locator('#web-list');
  const option = surface.locator('[data-vf-listbox-option]').first();
  await page.locator('html').evaluate((node) => {
    node.dataset.vfTheme = 'dark';
    node.style.fontFamily = 'serif';
    node.style.fontSize = '16px';
  });
  await expect(surface).toHaveCSS('color', 'rgb(237, 243, 252)');
  await expect(surface).toHaveCSS('font-size', '15px');
  await expect(surface).toHaveCSS('line-height', '22.5px');
  await surface.evaluate((node) => {
    node.style.setProperty('--vf-editor-value-font', '400 18px/1.5 monospace');
    node.style.setProperty('--vf-color-text', 'rgb(235 230 225)');
    const content = document.createElement('span');
    content.dataset.typographyWitness = '';
    content.textContent = ' / Authored label';
    node.querySelector('[data-vf-listbox-option]').append(content);
  });
  await expect(surface).toHaveCSS('font-family', 'monospace');
  await expect(surface).toHaveCSS('font-size', '18px');
  await expect(surface).toHaveCSS('line-height', '27px');
  await expect(surface).toHaveCSS('color', 'rgb(235, 230, 225)');
  await expect(option).toHaveCSS('font-family', 'monospace');
  await expect(option).toHaveCSS('color', 'rgb(235, 230, 225)');
  await expect(surface).toBeVisible();
  await expect(surface.locator('[data-typography-witness]')).toHaveCSS('font-size', '18px');
  await surface.screenshot({ path: testInfo.outputPath('listbox-semantic-type-dark.png') });
});

for (const [theme, selectedPaint, pressedSelection, hoverPaint, pressedPaint] of [
  ['light', 'rgb(237, 246, 255)', 'rgb(214, 233, 249)', 'rgb(237, 242, 248)', 'rgb(225, 232, 241)'],
  ['dark', 'rgb(16, 43, 66)', 'rgb(24, 62, 94)', 'rgb(32, 44, 60)', 'rgb(52, 69, 91)'],
]) {
  test(`Listbox preserves committed selection throughout pointer press in ${theme}`, async ({ page }, testInfo) => {
    test.skip(port !== 'web', 'Shared authored Web presentation contract.');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await load(page);
    await page.locator('html').evaluate((node, value) => node.setAttribute('data-vf-theme', value), theme);
    const selected = page.locator('#web-one');
    const unselected = page.locator('#web-three');
    const disabled = page.locator('#web-disabled');
    await selected.hover();
    await expect(selected).toHaveCSS('background-color', selectedPaint);
    await page.mouse.down();
    await expect.poll(() => selected.evaluate((node) => node.matches(':active'))).toBe(true);
    await expect(selected).toHaveCSS('background-color', pressedSelection);
    await expect(selected).toHaveAttribute('aria-selected', 'true');
    await page.locator('#web-list').screenshot({
      path: testInfo.outputPath(`listbox-selected-pressed-${theme}.png`),
    });
    await page.mouse.up();
    await expect(selected).toHaveCSS('background-color', selectedPaint);
    await unselected.hover();
    await expect(unselected).toHaveCSS('background-color', hoverPaint);
    await page.mouse.down();
    await expect(unselected).toHaveCSS('background-color', pressedPaint);
    await expect(unselected).toHaveAttribute('aria-selected', 'false');
    await page.mouse.up();
    await disabled.hover();
    await page.mouse.down();
    await expect(disabled).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(disabled).toHaveCSS('cursor', 'not-allowed');
    await page.mouse.up();
  });
}

test('Listbox selected press retains the forced-colors system selection pair', async ({ page }, testInfo) => {
  test.skip(port !== 'web', 'Shared authored Web presentation contract.');
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await load(page);
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  const selected = page.locator('#web-one');
  const pair = await selected.evaluate((node) => {
    const probe = document.createElement('span');
    probe.style.cssText = 'forced-color-adjust:none;background:Highlight;color:HighlightText';
    node.append(probe);
    const style = getComputedStyle(probe);
    const pair = { background: style.backgroundColor, foreground: style.color };
    probe.remove();
    return pair;
  });
  await selected.hover();
  await expect(selected).toHaveCSS('background-color', pair.background);
  await expect(selected).toHaveCSS('color', pair.foreground);
  await page.mouse.down();
  await expect.poll(() => selected.evaluate((node) => node.matches(':active'))).toBe(true);
  await expect(selected).toHaveCSS('background-color', pair.background);
  await expect(selected).toHaveCSS('color', pair.foreground);
  await expect(selected).toHaveAttribute('aria-selected', 'true');
  await page.locator('#web-list').screenshot({ path: testInfo.outputPath('listbox-selected-pressed-forced.png') });
  await page.mouse.up();
});

// Core owns the locale algorithm, including Azerbaijani and dotless-I cases.
// Browser integration retains inherited/explicit language and invalid/empty fallback.
test.describe('Listbox typeahead honors native language', () => {
  test.skip(port === 'web', 'Runtime typeahead is owned by the enhanced ports.');

  for (const [language, inherited, query, expected] of [
    ['tr', true, 'i', 'three'],
    ['en', false, 'i', 'one'],
    ['invalid_locale', false, 'i', 'one'],
    ['', false, 'i', 'one'],
  ]) {
    test(`typeahead language ${language || 'empty'} inherited=${inherited} query=${query}`, async ({ page }) => {
      await load(page);
      const root = page.locator(`#${port}-list`);
      const one = page.locator(`#${port}-one`);
      const three = page.locator(`#${port}-three`);
      const banana = page.locator(`#${port}-banana`);
      await root.evaluate(
        (node, { language, inherited }) => {
          node.ownerDocument.documentElement.lang = inherited ? language : 'tr';
          if (inherited) node.removeAttribute('lang');
          else node.setAttribute('lang', language);
          const options = node.querySelectorAll('[data-vf-listbox-option]');
          options[0].setAttribute('data-vf-text-value', 'Isparta');
          options[2].setAttribute('data-vf-text-value', 'İzmir');
        },
        { language, inherited },
      );
      await banana.focus();
      // Playwright's physical-key map cannot express every Unicode key.
      if (query === 'ı') {
        await banana.dispatchEvent('keydown', { key: query, bubbles: true, cancelable: true });
      } else {
        await page.keyboard.press(query);
      }
      await expect(expected === 'one' ? one : three).toBeFocused();
      await expect(one).toHaveAttribute('aria-selected', 'true');
      await expect(three).toHaveAttribute('aria-selected', 'false');
    });
  }
});

test('Angular Listbox snapshots default selection before user interaction', async ({ page }) => {
  test.skip(port !== 'angular', 'Angular default-input ownership regression.');
  await load(page);
  await page.locator('#mount-default-probe').evaluate((node) => node.click());
  const change = page.locator('#change-default-probe');
  const one = page.locator('#probe-one');
  const three = page.locator('#probe-three');
  await expect(one).toHaveAttribute('aria-selected', 'true');
  await expect(three).toHaveAttribute('aria-selected', 'false');
  await expect(change).toHaveAttribute('data-requests', '0');
  await change.evaluate((node) => node.click());
  await expect(change).toHaveAttribute('data-default', 'three');
  await expect(one).toHaveAttribute('aria-selected', 'true');
  await expect(three).toHaveAttribute('aria-selected', 'false');
  await expect(change).toHaveAttribute('data-requests', '0');
  await three.press('Space');
  await expect(three).toHaveAttribute('aria-selected', 'true');
  await expect(one).toHaveAttribute('aria-selected', 'false');
  await expect(change).toHaveAttribute('data-requests', '1');
});

test('Listbox normalizes membership and owns snapshots of defaults and emitted arrays', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Framework uncontrolled value ownership contract.');
  await load(page);
  const body = page.locator('body');
  const one = page.locator('#mutable-one');
  const three = page.locator('#mutable-three');
  const mutate = page.locator('#mutate-listbox-default');
  await expect(one).toHaveAttribute('aria-selected', 'true');
  await expect(three).toHaveAttribute('aria-selected', 'false');
  await mutate.evaluate((node) => node.click());
  await expect(mutate).toHaveAttribute('data-revision', '1');
  await expect(one).toHaveAttribute('aria-selected', 'true');
  await expect(three).toHaveAttribute('aria-selected', 'false');
  await expect(body).not.toHaveAttribute('data-mutable-listbox-count', /.+/);
  // The consumer deliberately mutates each emitted array after recording it.
  await three.press('Space');
  await expect(body).toHaveAttribute('data-mutable-listbox-request', '["one","not-loaded","three"]');
  await expect(body).toHaveAttribute('data-mutable-listbox-count', '1');
  await expect(one).toHaveAttribute('aria-selected', 'true');
  await expect(three).toHaveAttribute('aria-selected', 'true');
  await one.press('Space');
  await expect(body).toHaveAttribute('data-mutable-listbox-request', '["not-loaded","three"]');
  await expect(body).toHaveAttribute('data-mutable-listbox-count', '2');
  await expect(one).toHaveAttribute('aria-selected', 'false');
  await expect(three).toHaveAttribute('aria-selected', 'true');
});

test('single Listbox activation of the committed option does not emit a value-change request', async ({ page }) => {
  test.skip(port === 'web', 'Enhanced selection intent contract.');
  await load(page);
  const root = page.locator(port === 'elements' ? '#elements-list' : '#controlled');
  const one = root.locator('[data-vf-listbox-option]').first();
  const three = root.locator(port === 'elements' ? '#elements-three' : '#controlled-three');
  const body = page.locator('body');
  if (port === 'elements') {
    await root.evaluate((node) => {
      node.addEventListener('vf-value-change', (event) => {
        document.body.dataset.listboxRequest = event.detail.value;
        document.body.dataset.listboxCount = String(Number(document.body.dataset.listboxCount ?? 0) + 1);
      });
    });
  }
  await one.press('Space');
  await one.click();
  await expect(one).toBeFocused();
  await expect(one).toHaveAttribute('aria-selected', 'true');
  await expect(body).not.toHaveAttribute('data-listbox-count', /.+/);

  await three.press('Enter');
  await expect(body).toHaveAttribute('data-listbox-request', 'three');
  await expect(body).toHaveAttribute('data-listbox-count', '1');
  if (port === 'elements') {
    await expect(three).toHaveAttribute('aria-selected', 'true');
    await three.press('Space');
    await expect(body).toHaveAttribute('data-listbox-count', '1');
  } else {
    // A rejected request is still a change relative to the committed owner value.
    await expect(one).toHaveAttribute('aria-selected', 'true');
    await expect(three).toHaveAttribute('aria-selected', 'false');
    await three.press('Space');
    await expect(body).toHaveAttribute('data-listbox-count', '2');
    await one.press('Enter');
    await expect(body).toHaveAttribute('data-listbox-count', '2');
  }
});

test('loading Listbox recovers focus and persistent empty state uses status content', async ({ page }) => {
  test.skip(port === 'web', 'Enhanced focus recovery contract.');
  await load(page);
  const root = page.locator('#empty');
  await expect(root).toHaveAttribute('aria-busy', 'true');
  await expect(root.locator('[data-vf-listbox-option]')).toHaveCount(0);
  await expect(page.locator('#empty-status')).toHaveText('No archived items');
  await expect(page.locator('#empty-status')).toHaveAttribute('role', 'status');
  await expectNoAxeViolations(page, { include: ['#empty', '#empty-status'] });
  await root.focus();
  await expect(root).toBeFocused();
  await page.locator('#finish-listbox-loading').evaluate((node) => node.click());
  await expect(root).not.toHaveAttribute('aria-busy', 'true');
  await expect(root.locator('[data-vf-listbox-option]')).toHaveCount(2);
  await expect(page.locator('#loaded-one')).toBeFocused();
  await expect(root).toHaveAttribute('tabindex', '-1');
  await expectNoAxeViolations(page, { include: ['#empty', '#empty-status'] });
});
