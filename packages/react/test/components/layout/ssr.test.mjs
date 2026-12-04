import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Flow as RootFlow, AutoGrid as RootAutoGrid } from '@vyrnforge/react';

test('public React layout entrypoints expose the same two components', () => {
  assert.equal(Flow, RootFlow);
  assert.equal(AutoGrid, RootAutoGrid);
});

test('Flow maps straightforward props to canonical Web CSS hooks on the requested semantic host', () => {
  const html = renderToStaticMarkup(h(Flow, {
    as: 'nav', direction: 'inline', wrap: 'wrap', gap: 'sm', align: 'center',
    justify: 'space-between', id: 'actions', className: 'consumer-actions',
    dir: 'rtl', 'aria-label': 'Actions',
  }, h('button', { type: 'button' }, 'Save'), h('button', { type: 'button' }, 'Cancel')));
  const elements = readSsrOpeningTags(html);
  assert.deepEqual(elements.map(({ tag }) => tag), ['NAV', 'BUTTON', 'BUTTON']);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'NAV', attributes: { id: 'actions' } }, 'Flow'), {
    'data-vf-flow': true, 'data-vf-flow-direction': 'inline', 'data-vf-flow-wrap': 'wrap',
    'data-vf-flow-gap': 'sm', 'data-vf-flow-align': 'center', 'data-vf-flow-justify': 'space-between',
    dir: 'rtl', 'aria-label': 'Actions', class: 'consumer-actions', role: null,
    gap: null, wrap: null, align: null, justify: null,
  }, 'Flow');
  assert.match(html, /<button\b[^>]*>Save<\/button><button\b[^>]*>Cancel<\/button>/, 'both native actions remain in authored order');
});

test('Flow defaults to a semantic div with block direction but does not manufacture state', () => {
  const html = renderToStaticMarkup(h(Flow, { id: 'vertical' },
    h('label', { htmlFor: 'email' }, 'Email'), h('input', { id: 'email' })));
  assert.match(html, /^<div /);
  assert.match(html, /data-vf-flow-direction="block"/);
  assert.doesNotMatch(html, /aria-|role=|tabindex=/);
  assert.match(html, /<label\b[^>]*for="email"[^>]*>Email<\/label><input\b[^>]*id="email"[^>]*>/);
});

test('AutoGrid exposes native list semantics, gap, and a consumer-selectable minimum track size', () => {
  const html = renderToStaticMarkup(h(AutoGrid, {
    as: 'ul', gap: 'lg', minItemSize: '12rem', style: { margin: 0, color: 'red' },
    className: 'settings-list', 'aria-label': 'Settings',
  }, h('li', null, 'Settings'), h('li', null, 'Notifications')));
  const elements = readSsrOpeningTags(html);
  assert.deepEqual(elements.map(({ tag }) => tag), ['UL', 'LI', 'LI']);
  const grid = requireSsrElement(elements, { tag: 'UL' }, 'AutoGrid');
  assertSsrAttributes(grid, {
    'data-vf-auto-grid': true, 'data-vf-auto-grid-gap': 'lg', class: 'settings-list',
    'aria-label': 'Settings', minitemsize: null, gap: null,
  }, 'AutoGrid');
  for (const declaration of ['--vf-auto-grid-min-item-size:12rem', 'margin:0', 'color:red']) {
    assert.ok(grid.attributes.get('style')?.split(';').includes(declaration), declaration);
  }
  assert.match(html, /<li\b[^>]*>Settings<\/li><li\b[^>]*>Notifications<\/li>/);
});

test('AutoGrid without minItemSize does not impose inline geometry or extra DOM', () => {
  const html = renderToStaticMarkup(h(AutoGrid, { as: 'section', 'aria-label': 'Cards' },
    h('article', null, 'One')));
  const elements = readSsrOpeningTags(html);
  assert.deepEqual(elements.map(({ tag }) => tag), ['SECTION', 'ARTICLE']);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'SECTION' }, 'Default AutoGrid'), {
    'data-vf-auto-grid': true, 'aria-label': 'Cards', style: null,
  }, 'Default AutoGrid');
});
