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
  const map = generated.match(/disabled: boolean;\n(?:defaultVisible: boolean;\nvisible: boolean;|visible: boolean;\ndefaultVisible: boolean;)/)?.[0];
  assert.ok(map, 'generated default map exists');
  const mutations = [
    ['type', 'defaultVisible: boolean;', 'defaultVisible: string;'],
    ['optional', 'defaultVisible: boolean;', 'defaultVisible?: boolean;'],
    ['readonly', 'defaultVisible: boolean;', 'readonly defaultVisible: boolean;'],
    ['rename', 'defaultVisible: boolean;', 'differentName: boolean;'],
    ['extra property', 'defaultVisible: boolean;', 'defaultVisible: boolean;\nnewDefault: boolean;'],
    ['duplicate', 'defaultVisible: boolean;', 'defaultVisible: boolean;\nvisible: boolean;'],
    ['interior comment', 'defaultVisible: boolean;', '// explanation\ndefaultVisible: boolean;'],
    ['first comment', map, '// first property\n' + map],
    ['last comment', map, map + '\n// last property'],
    ['event', '(_value: boolean) => any;', '(_value: string) => any;'],
    ['export name', 'PasswordFieldToggle', 'OtherToggle'],
    ['header', 'API Report File', 'Changed Report File'],
    ['import', "import { DefineComponent } from 'vue';", "import { DefineComponent } from 'other';"],
  ];
  for (const [label, original, replacement] of mutations) {
    assert.ok(generated.includes(original), label);
    const change = generated.replace(original, replacement);
    assert.notEqual(change, generated, label);
    assert.equal(equivalentVueDefaultPropOrder(accepted, change), false, label);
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

test('preserves key-to-type association when Select has mixed boolean and string defaults', () => {
  for (const name of ['vue.api.md', 'vue.subpath.select.api.md']) {
    const accepted = readFileSync(new URL(`../../packages/vue/etc/${name}`, import.meta.url), 'utf8')
      .replace(/\r\n/g, '\n');
    const first = 'disabled: boolean;\ndefaultOpen: boolean;\nopen: boolean;\nreadOnly: boolean;\ndefaultValue: string;';
    const second = 'defaultOpen: boolean;\ndisabled: boolean;\nopen: boolean;\nreadOnly: boolean;\ndefaultValue: string;';
    const original = accepted.includes(first) ? first : second;
    assert.ok(accepted.includes(original), name);
    const generated = accepted.replace(original, original === first ? second : first);
    assert.equal(equivalentVueDefaultPropOrder(accepted, generated), true, name);
    for (const replacement of ['defaultValue: boolean;', 'defaultValue?: string;', 'defaultValue: number;', 'defaultValue: "";']) {
      const changed = generated.replace('defaultValue: string;\n},', replacement + '\n},');
      assert.notEqual(changed, generated, name);
      assert.equal(equivalentVueDefaultPropOrder(accepted, changed), false, name);
    }
  }
});
