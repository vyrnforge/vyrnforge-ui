import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { docsBrowserArgs, docsBrowserFilters } from '../../run-browser.mjs';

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
      env: { ...process.env, VF_DOCS_BROWSER_FILES: JSON.stringify(['apps/docs/test/browser/graphics-docs.spec.mjs']), CI: 'true' },
      timeout: 25_000,
    });
    expect(listed).toMatch(/graphics-docs\.spec\.mjs:\d+/);
    expect(listed).toMatch(/Total: [1-9]\d* tests? in 1 file/);
    expect(listed).not.toMatch(/(?:react-docs|native-docs|component-playground)\.spec\.mjs:\d+/);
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
