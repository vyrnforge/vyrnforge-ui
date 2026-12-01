import { describe, expect, it } from 'vitest';
import { docsBrowserArgs, docsBrowserFilters } from '../../run-browser.mjs';

describe('documentation browser evidence selection', () => {
  const spec = 'apps/docs/test/browser/component-playground.spec.mjs';
  it('uses an exact file suffix rather than a loose test-name match', () => {
    const [filter] = docsBrowserFilters([spec, spec], () => true);
    const matcher = new RegExp(filter);
    expect(matcher.test('/checkout/' + spec)).toBe(true);
    expect(matcher.test('/checkout/' + spec.replace('.spec', 'Xspec'))).toBe(false);
    expect(matcher.test('/checkout/' + spec + '.backup')).toBe(false);
  });
  it('separates positional filters from the variadic Playwright project option', () => {
    const filters = docsBrowserFilters([spec], () => true);
    expect(docsBrowserArgs(['chromium'], filters)).toEqual([
      'playwright', 'test', '--config', 'apps/docs/playwright.config.mjs',
      '--project', 'chromium', '--', ...filters,
    ]);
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
