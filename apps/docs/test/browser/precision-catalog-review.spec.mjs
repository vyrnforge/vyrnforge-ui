// Diagnostic evidence collection only. This branch is not a production PR.
// Discover the current product owners rather than maintain a second catalog.
import { test, expect } from '@playwright/test';
import { discoverProductGraph } from '../../../../tooling/product/discover-product-graph.mjs';
import { writeFile } from 'node:fs/promises';

const owners = discoverProductGraph().components;
for (const owner of owners) {
  test('Precision catalog evidence: ' + owner.unitId, async ({ page }, testInfo) => {
    test.setTimeout(60_000);
    const id = owner.unitId;
    const result = { id, family: owner.family, responsibility: owner.responsibility, screenshots: [], gaps: [], errors: [] };
    page.on('pageerror', error => result.errors.push(String(error)));
    const capture = async (name, target) => {
      const file = testInfo.outputPath(name + '.png');
      if (target) await target.screenshot({ path: file, animations: 'disabled' });
      else await page.screenshot({ path: file, animations: 'disabled', fullPage: true });
      result.screenshots.push(name + '.png');
    };
    const setting = async (studio, name, value, group, radio) => {
      const quick = studio.getByRole('radiogroup', { name: group, exact: true }).getByRole('radio', { name: radio, exact: true });
      if (group && await quick.count() === 1 && await quick.isEnabled() && await quick.locator('..').isVisible()) {
        await quick.locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
        await expect(quick).toBeChecked();
        return true;
      }
      // Integrated Studio exposes density through its actual settings popover.
      const settings = studio.getByRole('button', { name: 'Preview environment settings', exact: true });
      if (name === 'Preview density' && await settings.count() === 1 && await settings.isVisible()) {
        await expect(settings).toBeEnabled();
        await settings.click();
        const environment = studio.getByRole('dialog', { name: 'Preview environment settings', exact: true });
        await expect(environment).toBeVisible();
        const density = environment.getByRole('combobox', { name, exact: true });
        await expect(density).toBeEnabled();
        await density.selectOption(value);
        await expect(density).toHaveValue(value);
        await page.keyboard.press('Escape');
        await expect(environment).toBeHidden();
        return true;
      }
      let select = studio.getByRole('combobox', { name, exact: true });
      if (await select.count() !== 1 || !await select.isVisible()) {
        const details = studio.locator('details[data-vf-docs-preview-options] > summary, details.vf-docs-playground-preview-settings > summary').first();
        if (await details.count() && await details.isVisible() && !await details.locator('..').evaluate(node => node.open)) await details.click();
        select = studio.getByRole('combobox', { name, exact: true });
      }
      if (await select.count() !== 1 || !await select.isVisible() || !await select.isEnabled()) return false;
      if (!await select.locator('option[value="' + value + '"]').count()) return false;
      await select.selectOption(value);
      await expect(select).toHaveValue(value);
      return true;
    };
    try {
      await page.setViewportSize({ width: 1440, height: 1000 });
      const route = '/next/react/components/' + id + '/';
      const response = await page.goto(route);
      result.route = route;
      result.httpStatus = response?.status();
      result.finalPath = new URL(page.url()).pathname;
      expect(response?.ok(), 'actual React guide response').toBe(true);
      await page.locator('h1').first().waitFor({state:'visible'});
      const studio = page.locator('[data-vf-docs-family-studio], [data-vf-docs-component-playground]').first();
      const preview = studio.locator('.vf-docs-component-playground-preview').first();
      if (!await studio.count() || !await preview.count()) {
        result.gaps.push('No matching interactive preview found; guide capture only, not component rendering evidence.');
        await capture('guide-desktop', null);
        return;
      }
      await expect(preview).toBeVisible();
      const active = studio.locator('[data-vf-docs-capability][aria-pressed="true"]');
      result.activeCapability = await active.count() === 1 ? await active.getAttribute('data-vf-docs-capability') : null;
      if (result.activeCapability && result.activeCapability !== owner.id) result.gaps.push('Focused route selected another owner: ' + result.activeCapability);
      const scope = preview.locator('.vf-docs-studio-viewport').first();
      const sample = async name => {
        const state = await preview.evaluate(node => {
          const viewport = node.querySelector('.vf-docs-studio-viewport') ?? node;
          const css = getComputedStyle(viewport);
          const r = viewport.getBoundingClientRect();
          return { width: r.width, height: r.height, theme: viewport.getAttribute('data-vf-theme'), direction: css.direction, density: viewport.getAttribute('data-vf-density'), surface: css.getPropertyValue('--vf-color-surface').trim(), text: css.getPropertyValue('--vf-color-text').trim(), inlineOverflow: viewport.scrollWidth - viewport.clientWidth, documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        });
        result[name] = state;
        await capture(name, preview);
      };
      const light = await setting(studio, 'Preview appearance', 'light', 'Quick preview appearance', 'Light preview');
      const comfortable = await setting(studio, 'Preview density', 'comfortable', 'Preview density', 'Comfortable');
      if (!comfortable) result.gaps.push('Comfortable density selector not exercised');
      if (!light) result.gaps.push('Light appearance selector not exercised');
      if (light) await expect(scope).toHaveAttribute('data-vf-theme', 'light');
      if (comfortable) await expect(scope).toHaveAttribute('data-vf-density', 'comfortable');
      await sample(light && comfortable ? 'desktop-light-comfortable' : 'desktop-light-unverified-environment');
      const dark = await setting(studio, 'Preview appearance', 'dark', 'Quick preview appearance', 'Dark preview');
      const compact = await setting(studio, 'Preview density', 'compact', 'Preview density', 'Compact');
      if (!dark) result.gaps.push('Dark appearance selector not exercised');
      if (!compact) result.gaps.push('Compact density selector not exercised');
      if (dark) await expect(scope).toHaveAttribute('data-vf-theme', 'dark');
      if (compact) await expect(scope).toHaveAttribute('data-vf-density', 'compact');
      await sample(dark && compact ? 'desktop-dark-compact' : 'desktop-dark-unverified-environment');
      await page.setViewportSize({ width: 320, height: 900 });
      const rtl = await setting(studio, 'Preview direction', 'rtl', 'Quick preview direction', 'RTL');
      if (!rtl) result.gaps.push('RTL selector not exercised');
      if (dark) await expect(scope).toHaveAttribute('data-vf-theme', 'dark');
      if (compact) await expect(scope).toHaveAttribute('data-vf-density', 'compact');
      if (rtl) await expect(scope).toHaveCSS('direction', 'rtl');
      await sample(dark && compact && rtl ? 'mobile-dark-compact-rtl' : 'mobile-unverified-environment');
      expect(result.errors, 'uncaught page errors').toEqual([]);
    } catch (error) {
      result.error = String(error);
      throw error;
    } finally {
      // A capture is evidence for review, never an automatic visual acceptance.
      await writeFile(testInfo.outputPath('review.json'), JSON.stringify(result, null, 2));
      console.log('CATALOG_REVIEW ' + JSON.stringify(result));
      await testInfo.attach('catalog-review', {body: JSON.stringify(result), contentType: 'application/json'});
    }
  });
}
