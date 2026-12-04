import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../ssr/markup.mjs';
import { assertSsrAttributes } from '../ssr/assert-elements.mjs';

export function assertNativeControlSsrMarkup(html, contract) {
  const elements = readSsrOpeningTags(html);
  const controls = elements.filter(({ attributes }) => attributes.get('id') === 'control');

  const label = contract.id + ' SSR control';
  assert.equal(controls.length, 1, label + ' must render exactly one element with id="control"');
  const [control] = controls;
  const { tag, attributes } = control;
  assert.equal(tag, contract.semantics.tag, label + ' native tag');
  if (contract.semantics.type) assert.equal(attributes.get('type'), contract.semantics.type, label + ' native type');
  if (contract.semantics.role) assert.equal(attributes.get('role'), contract.semantics.role, label + ' native role');
  const hook = contract.hook ?? ('data-vf-' + contract.id);
  assert.ok(attributes.has(hook), label + ' must carry its actual component styling hook ' + hook);

  // The owner-authored native fixture is an independent semantic baseline.
  // Compare attributes on the actual control, not merely their presence in HTML.
  const expected = readSsrOpeningTags(contract.markup);
  const expectedControls = expected.filter(({ attributes }) => attributes.get('id') === 'control');
  assert.equal(expectedControls.length, 1, label + ' fixture must author exactly one control');
  const authored = expectedControls[0].attributes;
  const preserved = Object.fromEntries([...authored].filter(([name]) => name !== 'id' && !(name === 'type' && contract.semantics.type) && !(name === 'role' && contract.semantics.role) && name !== hook).map(([name, value]) => [name, value === '' ? true : value]));
  if (['checkbox', 'radio'].includes(contract.semantics.type) && !authored.has('checked')) preserved.checked = null;
  assertSsrAttributes(control, preserved, label);

  // Selection is serialized on options, not inferred from the select's value.
  if (contract.select) {
    assert.equal(elements.filter(({ tag }) => tag === 'SELECT').length, 1, label + ' native select count');
    const options = (tags) => tags.filter(({ tag }) => tag === 'OPTION').map(({ attributes }) => ({
      value: attributes.get('value'), selected: attributes.has('selected'),
    }));
    assert.deepEqual(options(elements), options(expected), label + ' authored options and committed selection');
  }
}
