import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../_test-support/ssr/assert-elements.mjs';

// Verify the actual native field, independently of framework serialization.
export function assertTextareaSsr(html) {
  const elements = readSsrOpeningTags(html);
  const field = requireSsrElement(elements, { attributes: { id: 'notes' } }, 'Textarea');
  assert.equal(field.tag, 'TEXTAREA');
  assertSsrAttributes(
    field,
    {
      'data-vf-textarea': true,
      name: 'notes',
      rows: '4',
      cols: '30',
      wrap: 'soft',
      required: true,
      readonly: true,
      'aria-describedby': 'help',
    },
    'Textarea',
  );
  assert.match(html, /<textarea\b[^>]*>alpha\nbeta<\/textarea>/i, 'Textarea preserves initial native content');
}
