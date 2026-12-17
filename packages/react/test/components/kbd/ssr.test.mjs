import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Kbd } from '@vyrnforge/react/kbd';
import { Kbd as RootKbd } from '@vyrnforge/react';

test('Kbd root and subpath exports are identical', () => {
  assert.equal(Kbd, RootKbd);
});

test('Kbd retains native input-notation semantics without an interaction model', () => {
  const markup = renderToStaticMarkup(h(Kbd, {
    id: 'key', className: 'consumer-key', dir: 'ltr', title: 'Enter key',
  }, 'Enter'));
  const elements = readSsrOpeningTags(markup);
  assert.equal(elements.length, 1);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'KBD' }, 'Kbd'), {
    id: 'key', class: 'consumer-key', dir: 'ltr', title: 'Enter key', 'data-vf-kbd': true,
    role: null, tabindex: null, 'data-vf-text': null,
  }, 'Kbd');
  assert.match(markup, />Enter<\/kbd>$/);
});

test('Kbd can compose the canonical Text variant without becoming interactive', () => {
  const markup = renderToStaticMarkup(h(Kbd, { variant: 'body-sm' }, 'Shift'));
  const elements = readSsrOpeningTags(markup);
  assert.equal(elements.length, 1);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'KBD' }, 'Composed Kbd'), {
    'data-vf-kbd': true, 'data-vf-text': true, 'data-vf-text-variant': 'body-sm', variant: null,
    role: null, tabindex: null,
  }, 'Composed Kbd');
});

// Temporary negative diagnostic; never merge.
test('intentional runner-local evidence rejection', () => assert.fail('diagnostic failure'));
