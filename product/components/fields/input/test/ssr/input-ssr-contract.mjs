import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../_test-support/ssr/assert-elements.mjs';

// Verify the actual native field, independently of framework serialization.
export function assertInputSsr(html) {
  const elements = readSsrOpeningTags(html);
  const field = requireSsrElement(elements, { attributes: { id: 'email' } }, 'Input');
  assert.equal(field.tag, 'INPUT');
  assertSsrAttributes(
    field,
    {
      'data-vf-input': true,
      name: 'email',
      type: 'email',
      value: 'a@example.com',
      required: true,
      readonly: true,
      'aria-describedby': 'help',
    },
    'Input',
  );
}
