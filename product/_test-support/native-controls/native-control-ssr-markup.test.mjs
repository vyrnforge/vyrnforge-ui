import { test } from 'vitest';
import assert from 'node:assert/strict';
import { assertNativeControlSsrMarkup } from './native-control-ssr-markup.mjs';

const valid = '<input id="control" type="checkbox" role="switch" data-vf-switch="" name="enabled">';
const contract = { id: 'switch', markup: valid, semantics: { tag: 'INPUT', type: 'checkbox', role: 'switch' } };

test('SSR oracle accepts a native control with its semantics and actual styling hook on the same element', () => {
  assert.doesNotThrow(() => assertNativeControlSsrMarkup(valid, contract));
  assert.doesNotThrow(() => assertNativeControlSsrMarkup("<main><input role='switch' id='control' title='a > b' data-vf-switch type='checkbox' name='enabled'></main>", contract));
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
    { id: 'link', hook: 'data-vf-link', markup: '<a id="control" data-vf-link href="#target">Link</a>', semantics: { tag: 'A' } },
  ));
});


test('SSR oracle rejects dropped, misplaced or altered authored attributes and false checked state', () => {
  for (const html of [
    valid.replace(' name="enabled"', ''),
    valid.replace(' name="enabled"', '') + '<input name="enabled">',
    valid.replace('enabled', 'wrong'),
    valid.replace('>', ' checked>'),
  ]) {
    assert.throws(() => assertNativeControlSsrMarkup(html, contract), /switch SSR control/);
  }
});

test('SSR oracle checks authored select options and selected state rather than the select value attribute', () => {
  const markup = '<select id="control" data-vf-native-select name="choice" required><option value="one">One</option><option value="two" selected>Two</option></select>';
  const select = { id: 'native-select', markup, semantics: { tag: 'SELECT' }, select: true };
  assert.doesNotThrow(() => assertNativeControlSsrMarkup(markup, select));
  for (const html of [
    markup.replace(' required', ''),
    markup.replace(' selected', ''),
    markup.replace(' selected', '').replace('value="one"', 'value="one" selected'),
    markup.replace('value="two"', 'value="other"'),
    markup.replace(' selected', '').replace('<select ', '<select value="two" '),
  ]) {
    assert.throws(() => assertNativeControlSsrMarkup(html, select), /native-select SSR control/);
  }
});

test('SSR oracle preserves authored button type when the semantic metadata only names its tag', () => {
  const markup = '<button id="control" data-vf-toggle-button type="button" aria-pressed="false">Toggle</button>';
  const toggle = { id: 'toggle-button', markup, semantics: { tag: 'BUTTON' } };
  assert.doesNotThrow(() => assertNativeControlSsrMarkup(markup, toggle));
  assert.throws(() => assertNativeControlSsrMarkup(markup.replace('type="button"', 'type="submit"'), toggle), /toggle-button SSR control/);
});
