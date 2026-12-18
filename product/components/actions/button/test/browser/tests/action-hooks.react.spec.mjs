import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import { build } from 'esbuild';

// Exercise the family-private hooks without exposing them as package entrypoints.
let script;
test.beforeAll(async () => {
  const result = await build({
    entryPoints: [fileURLToPath(new URL('../action-hooks.tsx', import.meta.url))],
    bundle: true,
    jsx: 'automatic',
    write: false,
  });
  script = result.outputFiles[0].text;
});

test.beforeEach(async ({ page }) => {
  await page.addScriptTag({ content: script });
});

test('activation runs after the consumer and respects cancellation and disabled state', async ({ page }) => {
  for (const [mode, events] of [
    ['enabled', 'click,activate'],
    ['cancel', 'click'],
    ['disable-on-click', 'click'],
    ['disabled', ''],
    ['aria-disabled', ''],
    ['fieldset', ''],
  ]) {
    const button = page.getByRole('button', { name: mode, exact: true });
    // Dispatch even on disabled controls to exercise the guard independently of pointer hit testing.
    await button.dispatchEvent('click');
    await expect(button.locator('..').locator('output')).toHaveText(events);
  }
});

test('uncontrolled state uses fallback, ignores duplicate writes and accepts transitions', async ({ page }) => {
  const field = page.getByRole('region', { name: 'fallback' });
  const output = field.locator('output');
  await expect(output).toHaveText(['false', '']);
  await field.getByText('Set true').click();
  await field.getByText('Set true').click();
  await expect(output).toHaveText(['true', 'true']);
  await field.getByText('Toggle').click();
  await expect(output).toHaveText(['false', 'true,false']);
});

test('default values are initial only and controlled values follow external updates', async ({ page }) => {
  const initial = page.getByRole('region', { name: 'default' });
  await expect(initial.locator('output')).toHaveText(['true', '']);
  await initial.getByText('Change prop').click();
  await expect(initial.locator('output')).toHaveText(['true', '']);
  const controlled = page.getByRole('region', { name: 'controlled' });
  await controlled.getByText('Set true').click();
  await expect(controlled.locator('output')).toHaveText(['false', 'true']);
  await controlled.getByText('Change prop').click();
  await expect(controlled.locator('output')).toHaveText(['true', 'true']);
});
