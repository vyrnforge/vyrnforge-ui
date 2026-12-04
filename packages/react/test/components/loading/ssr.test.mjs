import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { requireSsrElement, assertSsrAttributes } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Loading, LoadingIndicator, LoadingPlaceholder, LoadingProgress, LoadingCustom } from '@vyrnforge/react/loading';
test('Loading React parts project the native Web hooks and preserve progress semantics without browser globals', () => {
  const html = renderToStaticMarkup(h(Loading, { size: 'sm', 'aria-busy': true },
    h(LoadingIndicator, { variant: 'dots' }),
    h(LoadingPlaceholder, { shape: 'line' }),
    h(LoadingProgress, { value: 48, max: 100, 'aria-label': 'Uploading' }),
    h(LoadingProgress, { 'aria-label': 'Preparing' }),
    h(LoadingCustom, { 'aria-hidden': true }, h('svg'))));
  const elements = readSsrOpeningTags(html);
  function check(tag, attributes, expected, label) {
    assertSsrAttributes(requireSsrElement(elements, { tag, attributes }, label), expected, label);
  }
  check('DIV', { 'data-vf-loading': true }, { 'data-vf-loading-size': 'sm', 'aria-busy': 'true' }, 'Loading root');
  check('SPAN', { 'data-vf-loading-indicator': true }, { 'aria-hidden': 'true', 'data-vf-loading-variant': 'dots' }, 'Loading indicator');
  check('DIV', { 'data-vf-loading-placeholder': true }, { 'aria-hidden': 'true', 'data-vf-loading-placeholder-shape': 'line' }, 'Loading placeholder');
  assert.equal(elements.filter(({ tag }) => tag === 'PROGRESS').length, 2);
  check('PROGRESS', { 'aria-label': 'Uploading' }, { 'data-vf-loading-progress': true, value: '48', max: '100' }, 'Determinate progress');
  check('PROGRESS', { 'aria-label': 'Preparing' }, { 'data-vf-loading-progress': true, value: null }, 'Indeterminate progress');
  check('DIV', { 'data-vf-loading-custom': true }, { 'aria-hidden': 'true' }, 'Loading custom');
});
