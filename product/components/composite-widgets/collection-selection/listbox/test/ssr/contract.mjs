import { readSsrOpeningTags } from '../../../../../../_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../../_test-support/ssr/assert-elements.mjs';
import assert from 'node:assert/strict';

// Identical authored fixture in each actual SSR port. Keep this shared
// product oracle distinct from browser focus-management behavior.
export function assertInitialListboxSsr(html) {
  const elements = readSsrOpeningTags(html);
  const check = (id, attributes) => assertSsrAttributes(
    requireSsrElement(elements, { attributes: { id } }, id), attributes, id);
  check('items', { role: 'listbox', tabindex: '0', 'aria-label': 'Choose an item' });
  check('one', { role: 'option', tabindex: '-1', 'aria-selected': 'true' });
  check('disabled', { role: 'option', tabindex: '-1', 'aria-disabled': 'true', 'aria-selected': 'false' });
  check('three', { role: 'option', tabindex: '-1', 'aria-selected': 'false' });
  assert.equal(elements.filter(({ attributes }) => attributes.get('role') === 'option').length, 3);
}
