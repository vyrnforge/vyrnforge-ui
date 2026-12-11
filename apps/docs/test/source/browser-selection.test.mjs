import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { docsBrowserArgs, docsBrowserEnvironment, docsBrowserFilters } from '../../run-browser.mjs';

describe('documentation browser evidence selection', () => {
  const spec = 'apps/docs/test/browser/component-playground.spec.mjs';
  it('uses an exact file suffix rather than a loose test-name match', () => {
    const [filter] = docsBrowserFilters([spec, spec], () => true);
    const matcher = new RegExp(filter);
    expect(matcher.test('/checkout/' + spec)).toBe(true);
    expect(matcher.test('C:\\checkout\\' + spec.replaceAll('/', '\\'))).toBe(true);
    expect(matcher.test('/checkout/' + spec.replace('.spec', 'Xspec'))).toBe(false);
    expect(matcher.test('/checkout/' + spec + '.backup')).toBe(false);
  });
  it('uses unambiguous project arguments and selects files in the config', () => {
    expect(docsBrowserArgs(['chromium'])).toEqual([
      'playwright', 'test', '--config', 'apps/docs/playwright.config.mjs', '--project=chromium',
    ]);
  });
  it('Playwright actually collects only the requested documentation spec', () => {
    const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
    const listed = execFileSync(pnpm, ['exec', ...docsBrowserArgs(['chromium']), '--list'], {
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
    const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
    const listed = execFileSync(pnpm, ['exec', ...docsBrowserArgs(['chromium', 'firefox', 'webkit']), '--list'], {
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
  it('keeps full-suite execution for broad plans or deleted specs', () => {
    expect(docsBrowserFilters(null)).toEqual([]);
    expect(docsBrowserFilters([spec], () => false)).toEqual([]);
  });
  it('rejects empty, non-file and traversal selections instead of silently passing', () => {
    for (const value of [[], 'all', ['apps/docs/run-browser.mjs'], ['apps/docs/test/browser/../outside.spec.mjs']]) {
      expect(() => docsBrowserFilters(value, () => true)).toThrow();
    }
  });
});
