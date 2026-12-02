import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../../_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../../_test-support/ssr/assert-elements.mjs';

// Each framework renders the same native fixture using its public API.
// Desired-open intent must not claim browser-owned modality during SSR.
export function assertInitialDialogSsr(html) {
  const elements = readSsrOpeningTags(html);
  const root = requireSsrElement(elements, { attributes: { id: 'profile-dialog' } }, 'Dialog root');
  assert.equal(root.tag, 'DIALOG', 'Dialog native host');
  assert.equal(
    elements.filter(({ attributes }) => attributes.has('data-vf-dialog-root')).length,
    1,
    'one dialog styling root',
  );
  assertSsrAttributes(
    root,
    {
      'data-vf-dialog-root': true,
      'data-vf-open': true,
      'data-vf-backdrop-dismiss': null,
      'aria-labelledby': 'profile-dialog-title',
      'aria-describedby': 'profile-dialog-description',
      open: null,
    },
    'Dialog root',
  );
  for (const [tag, id, hook] of [
    ['H2', 'profile-dialog-title', 'data-vf-dialog-title'],
    ['P', 'profile-dialog-description', 'data-vf-dialog-description'],
  ]) {
    const element = requireSsrElement(elements, { attributes: { id } }, id);
    assertSsrAttributes(element, { [hook]: true }, id);
    assert.equal(element.tag, tag, id + ' native host');
  }
  requireSsrElement(elements, { tag: 'DIV', attributes: { 'data-vf-dialog-body': true } }, 'Dialog body');
  const close = requireSsrElement(
    elements,
    { tag: 'BUTTON', attributes: { 'data-vf-dialog-close': true } },
    'Dialog close',
  );
  assertSsrAttributes(close, { type: 'button' }, 'Dialog close');
  // Retain the no-claimed-modality witness across the complete fixture.
  for (const element of elements) assertSsrAttributes(element, { 'aria-modal': null }, 'SSR dialog fixture');
}
