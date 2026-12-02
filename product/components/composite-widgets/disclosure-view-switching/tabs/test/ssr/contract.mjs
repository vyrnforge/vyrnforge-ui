import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../../_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../../_test-support/ssr/assert-elements.mjs';

// All ports render the same explicit-id fixture; assert complete associations
// without depending on server attribute serialization order.
export function assertInitialTabsSsr(html) {
  const elements = readSsrOpeningTags(html);
  const root = requireSsrElement(elements, { attributes: { id: 'account-tabs' } }, 'Tabs root');
  assertSsrAttributes(root, { 'data-vf-tabs-root': true }, 'Tabs root');
  const list = requireSsrElement(elements, { attributes: { role: 'tablist' } }, 'Tab list');
  assertSsrAttributes(list, { 'aria-label': 'Account sections', 'aria-orientation': 'horizontal' }, 'Tab list');
  for (const value of ['overview', 'billing', 'security']) {
    const tabId = 'account-tabs-tab-' + value;
    const panelId = 'account-tabs-panel-' + value;
    const active = value === 'overview';
    const disabled = value === 'billing';
    const tab = requireSsrElement(elements, { tag: 'BUTTON', attributes: { id: tabId } }, tabId);
    assertSsrAttributes(
      tab,
      {
        role: 'tab',
        tabindex: active ? '0' : '-1',
        'aria-selected': String(active),
        'aria-controls': panelId,
        disabled: disabled ? true : null,
        'aria-disabled': disabled ? 'true' : null,
      },
      tabId,
    );
    const panel = requireSsrElement(elements, { attributes: { id: panelId } }, panelId);
    assertSsrAttributes(panel, { role: 'tabpanel', 'aria-labelledby': tabId, hidden: active ? null : true }, panelId);
  }
  assert.equal(elements.filter(({ attributes }) => attributes.get('role') === 'tab').length, 3);
  assert.equal(elements.filter(({ attributes }) => attributes.get('role') === 'tabpanel').length, 3);
  assert.ok(
    !elements.some(({ attributes }) => attributes.has('data-vf-selected')),
    'legacy selected hook must remain absent',
  );
}
