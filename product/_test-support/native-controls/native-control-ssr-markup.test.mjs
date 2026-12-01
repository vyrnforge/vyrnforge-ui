import { test } from 'vitest';
import assert from 'node:assert/strict';
import { assertNativeControlSsrMarkup } from './native-control-ssr-markup.mjs';

const contract = { id: 'switch', semantics: { tag: 'INPUT', type: 'checkbox', role: 'switch' } };
const valid = '<input id="control" type="checkbox" role="switch" data-vf-switch="">';

test('SSR oracle accepts a native control with its semantics and actual styling hook on the same element', () => {
  assert.doesNotThrow(() => assertNativeControlSsrMarkup(valid, contract));
  assert.doesNotThrow(() => assertNativeControlSsrMarkup("<main><input role='switch' id='control' title='a > b' data-vf-switch type='checkbox'></main>", contract));
});

test('SSR oracle rejects semantics or styling hooks supplied by sibling elements instead of the control', () => {
  for (const html of [
    '<input id="other" type="checkbox" role="switch" data-vf-switch><div id="control"></div>',
    '<input id="control" type="text" role="switch" data-vf-switch><input type="checkbox">',
    '<input id="control" type="checkbox" data-vf-switch><div role="switch"></div>',
    '<input id="control" type="checkbox" role="switch"><span data-vf-switch></span>',
    '<input id="control" type="checkbox" role="switch" data-vf-switch-track>',
    '<input id="control" type="checkbox" role="switch" title="data-vf-switch">',
  ]) {
    assert.throws(() => assertNativeControlSsrMarkup(html, contract), /switch SSR control/);
  }
});

test('SSR oracle rejects missing and duplicate controls rather than passing an unrelated match', () => {
  for (const html of ['', valid + valid, '<!-- ' + valid + ' -->', '<script type="application/json">' + valid + '</script>']) {
    assert.throws(() => assertNativeControlSsrMarkup(html, contract), /exactly one element/);
  }
});

test('SSR oracle supports existing owner-declared hooks and optional semantic axes', () => {
  assert.doesNotThrow(() => assertNativeControlSsrMarkup(
    '<a id="control" data-vf-link href="#target">Link</a>',
    { id: 'link', hook: 'data-vf-link', semantics: { tag: 'A' } },
  ));
});
