import { test, expect } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { List, ListItem } from '@vyrnforge/react/list';
import { List as RootList, ListItem as RootListItem } from '@vyrnforge/react';

test('List renders a native unordered list and native list items', () => {
  const markup = renderToStaticMarkup(h(List, {
    'aria-label': 'Team', variant: 'divided', id: 'staff', className: 'staff-list',
  }, h(ListItem, { leading: h('span', null, 'AC'),
    trailing: h('button', { type: 'button', 'aria-label': 'View Alex' }, 'View') },
    h('strong', null, 'Alex Chen'))));
  const elements = readSsrOpeningTags(markup);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'UL', attributes: { id: 'staff' } }, 'List'), {
    role: 'list', 'aria-label': 'Team', 'data-vf-list-variant': 'divided', class: 'staff-list',
  }, 'List');
  requireSsrElement(elements, { tag: 'LI' }, 'List item');
  expect(markup).toContain('data-vf-list-item-leading');
  expect(markup).toContain('data-vf-list-item-content');
  expect(markup).toContain('data-vf-list-item-trailing');
  expect(markup).toContain('aria-label="View Alex"');
  expect(markup).not.toMatch(/role="(listbox|option|menu|menuitem)"/);
  expect(markup).not.toMatch(/aria-selected|aria-activedescendant|tabindex=/i);
});

test('ordered List keeps semantic ol and native start', () => {
  const markup = renderToStaticMarkup(h(RootList, {
    as: 'ol', start: 4, marker: 'auto', size: 'sm', spacing: 'lg',
  }, h(RootListItem, { value: 6 }, 'Step A'), h(RootListItem, null, 'Step B')));
  const elements = readSsrOpeningTags(markup);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'OL' }, 'Ordered List'), {
    start: '4', 'data-vf-list-marker': 'auto', 'data-vf-list-spacing': 'lg',
  }, 'Ordered List');
  const items = elements.filter(({ tag }) => tag === 'LI');
  assert.equal(items.length, 2);
  assertSsrAttributes(items[0], { value: '6' }, 'First item');
  assertSsrAttributes(items[1], { value: null }, 'Second item');
});

test('structural rows do not turn into disabled, selected or focus-managed widgets', () => {
  const markup = renderToStaticMarkup(h(List, {
    variant: 'bordered',
  }, h(ListItem, {
    trailing: h('button', { disabled: true, type: 'button' }, 'Unavailable'),
  }, 'Archived report')));
  expect(markup).toContain('data-vf-list-variant="bordered"');
  expect(markup).toMatch(/<button disabled="" type="button">Unavailable<\/button>/);
  expect(markup).not.toMatch(/aria-busy=|aria-disabled=|aria-selected=|tabindex=/i);
});

test('SSR rendering is deterministic with custom native attrs and no generated IDs', () => {
  const element = h(List, { as: 'ul', dir: 'rtl', title: 'Items' },
    h(ListItem, { 'data-row-id': '1' }, 'عنصر'));
  const first = renderToStaticMarkup(element);
  const second = renderToStaticMarkup(element);
  expect(first).toBe(second);
  expect(first).toContain('dir="rtl"');
  expect(first).toContain('data-row-id="1"');
  assert.ok(readSsrOpeningTags(first).every(({ attributes }) => !attributes.has('id')), 'no generated IDs');
});

test('gutter, nested list indent and inset separator preserve native list semantics and SSR', () => {
  const tree = h(List, { variant: 'divided', gutter: 'none', indent: 'lg',
    dividerInset: 'gutter', 'aria-label': 'Deployment' },
    h(ListItem, null, 'Root', h(List, { marker: 'auto',
      indent: 'md', 'aria-label': 'Nested stages' }, h(ListItem, null, 'Stage 1'))),
    h(ListItem, null, 'Finish'));
  const first = renderToStaticMarkup(tree);
  const elements = readSsrOpeningTags(first);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'UL', attributes: { 'aria-label': 'Deployment' } }, 'Outer list'), {
    'data-vf-list-gutter': 'none', 'data-vf-list-indent': 'lg', 'data-vf-list-divider-inset': 'gutter',
  }, 'Outer list');
  assertSsrAttributes(requireSsrElement(elements, { tag: 'UL', attributes: { 'aria-label': 'Nested stages' } }, 'Nested list'), {
    'data-vf-list-indent': 'md', 'data-vf-list-marker': 'auto',
  }, 'Nested list');
  expect((first.match(/<ul\b/g) ?? [])).toHaveLength(2);
  expect((first.match(/<li\b/g) ?? [])).toHaveLength(3);
  expect(first).not.toMatch(/role="(tree|listbox|option)"|aria-selected|tabindex=/i);
});
