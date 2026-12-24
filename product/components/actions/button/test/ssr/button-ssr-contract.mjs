import assert from 'node:assert/strict';
import { assertSsrElement } from '../../../../../_test-support/ssr/assert-elements.mjs';

// Loading is busy state, not disabled state; form participation is native.
export function assertLoadingButtonSsr(html) {
  const button = assertSsrElement(html, { attributes: { name: 'save' } }, {
    'data-vf-button': true,
    'data-vf-variant': 'solid',
    'data-vf-legacy-variant': 'primary',
    'data-vf-size': null,
    'data-vf-loading': true,
    'aria-busy': 'true',
    value: 'yes',
    disabled: null,
    'aria-disabled': null,
  }, 'Loading Button');
  assert.equal(button.tag, 'BUTTON');
  return button;
}
