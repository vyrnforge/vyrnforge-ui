import { test, expect } from '@playwright/test';
import { build } from 'esbuild';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';

test('Select Web baseline exposes authored listbox semantics and canonical styling', async ({ page }) => {
  test.skip(port !== 'web', 'Web owns the static semantic and canonical styling baseline.');
  await page.goto('/components/select/web.html');
  const trigger = page.locator('[data-vf-select-trigger]').first();
  await expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
  await expect(trigger).toHaveAttribute(
    'aria-controls',
    await page.locator('[data-vf-select-content]').first().getAttribute('id'),
  );
  await trigger.click();
  await expect(page.getByRole('listbox', { name: 'Choose an option' })).toBeVisible();
  await expect(page.locator('#web-disabled')).toBeDisabled();
  await expectNoAxeViolations(page);

  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((element, value) => element.setAttribute('data-vf-theme', value), theme);
    await expect(trigger).toHaveCSS('border-radius', '8px');
  }
});

test.describe('Select enhanced port behavior', () => {
  for (const framework of ['react', 'angular', 'vue', 'elements'].filter((candidate) => candidate === port)) {
    test(`${framework} navigates without commitment, then commits and restores focus`, async ({ page }) => {
      const errors = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(`/components/select/${framework}.html`);
      await page.waitForFunction(() => document.body.dataset.selectReady === 'true');

      const trigger = page.locator('[data-vf-select-trigger]').first();
      const listbox = page.getByRole('listbox', { name: 'Choose an option' });
      const one = page.locator(`#${framework}-one`);
      const disabled = page.locator(`#${framework}-disabled`);
      const three = page.locator(`#${framework}-three`);
      const banana = page.locator(`#${framework}-banana`);

      await expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect(trigger).toHaveAttribute(
        'aria-controls',
        await page.locator('[data-vf-select-content]').first().getAttribute('id'),
      );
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

      await page.keyboard.press('End');
      await expect(banana).toBeFocused();
      await page.keyboard.press('Home');
      await expect(one).toBeFocused();
      await page.keyboard.press('b');
      await expect(banana).toBeFocused();
      await expect(one).toHaveAttribute('aria-selected', 'true');

      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect(listbox).toBeHidden();
      // Escape restored the original committed state. Reopen the same
      // hydrated instance to prove commitment and focus restoration.
      await test.step('commit the focused option and restore the trigger', async () => {
        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('ArrowDown');
        await expect(page.locator(`#${framework}-three`)).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(trigger).toBeFocused();
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');

        if (framework === 'elements') {
          await expect(page.locator('#elements-select')).toHaveAttribute('value', 'three');
        } else {
          await expect(page.locator('body')).toHaveAttribute('data-value', 'three');
        }

        await page.keyboard.press('ArrowDown');
        await expect(page.locator(`#${framework}-three`)).toBeFocused();
        await expect(page.locator(`#${framework}-three`)).toHaveAttribute('aria-selected', 'true');
        await expectNoAxeViolations(page);
      });
      expect(errors.filter((error) => /hydration|mismatch|uncaught|error/i.test(error))).toEqual([]);
    });
  }
});

test('native Web select remains the form-participating baseline', async ({ page }) => {
  test.skip(port !== 'web', 'Native Web form baseline.');
  await page.goto('/components/select/web.html');
  await page.locator('#native-select').selectOption('three');
  expect(await page.locator('#native-form').evaluate((form) => new FormData(form).get('choice'))).toBe('three');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.locator('#native-select')).toHaveValue('one');
});

test('native popup stays in authored DOM and light-dismisses without committing navigation', async ({ page }) => {
  await page.goto(`/components/select/${port}.html`);
  if (port !== 'web') await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
  const trigger = page.locator('[data-vf-select-trigger]').first();
  const list = page.locator('[data-vf-select-content]').first();
  await expect(list).toBeHidden();
  await trigger.press('Enter');
  await expect(list).toBeVisible();
  expect(await list.evaluate((node) => node.matches(':popover-open') && !!node.closest('main'))).toBe(true);
  // Web's identical open fixture is already scanned by the semantic baseline.
  if (port !== 'web') await expectNoAxeViolations(page);
  if (port !== 'web') {
    await expect(page.locator(`#${port}-one`)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator(`#${port}-three`)).toBeFocused();
  }
  await page.locator('#after').click();
  await expect(list).toBeHidden();
  await expect(page.locator('#after')).toBeFocused();
  await expect(page.locator(`#${port}-one`)).toHaveAttribute('aria-selected', 'true');
});

test('controlled value and open requests do not replace rejected committed state', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Controlled framework contract.');
  await page.goto(`/components/select/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
  await page.locator('#controlled-trigger').press('Enter');
  await expect(page.locator('#controlled-one')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#controlled-three')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.locator('body')).toHaveAttribute('data-select-request', 'three');
  await expect(page.locator('body')).toHaveAttribute('data-open-request', 'false');
  await expect(page.locator('#controlled-listbox')).toBeVisible();
  await expect(page.locator('#controlled-one')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#controlled-three')).toHaveAttribute('aria-selected', 'false');
  await page.locator('#after').click();
  await expect(page.locator('#controlled-listbox')).toBeVisible();
  expect(await page.locator('#controlled-listbox').evaluate((node) => node.matches(':popover-open'))).toBe(true);
});

test('Select owns coherent popup relationships across explicit and generated identities', async ({ page }) => {
  test.skip(port === 'web', 'Native Web authors relationships directly.');
  await page.goto(`/components/select/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
  const trigger = page.locator('[data-vf-select-trigger]').first();
  const list = page.locator('[data-vf-select-content]').first();
  const listId = await list.getAttribute('id');
  expect(listId).toBeTruthy();
  await expect(trigger).toHaveAttribute('aria-controls', listId);
  await expect(page.locator('#obsolete-trigger, #obsolete-list')).toHaveCount(0);
  if (port === 'elements') {
    await list.evaluate((node) => (node.id = 'updated-list'));
    await expect(trigger).toHaveAttribute('aria-controls', 'updated-list');
  } else {
    expect(listId).toMatch(/^vf-select-/);
    await expect(page.locator('#controlled-trigger')).toHaveAttribute('aria-controls', 'controlled-listbox');
    await expect(page.locator('#controlled-listbox')).toHaveCount(1);
  }
  await trigger.press('Enter');
  await expect(list).toBeVisible();
  await expect(page.locator(`#${port}-one`)).toBeFocused();
});

test('Select preserves native disabled fieldset behavior for trigger and option events', async ({ page }) => {
  test.skip(port === 'web', 'Managed runtime evidence.');
  await page.goto(`/components/select/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
  const trigger = page.locator('[data-vf-select-trigger]').first();
  const list = page.locator('[data-vf-select-content]').first();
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

test('Select native form control validates, submits committed values and resets with its associated form', async ({
  page,
}) => {
  test.skip(port === 'web', 'Managed custom selection form evidence.');
  await page.goto(`/components/select/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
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
  await trigger.press('Enter');
  await expect(one).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(three).toBeFocused();
  await three.press('Enter');
  await expect(three).toHaveAttribute('aria-selected', 'true');
  await expect.poll(data).toEqual(['three']);
  await expect(page.locator('body')).not.toHaveAttribute('data-form-submitted', 'true');
  await form.evaluate((node) => node.requestSubmit());
  await expect(page.locator('body')).toHaveAttribute('data-form-submitted', 'true');
  await form.evaluate((node) => {
    node.addEventListener('reset', (event) => event.preventDefault(), { once: true });
    node.reset();
  });
  await expect.poll(data).toEqual(['three']);
  await form.evaluate((node) => node.reset());
  await expect(one).toHaveAttribute('aria-selected', 'false');
  await expect(three).toHaveAttribute('aria-selected', 'false');
  await expect.poll(data).toEqual(['']);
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

test('Select controlled rejection and reset preserve submitted owner values', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Framework controlled contract.');
  await page.goto(`/components/select/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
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

test('select surface establishes semantic typography for authored content', async ({ page }, testInfo) => {
  test.skip(port !== 'web', 'Shared Web CSS presentation contract.');
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/components/select/web.html');
  const surface = page.locator('#list');
  const option = surface.locator('[data-vf-select-option]').first();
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
    node.querySelector('[data-vf-select-option]').append(content);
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
  await surface.screenshot({ path: testInfo.outputPath('select-semantic-type-dark.png') });
  // Add authored CSS witnesses after the existing screenshot so its visual
  // baseline remains unchanged. This is the native Web contract, not a runtime mock.
  await surface.evaluate((node) => {
    node.insertAdjacentHTML(
      'beforeend',
      '<div data-vf-select-group><span data-vf-select-group-label>Group</span></div><div data-vf-select-empty>No matches</div>',
    );
  });
  const group = surface.locator('[data-vf-select-group]').last();
  const label = group.locator('[data-vf-select-group-label]');
  const empty = surface.locator('[data-vf-select-empty]').last();
  await expect(surface).toHaveCSS('position', 'fixed');
  await expect(group).toHaveCSS('display', 'grid');
  await expect(group).toHaveCSS('gap', '2px');
  for (const part of [label, empty]) {
    await expect(part).toHaveCSS('padding-top', '8px');
    await expect(part).toHaveCSS('font-size', '14px');
  }
  await surface.evaluate((node) => {
    node.style.setProperty('--vf-space-sm', '10px');
    node.style.setProperty('--vf-space-2xs', '6px');
    node.style.setProperty('--vf-font-size-sm', '17px');
  });
  await expect(group).toHaveCSS('gap', '6px');
  for (const part of [label, empty]) {
    await expect(part).toHaveCSS('padding-top', '10px');
    await expect(part).toHaveCSS('font-size', '17px');
  }
});

test('Select native popup preserves selected paint until pointer release', async ({ page }, testInfo) => {
  test.skip(port !== 'web', 'Shared authored Web presentation contract.');
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/components/select/web.html');
  await page.locator('html').evaluate((node) => node.setAttribute('data-vf-theme', 'dark'));
  await page.locator('[data-vf-select-trigger]').first().click();
  const selected = page.locator('#web-one');
  await selected.hover();
  await expect(selected).toHaveCSS('background-color', 'rgb(16, 43, 66)');
  await page.mouse.down();
  await expect.poll(() => selected.evaluate((node) => node.matches(':active'))).toBe(true);
  await expect(selected).toHaveCSS('background-color', 'rgb(24, 62, 94)');
  await expect(selected).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('listbox', { name: 'Choose an option' }).screenshot({
    path: testInfo.outputPath('select-selected-pressed-dark.png'),
  });
  await page.mouse.up();
});

// Core covers the locale algorithm. Keep inherited Turkish and explicit
// English overriding Turkish, plus this owner's focus/selection policy.
for (const [language, inherited] of [
  ['tr', true],
  ['en', false],
]) {
  test(`typeahead language ${language} inherited=${inherited} preserves committed state`, async ({ page }) => {
    test.skip(port === 'web', 'Runtime typeahead is owned by the enhanced ports.');
    await page.goto(`/components/select/${port}.html`);
    await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
    const trigger = page.locator('[data-vf-select-trigger]').first();
    const surface = page.locator('[data-vf-select-content]').first();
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

test('Angular Select snapshots default open state before user interaction', async ({ page }) => {
  test.skip(port !== 'angular', 'Angular default-input ownership regression.');
  await page.goto('/components/select/angular.html');
  await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
  await page.locator('#mount-default-probe').evaluate((node) => node.click());
  const change = page.locator('#change-default-probe');
  const root = page.locator('#default-probe');
  const trigger = root.locator('[data-vf-select-trigger]');
  const listbox = root.getByRole('listbox');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(listbox).toBeVisible();
  await expect(change).toHaveAttribute('data-requests', '0');
  await change.evaluate((node) => node.click());
  await expect(change).toHaveAttribute('data-default', 'false');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(listbox).toBeVisible();
  await expect(change).toHaveAttribute('data-requests', '0');
  await page.locator('#probe-one').press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(listbox).toBeHidden();
  await expect(change).toHaveAttribute('data-requests', '1');
});

test('reselecting the committed value closes Select without a duplicate value request', async ({ page }) => {
  test.skip(port === 'web' || port === 'elements', 'Managed framework value and open intent contract.');
  await page.goto(`/components/select/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
  const body = page.locator('body');
  const trigger = page.locator('[data-vf-select-trigger]').first();
  const one = page.locator(`#${port}-one`);
  const three = page.locator(`#${port}-three`);

  await trigger.press('ArrowDown');
  await expect(one).toBeFocused();
  await one.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
  await expect(body).not.toHaveAttribute('data-value-requests', /.+/);

  await trigger.press('ArrowDown');
  await expect(one).toBeFocused();
  await one.press('ArrowDown');
  await expect(three).toBeFocused();
  await three.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(body).toHaveAttribute('data-value', 'three');
  await expect(body).toHaveAttribute('data-value-requests', '1');

  await trigger.press('ArrowDown');
  await expect(three).toBeFocused();
  await three.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(body).toHaveAttribute('data-value-requests', '1');

  // The controlled owner rejects close; the same value is not a new value request.
  await page.locator('#controlled-trigger').press('Enter');
  const controlledOne = page.locator('#controlled-one');
  await expect(controlledOne).toBeFocused();
  await controlledOne.press('Enter');
  await expect(page.locator('#controlled-listbox')).toBeVisible();
  await expect(body).toHaveAttribute('data-open-request', 'false');
  await expect(body).not.toHaveAttribute('data-select-request', /.+/);
  await expect(controlledOne).toHaveAttribute('aria-selected', 'true');
});

test('read-only Select blocks value and popup interaction but preserves native submission', async ({ page }) => {
  test.skip(port === 'web', 'Enhanced authored Select contract.');
  await page.goto(`/components/select/${port}.html`);
  await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
  const form = page.locator('#selection-form');
  const trigger = page.locator('#form-choice-trigger');
  const popup = page.locator('#form-choice-listbox');
  const native = page.locator('#form-example select');
  const toggle = page.locator('#form-readonly');
  const data = () => form.evaluate((node) => new FormData(node).getAll('choice'));
  await trigger.press('Enter');
  await expect(page.locator('#form-one')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(data).toEqual(['one']);
  await trigger.press('Enter');
  await expect(popup).toBeVisible();
  await toggle.evaluate((node) => node.click());
  await expect(popup).toBeHidden();
  await expect(trigger).toHaveAttribute('aria-disabled', 'true');
  await expect(trigger).toHaveAttribute('data-vf-select-readonly', '');
  expect(await trigger.evaluate((node) => node.disabled)).toBe(false);
  await expect(native).toBeEnabled();
  await trigger.focus();
  await expect(trigger).toBeFocused();
  for (const key of ['Enter', 'Space', 'ArrowDown', 'ArrowUp']) {
    await trigger.press(key);
    await expect(popup).toBeHidden();
  }
  await trigger.evaluate((node) => node.click());
  await expect(popup).toBeHidden();
  await expect.poll(data).toEqual(['one']);
  await page.locator('#form-disable').evaluate((node) => node.click());
  await expect(native).toBeDisabled();
  await expect.poll(data).toEqual([]);
  await page.locator('#form-disable').evaluate((node) => node.click());
  await expect.poll(data).toEqual(['one']);
  await toggle.evaluate((node) => node.click());
  await expect(trigger).not.toHaveAttribute('aria-disabled', 'true');
  await expect(trigger).not.toHaveAttribute('data-vf-select-readonly', '');
  await expect(popup).toBeHidden();
  await trigger.press('Enter');
  await expect(page.locator('#form-one')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#form-three')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(data).toEqual(['three']);
});

test('Select bare trigger and authored popup resolve scoped size while explicit popup size wins', async ({ page }) => {
  await page.goto(`/components/select/${port}.html`);
  if (port !== 'web') await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
  const css = await build({ entryPoints: ['packages/web/dist/styles/foundation.css'], bundle: true, write: false });
  await page.addStyleTag({ content: css.outputFiles[0].text });
  const trigger = page.locator('[data-vf-select-trigger]').first();
  const popup = page.locator('[data-vf-select-content]').first();
  const option = popup.locator('[data-vf-select-option]').first();
  for (const [size, height] of [
    ['sm', '32px'],
    ['md', '40px'],
    ['lg', '48px'],
  ]) {
    await page.locator('html').evaluate((el, value) => {
      el.dataset.vfControlSize = value;
    }, size);
    await expect(trigger).toHaveCSS('min-height', height);
  }
  await trigger.click();
  await expect(popup).toBeVisible();
  await expect(option).toHaveCSS('min-height', '40px');
  await expect(option).toHaveCSS('padding-block-start', '16px');
  await popup.evaluate((el) => {
    el.dataset.vfEditorSize = 'sm';
  });
  await expect(option).toHaveCSS('min-height', '32px');
  await expect(option).toHaveCSS('padding-block-start', '4px');
  await popup.evaluate((el) => {
    delete el.dataset.vfEditorSize;
  });
  await expect(option).toHaveCSS('min-height', '40px');
});

// The real React convenience Select supplies a long, anchored list with its canonical
// CSS. This is a distinct public integration witness, not an injected Web markup matrix.
async function openLongSelect(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/components/select/react.html');
  await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
  await page.locator('#long-select-fixture').evaluate((node) => {
    node.hidden = false;
  });
  const trigger = page.locator('#long-select-trigger');
  const list = page.getByRole('listbox', { name: 'Long selection', exact: true });
  await trigger.click();
  await expect(list).toBeVisible();
  await expect(list.getByRole('option', { name: 'Option 5', exact: true })).toHaveAttribute('aria-selected', 'true');
  const option = list.getByRole('option', { name: 'Option 23', exact: true });
  const geometry = () =>
    option.evaluate((node) => {
      const popup = node.closest('[role="listbox"]');
      const bounds = popup.getBoundingClientRect();
      const box = node.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      const wheelX = bounds.left + bounds.width / 2;
      const wheelY = bounds.top + bounds.height / 2;
      const fitsBlock = bounds.top >= -1 && bounds.bottom <= innerHeight + 1;
      const fitsInline = bounds.left >= -1 && bounds.right <= innerWidth + 1;
      return {
        scrollTop: popup.scrollTop,
        scrollHeight: popup.scrollHeight,
        clientHeight: popup.clientHeight,
        fits: fitsBlock && fitsInline,
        hit: node.contains(document.elementFromPoint(x, y)),
        wheelX,
        wheelY,
        wheelInside: popup.contains(document.elementFromPoint(wheelX, wheelY)),
      };
    });
  const initial = await geometry();
  expect(initial.fits).toBe(true);
  expect(initial.scrollHeight).toBeGreaterThan(initial.clientHeight);
  expect(initial.hit).toBe(false);
  return { trigger, list, option, geometry };
}

test('React long anchored Select reveals distant options with wheel and pointer', async ({ page }) => {
  test.skip(port !== 'react', 'React convenience Select owns this real public integration fixture.');
  const { trigger, list, option, geometry } = await openLongSelect(page);
  let state = await geometry();
  const limit = Math.ceil(state.scrollHeight / (state.clientHeight / 2)) + 1;
  for (let step = 0; step < limit && !state.hit; step++) {
    expect(state.wheelInside).toBe(true);
    const before = state.scrollTop;
    await page.mouse.move(state.wheelX, state.wheelY);
    await page.mouse.wheel(0, state.clientHeight / 2);
    await expect
      .poll(
        async () => {
          const next = await geometry();
          return next.hit || next.scrollTop > before + 0.5;
        },
        { message: 'downward wheel must reveal or advance toward the distant option' },
      )
      .toBe(true);
    state = await geometry();
  }
  expect(state.hit, 'distant option is a genuine pointer hit target').toBe(true);
  await expect(option).toHaveAttribute('aria-selected', 'false');
  await option.click();
  await expect(list).toBeHidden();
  await expect(trigger).toContainText('Option 23');
  await expect(page.locator('body')).toHaveAttribute('data-value', 'option-23');
});

test('React long anchored Select visibly reveals keyboard focus before commitment', async ({ page }) => {
  test.skip(port !== 'react', 'React convenience Select owns this real public integration fixture.');
  const { trigger, list, option, geometry } = await openLongSelect(page);
  await page.keyboard.press('End');
  await expect(list.getByRole('option', { name: 'Option 24', exact: true })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(option).toBeFocused();
  await expect(option).toHaveAttribute('aria-selected', 'false');
  await expect(list.getByRole('option', { name: 'Option 5', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect
    .poll(async () => (await geometry()).hit, {
      message: 'keyboard focus must be visibly reachable inside the anchored scrollport',
    })
    .toBe(true);
  await page.keyboard.press('Enter');
  await expect(list).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(trigger).toContainText('Option 23');
  await expect(page.locator('body')).toHaveAttribute('data-value', 'option-23');
});

test('React long Select keeps a usable scrollport near the viewport edge in RTL', async ({ page }) => {
  test.skip(port !== 'react', 'React convenience Select owns this real public integration fixture.');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/components/select/react.html');
  await page.waitForFunction(() => document.body.dataset.selectReady === 'true');
  await page.locator('#long-select-fixture').evaluate((node) => {
    document.documentElement.dir = 'rtl';
    node.hidden = false;
    node.style.top = 'auto';
    node.style.bottom = '8px';
  });
  const trigger = page.locator('#long-select-trigger');
  const list = page.getByRole('listbox', { name: 'Long selection', exact: true });
  await trigger.click();
  await expect(list).toBeVisible();
  await expect
    .poll(() =>
      list.evaluate((node) => {
        const bounds = node.getBoundingClientRect();
        const option = node.querySelector('[role="option"]');
        return (
          bounds.top >= -1 &&
          bounds.bottom <= innerHeight + 1 &&
          bounds.left >= -1 &&
          bounds.right <= innerWidth + 1 &&
          node.clientHeight >= option.getBoundingClientRect().height
        );
      }),
    )
    .toBe(true);
  await page.keyboard.press('End');
  const last = list.getByRole('option', { name: 'Option 24', exact: true });
  await expect(last).toBeFocused();
  await expect
    .poll(() =>
      last.evaluate((node) => {
        const box = node.getBoundingClientRect();
        return node.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
      }),
    )
    .toBe(true);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).toContainText('Option 5');
});
