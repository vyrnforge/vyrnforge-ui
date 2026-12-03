import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../ssr/markup.mjs';

export function assertNativeControlSsrMarkup(html, contract) {
  const controls = readSsrOpeningTags(html).filter(({ attributes }) => attributes.get('id') === 'control');

  const label = contract.id + ' SSR control';
  assert.equal(controls.length, 1, label + ' must render exactly one element with id="control"');
  const [{ tag, attributes }] = controls;
  assert.equal(tag, contract.semantics.tag, label + ' native tag');
  if (contract.semantics.type) assert.equal(attributes.get('type'), contract.semantics.type, label + ' native type');
  if (contract.semantics.role) assert.equal(attributes.get('role'), contract.semantics.role, label + ' native role');
  const hook = contract.hook ?? ('data-vf-' + contract.id);
  assert.ok(attributes.has(hook), label + ' must carry its actual component styling hook ' + hook);
}
