import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const playwright = createRequire(import.meta.url).resolve('@playwright/test/cli');
import { docsBrowserArgs, docsBrowserEnvironment, docsBrowserFilters } from '../../run-browser.mjs';

describe('documentation browser evidence selection', () => {
  const spec = 'apps/docs/test/browser/component-playground.spec.mjs';
  it('uses unambiguous project arguments and selects files in the config', () => {
    expect(docsBrowserArgs(['chromium'])).toEqual([
      'playwright', 'test', '--config', 'apps/docs/playwright.config.mjs', '--project=chromium',
    ]);
  });
  it('Playwright actually collects only the requested documentation spec', () => {
    const listed = execFileSync(process.execPath, [playwright, ...docsBrowserArgs(['chromium']).slice(1), '--list'], {
      encoding: 'utf8',
      env: { ...process.env, VF_DOCS_BROWSER_FILES: JSON.stringify([spec]), CI: 'true' },
      timeout: 25_000,
    });
    expect(listed).toMatch(/component-playground\.spec\.mjs:\d+/);
    expect(listed).toMatch(/Total: [1-9]\d* tests? in 1 file/);
    expect(listed).not.toMatch(/(?:react-docs|native-docs|adaptive-workspace)\.spec\.mjs:\d+/);
  });
  it('full assurance clears inherited exact-file selection and collects all three engines', () => {
    const focused = { ...process.env, VF_DOCS_BROWSER_FILES: JSON.stringify([spec]), VF_BROWSER_FRESH_SERVER: 'false', CI: 'true' };
    const broad = docsBrowserEnvironment('all', focused);
    expect(docsBrowserEnvironment('chromium', focused)).toBe(focused);
    expect(broad.VF_DOCS_BROWSER_FILES).toBe('null');
    expect(broad.VF_BROWSER_FRESH_SERVER).toBe('true');
    expect(focused.VF_DOCS_BROWSER_FILES).toBe(JSON.stringify([spec]));
    const listed = execFileSync(process.execPath, [playwright, ...docsBrowserArgs(['chromium', 'firefox', 'webkit']).slice(1), '--list'], {
      encoding: 'utf8',
      env: broad,
      timeout: 25_000,
    });
    for (const engine of ['chromium', 'firefox', 'webkit']) {
      expect(listed).toContain('[' + engine + ']');
    }
    expect(listed).toMatch(/native-docs\.spec\.mjs:\d+/);
    expect(listed).toMatch(/component-playground\.spec\.mjs:\d+/);
    expect(listed).toMatch(/Total: [1-9]\d* tests? in (?:[2-9]|[1-9]\d+) files/);
  });
  it('admits documentation specs and rejects non-docs or traversal paths', () => {
    const [filter] = docsBrowserFilters([spec], () => true);
    expect(new RegExp(filter).test('/checkout/' + spec)).toBe(true);
    for (const value of [['apps/docs/run-browser.mjs'], ['apps/docs/test/browser/../outside.spec.mjs'], ['product/components/group/other/test/browser/tests/other.spec.mjs']]) {
      expect(() => docsBrowserFilters(value, () => true)).toThrow(/Invalid documentation browser file selection/);
    }
  });
});
