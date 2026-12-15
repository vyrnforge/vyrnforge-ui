import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';

test.describe('MultiSelect enhanced port behavior', () => {
  for (const framework of ['react', 'angular', 'vue', 'elements'].filter((candidate) => candidate === port)) {
    test(`${framework} navigates, commits and reopens without collapsing multi-selection`, async ({ page }) => {
      const errors = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(`/components/multi-select/${framework}.html`);
      await page.waitForFunction(() => document.body.dataset.multiReady === 'true');

      const trigger = page.locator('[data-vf-multi-select-trigger]').first();
      const listbox = page.getByRole('listbox', { name: 'Choose items' });
      const one = page.locator(`#${framework}-one`);
      const disabled = page.locator(`#${framework}-disabled`);
      const three = page.locator(`#${framework}-three`);
      const banana = page.locator(`#${framework}-banana`);

      await expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await trigger.focus();
      for (const key of ['ArrowDown', 'Enter', ' ']) {
        const notCanceled = await trigger.evaluate((node, key) => {
          const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, isComposing: true });
          return node.dispatchEvent(event);
        }, key);
        expect(notCanceled).toBe(true);
        await expect(trigger).toBeFocused();
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      }
      await page.keyboard.press('ArrowDown');
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect(listbox).toBeVisible();
      if (framework === 'react') await expect(listbox).not.toHaveCSS('animation-name', 'none');
      await expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
      await expect(one).toBeFocused();
      await expect(one).toHaveAttribute('aria-selected', 'true');
      await expect(disabled).toBeDisabled();
      await expect(disabled).toHaveAttribute('aria-disabled', 'true');
      for (const key of ['ArrowDown', 'End', 'Escape', 'b']) {
        const notCanceled = await one.evaluate((node, key) => {
          const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, isComposing: true });
          return node.dispatchEvent(event);
        }, key);
        expect(notCanceled).toBe(true);
        await expect(one).toBeFocused();
        await expect(listbox).toBeVisible();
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
        await expect(listbox).toBeVisible();
        await expect(one).toHaveAttribute('aria-selected', 'true');
        await expect(three).toHaveAttribute('aria-selected', 'false');
      }

      await page.keyboard.press('Space');
      await expect(three).toBeFocused();
      await expect(listbox).toBeVisible();
      await expect(one).toHaveAttribute('aria-selected', 'true');
      await expect(three).toHaveAttribute('aria-selected', 'true');

      if (framework !== 'elements') {
        await expect(page.locator('body')).toHaveAttribute('data-values', 'one,three');
      }

      await page.keyboard.press('End');
      await expect(banana).toBeFocused();
      await page.keyboard.press('Home');
      await expect(one).toBeFocused();
      await page.keyboard.press('b');
      await expect(banana).toBeFocused();
      await expect(one).toHaveAttribute('aria-selected', 'true');
      await expect(three).toHaveAttribute('aria-selected', 'true');

      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect(listbox).toBeHidden();
      // Reopen the committed collection in the same lifecycle rather than
      // creating a second fixture and repeating the selection sequence.
      await page.keyboard.press('ArrowDown');
      await expect(listbox).toBeVisible();
      await expect(one).toBeFocused();
      await expect(one).toHaveAttribute('aria-selected', 'true');
      await expect(three).toHaveAttribute('aria-selected', 'true');
      await expectNoAxeViolations(page);
      expect(errors.filter((error) => /hydration|mismatch|uncaught|error/i.test(error))).toEqual([]);
    });
  }
});

test('native popup light dismissal preserves committed multiple values and outside focus', async ({ page }) => {
  await page.goto(`/components/multi-select/${port}.html`);
  if (port !== 'web') await page.waitForFunction(() => document.body.dataset.multiReady === 'true');
  const trigger = page.locator('[data-vf-multi-select-trigger]').first();
  const list = page.locator('[data-vf-multi-select-content]').first();
  await expect(list).toBeHidden();
  await trigger.press('Enter');
  await expect(list).toBeVisible();
  expect(await list.evaluate((node) => node.matches(':popover-open') && !!node.closest('main'))).toBe(true);
  if (port !== 'web') {
    await expect(page.locator(`#${port}-one`)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.locator(`#${port}-three`)).toHaveAttribute('aria-selected', 'true');
    await expect(list).toBeVisible();
  }
  // Runtime open/committed accessibility is covered by the reopen scenario.
  if (port === 'web') await expectNoAxeViolations(page);
  await page.locator('#after').click();
  await expect(list).toBeHidden();
  await expect(page.locator('#after')).toBeFocused();
  await expect(page.locator(`#${port}-one`)).toHaveAttribute('aria-selected', 'true');
  if (port !== 'web') await expect(page.locator(`#${port}-three`)).toHaveAttribute('aria-selected', 'true');
});

test('controlled value rejection retains committed collection and popup focus', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Controlled framework contract.');
  await page.goto(`/components/multi-select/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.multiReady === 'true');
  await page.locator('#controlled-trigger').press('Enter');
  await expect(page.locator('#controlled-one')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#controlled-three')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.locator('body')).toHaveAttribute('data-multi-request', 'one,three');
  await expect(page.locator('#controlled-listbox')).toBeVisible();
  await expect(page.locator('#controlled-one')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#controlled-three')).toHaveAttribute('aria-selected', 'false');
  await expect(page.locator('#controlled-three')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#controlled-listbox')).toBeHidden();
  await expect(page.locator('#after')).toBeFocused();
});

test('MultiSelect owns coherent popup relationships across explicit and generated identities', async ({ page }) => {
  test.skip(port === 'web', 'Native Web authors relationships directly.');
  await page.goto(`/components/multi-select/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.multiReady === 'true');
  const trigger = page.locator('[data-vf-multi-select-trigger]').first();
  const list = page.locator('[data-vf-multi-select-content]').first();
  const listId = await list.getAttribute('id');
  expect(listId).toBeTruthy();
  await expect(trigger).toHaveAttribute('aria-controls', listId);
  await expect(page.locator('#obsolete-trigger, #obsolete-list')).toHaveCount(0);
  if (port === 'elements') {
    await list.evaluate((node) => (node.id = 'updated-list'));
    await expect(trigger).toHaveAttribute('aria-controls', 'updated-list');
  } else {
    expect(listId).toMatch(/^vf-multi-select-/);
    await expect(page.locator('#controlled-trigger')).toHaveAttribute('aria-controls', 'controlled-listbox');
    await expect(page.locator('#controlled-listbox')).toHaveCount(1);
  }
  await trigger.press('Enter');
  await expect(list).toBeVisible();
  await expect(page.locator(`#${port}-one`)).toBeFocused();
});

test('MultiSelect preserves native disabled fieldset behavior for trigger and option events', async ({ page }) => {
  test.skip(port === 'web', 'Managed runtime evidence.');
  await page.goto(`/components/multi-select/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.multiReady === 'true');
  const trigger = page.locator('[data-vf-multi-select-trigger]').first();
  const list = page.locator('[data-vf-multi-select-content]').first();
  await trigger.evaluate((node) => {
    const fieldset = document.createElement('fieldset');
    fieldset.id = 'selection-fieldset';
    node.before(fieldset);
    fieldset.append(node);
    fieldset.disabled = true;
  });
  const fieldset = page.locator('#selection-fieldset');
  await expect(trigger).toBeDisabled();
  const prevented = await trigger.evaluate((node) => {
    const key = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
    node.dispatchEvent(key);
    node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    return key.defaultPrevented;
  });
  expect(prevented).toBe(false);
  await expect(list).toBeHidden();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await fieldset.evaluate((node) => (node.disabled = false));
  await trigger.press('Enter');
  await expect(list).toBeVisible();
  const option = page.locator(`#${port}-three`);
  await option.evaluate((node) => {
    const fieldset = document.createElement('fieldset');
    node.before(fieldset);
    fieldset.append(node);
    fieldset.disabled = true;
  });
  await expect(option).toBeDisabled();
  await option.evaluate((node) => node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })));
  await expect(option).toHaveAttribute('aria-selected', 'false');
  await expect(page.locator(`#${port}-one`)).toHaveAttribute('aria-selected', 'true');
});

test('MultiSelect native form control validates, submits committed values and resets with its associated form', async ({
  page,
}) => {
  test.skip(port === 'web', 'Managed custom selection form evidence.');
  await page.goto(`/components/multi-select/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.multiReady === 'true');
  const form = page.locator('#selection-form');
  const trigger = page.locator('#form-choice-trigger');
  const one = page.locator('#form-one');
  const three = page.locator('#form-three');
  const native = page.locator('#form-example select');
  const error = page.locator('#form-example [role="status"]');
  const data = () => form.evaluate((node) => new FormData(node).getAll('choice'));
  for (const button of [trigger, one, three]) {
    await expect(button).toHaveAttribute('type', 'button');
    expect(await button.evaluate((node) => node.form?.id)).toBe('selection-form');
  }
  await expect(native).toBeHidden();
  expect(await native.evaluate((node) => node.form?.id)).toBe('selection-form');
  await form.evaluate((node) => {
    node.addEventListener('submit', (event) => {
      event.preventDefault();
      document.body.dataset.formSubmitted = 'true';
    });
    node.requestSubmit();
  });
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-invalid', 'true');
  await expect(error).not.toBeEmpty();
  await expect(trigger).toHaveAttribute('aria-describedby', /form-hint.*error/);
  await expect(page.locator('body')).not.toHaveAttribute('data-form-submitted', 'true');
  await trigger.press('Enter');
  await expect(one).toBeFocused();
  await one.press('Enter');
  await expect(one).toHaveAttribute('aria-selected', 'true');
  await expect.poll(data).toEqual(['one']);
  await expect(error).toBeEmpty();
  await expect(trigger).not.toHaveAttribute('aria-invalid', 'true');
  await expect(trigger).toHaveAttribute('aria-describedby', 'form-hint');
  await three.press('Enter');
  await expect(three).toHaveAttribute('aria-selected', 'true');
  await expect.poll(data).toEqual(['one', 'three']);
  await expect(page.locator('body')).not.toHaveAttribute('data-form-submitted', 'true');
  await form.evaluate((node) => node.requestSubmit());
  await expect(page.locator('body')).toHaveAttribute('data-form-submitted', 'true');
  await form.evaluate((node) => {
    node.addEventListener('reset', (event) => event.preventDefault(), { once: true });
    node.reset();
  });
  await expect.poll(data).toEqual(['one', 'three']);
  await form.evaluate((node) => node.reset());
  await expect(one).toHaveAttribute('aria-selected', 'false');
  await expect(three).toHaveAttribute('aria-selected', 'false');
  await expect.poll(data).toEqual([]);
  await trigger.press('Enter');
  await expect(page.locator('#form-choice-listbox')).toBeVisible();
  await page.locator('#form-disable').evaluate((node) => node.click());
  await expect(trigger).toBeDisabled();
  await expect(native).toBeDisabled();
  await expect(page.locator('#form-choice-listbox')).toBeHidden();
  await expect.poll(data).toEqual([]);
  await page.locator('#form-disable').evaluate((node) => node.click());
  await expect(trigger).toBeEnabled();
  await expect(native).toBeEnabled();
  await expect(page.locator('#form-choice-listbox')).toBeHidden();
  await form.evaluate((node) => {
    const input = document.createElement('input');
    input.required = true;
    input.id = 'first-invalid';
    input.setAttribute('aria-label', 'First invalid native field');
    node.prepend(input);
    node.requestSubmit();
  });
  await expect(page.locator('#first-invalid')).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#first-invalid').evaluate((node) => node.remove());
  await native.evaluate((node) => {
    const fieldset = document.createElement('fieldset');
    node.before(fieldset);
    fieldset.append(node);
    fieldset.disabled = true;
  });
  expect(await native.evaluate((node) => node.willValidate)).toBe(false);
  expect(await data()).toEqual([]);
});

test('MultiSelect controlled rejection and reset preserve submitted owner values', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Framework controlled contract.');
  await page.goto(`/components/multi-select/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.multiReady === 'true');
  const form = page.locator('#controlled-form');
  const data = () => form.evaluate((node) => new FormData(node).getAll('choice'));
  await expect.poll(data).toEqual(['one']);
  await page.locator('#controlled-trigger').press('Enter');
  await expect(page.locator('#controlled-one')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#controlled-three')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#controlled-three')).toHaveAttribute('aria-selected', 'false');
  await expect.poll(data).toEqual(['one']);
  await form.evaluate((node) => node.reset());
  await expect(page.locator('#controlled-one')).toHaveAttribute('aria-selected', 'true');
  await expect.poll(data).toEqual(['one']);
});

test('MultiSelect summary and TagGroup removal follow committed selection and focus', async ({ page }) => {
  test.skip(port === 'web', 'Managed selection summary evidence.');
  await page.goto(`/components/multi-select/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.multiReady === 'true');
  const example = page.locator('#summary-example');
  const trigger = example.locator('#summary-choice-trigger');
  const summary = example.locator('[data-vf-multi-select-summary]');
  const group = example.getByRole('list', { name: 'Selected frameworks' });
  const one = group.getByRole('button', { name: 'Remove One' });
  const three = group.getByRole('button', { name: 'Remove Three' });
  await expect(summary).toHaveText('One and Three');
  const id = await summary.getAttribute('id');
  expect(id).toBeTruthy();
  await expect(trigger).toHaveAttribute('aria-describedby', `summary-hint ${id}`);
  await expect(one).toBeVisible();
  await one.evaluate((node) =>
    node.addEventListener('click', (event) => event.preventDefault(), { once: true, capture: true }),
  );
  await one.press('Enter');
  await expect(summary).toHaveText('One and Three');
  await expect(one).toBeFocused();
  await one.press('Enter');
  await expect(one).toHaveCount(0);
  await expect(three).toBeFocused();
  await expect(summary).toHaveText('Three');
  await expect(page.locator('#summary-one')).toHaveAttribute('aria-selected', 'false');
  await three.press('Space');
  await expect(three).toHaveCount(0);
  await expect(group).toBeFocused();
  await expect(summary).toHaveText('None selected');
  await trigger.press('Enter');
  await expect(page.locator('#summary-one')).toBeFocused();
  await page.locator('#summary-three').press('Enter');
  await expect(summary).toHaveText('Three');
  await page.locator('#summary-one').press('Enter');
  await expect(summary).toHaveText('One and Three');
  await page.keyboard.press('Escape');
  await expect(group.getByRole('button')).toHaveCount(2);
  await expect(group.getByRole('button').first()).toHaveAccessibleName('Remove One');
  await expectNoAxeViolations(page, { include: '#summary-example' });
});

test('MultiSelect rejected controlled removal preserves summary and focus', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Framework-controlled selection evidence.');
  await page.goto(`/components/multi-select/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.multiReady === 'true');
  const example = page.locator('#summary-controlled-example');
  const summary = example.locator('[data-vf-multi-select-summary]');
  const one = example.getByRole('button', { name: 'Remove One' });
  await expect(summary).toHaveText('One and Three');
  await one.press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-summary-request', 'three');
  await expect(one).toBeFocused();
  await expect(summary).toHaveText('One and Three');
  await expect(example.getByRole('listitem')).toHaveCount(2);
});

test('multi-select surface establishes semantic typography for authored content', async ({ page }, testInfo) => {
  test.skip(port !== 'web', 'Shared Web CSS presentation contract.');
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/components/multi-select/web.html');
  const surface = page.locator('#list');
  const option = surface.locator('[data-vf-multi-select-option]').first();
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
    node.querySelector('[data-vf-multi-select-option]').append(content);
  });
  await expect(surface).toHaveCSS('font-family', 'monospace');
  await expect(surface).toHaveCSS('font-size', '18px');
  await expect(surface).toHaveCSS('line-height', '27px');
  await expect(surface).toHaveCSS('color', 'rgb(235, 230, 225)');
  await expect(option).toHaveCSS('font-family', 'monospace');
  await expect(option).toHaveCSS('color', 'rgb(235, 230, 225)');
  await page.locator('#trigger').click();
  await expect(surface).toBeVisible();
  await expect(surface.locator('[data-typography-witness]')).toHaveCSS('font-size', '18px');
  await surface.screenshot({ path: testInfo.outputPath('multi-select-semantic-type-dark.png') });
});

test('MultiSelect native popup fits enlarged RTL viewport without clipping options', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/components/multi-select/${port}.html`);
  if (port !== 'web') await page.waitForFunction(() => document.body.dataset.multiReady === 'true');
  await page.locator('html').evaluate((node) => {
    node.dir = 'rtl';
    node.style.fontSize = '32px';
  });
  const trigger = page.locator('[data-vf-multi-select-trigger]').first();
  const list = page.locator('[data-vf-multi-select-content]').first();
  await expect(list).toBeHidden();
  await trigger.press('Enter');
  await expect(list).toBeVisible();
  await expect(list).toHaveCSS('position', 'fixed');
  await expect(list).toHaveCSS('min-inline-size', '288px');
  const bounds = await list.evaluate((node) => {
    const { left, right, width } = node.getBoundingClientRect();
    return { left, right, width };
  });
  expect(bounds.left).toBeGreaterThanOrEqual(-1);
  expect(bounds.right).toBeLessThanOrEqual(321);
  expect(bounds.width).toBeLessThanOrEqual(320);
  await expect(page.locator(`#${port}-one`)).toBeVisible();
  await expect(page.locator(`#${port}-one`)).toHaveAttribute('aria-selected', 'true');
  await list.screenshot({ path: testInfo.outputPath('multi-select-narrow-rtl.png') });
});

// Core covers the locale algorithm. Keep inherited Turkish and explicit
// English overriding Turkish, plus this owner's focus/selection policy.
for (const [language, inherited] of [
  ['tr', true],
  ['en', false],
]) {
  test(`typeahead language ${language} inherited=${inherited} preserves committed state`, async ({ page }) => {
    test.skip(port === 'web', 'Runtime typeahead is owned by the enhanced ports.');
    await page.goto(`/components/multi-select/${port}.html`);
    await page.waitForFunction(() => document.body.dataset.multiReady === 'true');
    const trigger = page.locator('[data-vf-multi-select-trigger]').first();
    const surface = page.locator('[data-vf-multi-select-content]').first();
    await trigger.press('ArrowDown');
    await expect(surface).toBeVisible();
    const first = page.locator(`#${port}-one`);
    const second = page.locator(`#${port}-three`);
    const disabled = page.locator(`#${port}-disabled`);
    const last = page.locator(`#${port}-banana`);
    await surface.evaluate(
      (node, { language, inherited }) => {
        node.ownerDocument.documentElement.lang = inherited ? language : 'tr';
        if (inherited) node.removeAttribute('lang');
        else node.setAttribute('lang', language);
      },
      { language, inherited },
    );
    await first.evaluate((node) => node.setAttribute('data-vf-text-value', 'Isparta'));
    await second.evaluate((node) => node.setAttribute('data-vf-text-value', 'İzmir'));
    await disabled.evaluate((node) => node.setAttribute('data-vf-text-value', 'İzmir disabled'));
    await last.focus();
    await page.keyboard.press('i');
    await expect(language === 'en' ? first : second).toBeFocused();
    await expect(surface).toBeVisible();
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await expect(second).toHaveAttribute('aria-selected', 'false');
  });
}

test('MultiSelect normalizes membership and isolates emitted values from uncontrolled state', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Managed framework value ownership contract.');
  await page.goto(`/components/multi-select/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.multiReady === 'true');
  const body = page.locator('body');
  await body.evaluate((node) => {
    node.dataset.mutateSelectionRequests = 'true';
  });
  const trigger = page.locator('[data-vf-multi-select-trigger]').first();
  const one = page.locator(`#${port}-one`);
  const three = page.locator(`#${port}-three`);
  await trigger.press('ArrowDown');
  await expect(one).toBeFocused();
  await one.press('ArrowDown');
  await expect(three).toBeFocused();
  await three.press('Space');
  await expect(body).toHaveAttribute('data-values', 'one,three');
  await expect(one).toHaveAttribute('aria-selected', 'true');
  await expect(three).toHaveAttribute('aria-selected', 'true');
  await one.press('Space');
  await expect(body).toHaveAttribute('data-values', 'three');
  await expect(one).toHaveAttribute('aria-selected', 'false');
  await expect(three).toHaveAttribute('aria-selected', 'true');
});
