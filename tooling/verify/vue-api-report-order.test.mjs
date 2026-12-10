import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'vitest';
import { equivalentVueDefaultPropOrder } from './vue-api-report-order.mjs';

function fixture(report) {
  const text = readFileSync(new URL(`../../packages/vue/etc/${report}`, import.meta.url), 'utf8')
    .replace(/\r\n/g, '\n');
  const first = 'disabled: boolean;\ndefaultVisible: boolean;\nvisible: boolean;';
  const second = 'disabled: boolean;\nvisible: boolean;\ndefaultVisible: boolean;';
  const original = text.includes(first) ? first : second;
  const replacement = original === first ? second : first;
  assert.ok(text.includes(original), 'actual PasswordField default map must exist');
  return [text, text.replace(original, replacement)];
}

test('recognizes only the observed generated boolean default-map permutation in real accepted reports', () => {
  for (const name of ['vue.api.md', 'vue.subpath.password-field.api.md']) {
    const [accepted, generated] = fixture(name);
    assert.notEqual(accepted, generated);
    assert.equal(equivalentVueDefaultPropOrder(accepted, generated), true, name);
    assert.equal(equivalentVueDefaultPropOrder(generated, accepted), true, name);
    assert.equal(equivalentVueDefaultPropOrder(accepted, accepted), false, name);
  }
});

test('semantic declaration changes, comments and unrelated report differences still fail closed', () => {
  const [accepted, generated] = fixture('vue.subpath.password-field.api.md');
  for (const change of [
    generated.replace('defaultVisible: boolean;', 'defaultVisible: string;'),
    generated.replace('defaultVisible: boolean;', 'defaultVisible?: boolean;'),
    generated.replace('defaultVisible: boolean;', 'readonly defaultVisible: boolean;'),
    generated.replace('defaultVisible: boolean;', 'differentName: boolean;'),
    generated.replace('defaultVisible: boolean;', 'defaultVisible: boolean;\nnewDefault: boolean;'),
    generated.replace('defaultVisible: boolean;', 'defaultVisible: boolean;\nvisible: boolean;'),
    generated.replace('defaultVisible: boolean;', '// explanation\ndefaultVisible: boolean;'),
    generated.replace('}, {\ndisabled: boolean;\nvisible: boolean;', '}, {\n// first property\ndisabled: boolean;\nvisible: boolean;'),
    generated.replace('defaultVisible: boolean;\n},', 'defaultVisible: boolean;\n// last property\n},'),
    generated.replace('(_value: boolean) => any;', '(_value: string) => any;'),
    generated.replace('PasswordFieldToggle', 'OtherToggle'),
    generated.replace('API Report File', 'Changed Report File'),
    generated.replace("import { DefineComponent } from 'vue';", "import { DefineComponent } from 'other';"),
  ]) {
    assert.notEqual(change, generated);
    assert.equal(equivalentVueDefaultPropOrder(accepted, change), false);
  }
});

test('other object types are not reordered', () => {
  const [accepted, generated] = fixture('vue.subpath.password-field.api.md');
  const add = (text, declaration) => text.replace('\n```\n', '\n' + declaration + '\n```\n');
  assert.equal(equivalentVueDefaultPropOrder(
    add(accepted, 'export type Other = { first: boolean; second: boolean; };'),
    add(generated, 'export type Other = { second: boolean; first: boolean; };'),
  ), false);
  assert.equal(equivalentVueDefaultPropOrder('not a report', 'not a report'), false);
});
