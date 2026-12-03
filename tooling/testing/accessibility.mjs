import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Run the shared structural accessibility scan for browser evidence.
 *
 * This helper intentionally stays small: axe supplements, but never replaces,
 * explicit semantic, keyboard, focus, state, relationship, and interaction assertions.
 */
export async function expectNoAxeViolations(page, { include, disableRules = [], tags = [] } = {}) {
  let builder = new AxeBuilder({ page });
  if (include !== undefined) {
    // Each CSS scope is independent, not an axe frame/shadow selector path.
    const scopes = Array.isArray(include) ? include : [include];
    if (!scopes.length || scopes.some((selector) => typeof selector !== 'string' || !selector.trim())) {
      throw new Error('Accessibility scan requires nonempty CSS scope selectors');
    }
    for (const selector of new Set(scopes)) {
      await expect(page.locator(selector).first(), `Accessibility scan scope must exist: ${selector}`).toBeAttached();
      builder = builder.include(selector);
    }
  }
  if (disableRules.length) builder = builder.disableRules(disableRules);
  if (tags.length) builder = builder.withTags(tags);
  const results = await builder.analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  return results;
}
