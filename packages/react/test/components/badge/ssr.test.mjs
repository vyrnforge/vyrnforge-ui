import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Badge } from '@vyrnforge/react/badge';
import { Badge as RootBadge } from '@vyrnforge/react';

const target = (name) => createElement('button', { type: 'button', 'aria-label': name }, 'Inbox');

test('Badge SSR preserves wrapped native button and puts count only in visual indicator', () => {
  const html = renderToStaticMarkup(createElement(Badge, {
    badgeContent: 4, tone: 'accent', size: 'sm', id: 'mail', className: 'metadata',
  }, target('Inbox, 4 unread messages')));
  const elements = readSsrOpeningTags(html);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'SPAN', attributes: { id: 'mail' } }, 'Badge'), {
    'data-vf-badge-tone': 'accent', 'data-vf-badge-size': 'sm', class: 'metadata',
  }, 'Badge');
  assertSsrAttributes(requireSsrElement(elements, { tag: 'BUTTON' }, 'Badge target'), {
    type: 'button', 'aria-label': 'Inbox, 4 unread messages',
  }, 'Badge target');
  assertSsrAttributes(requireSsrElement(elements, { tag: 'SPAN', attributes: { 'data-vf-badge-indicator': true } }, 'Badge indicator'), {
    'aria-hidden': 'true', hidden: null,
  }, 'Badge indicator');
  assert.match(html, />Inbox<\/button>/);
  assert.match(html, />4<\/span>/);
  assert.doesNotMatch(html, /role="status"|aria-live=|tabindex=/i);
});

test('numeric maximum caps display; zero hides unless showZero; invisible hides only indicator', () => {
  const cap = renderToStaticMarkup(createElement(RootBadge, {
    badgeContent: 120, max: 99,
  }, target('Inbox, 120 unread messages')));
  assert.match(cap, /aria-hidden="true">99\+<\/span>/);
  assert.match(cap, /aria-label="Inbox, 120 unread messages"/);
  const zero = renderToStaticMarkup(createElement(Badge, {
    badgeContent: 0,
  }, target('Inbox, no unread messages')));
  assertSsrAttributes(requireSsrElement(readSsrOpeningTags(zero), { tag: 'SPAN', attributes: { 'data-vf-badge-indicator': true } }, 'zero indicator'), {
    'aria-hidden': 'true', hidden: true,
  }, 'zero indicator');
  const shown = renderToStaticMarkup(createElement(Badge, {
    badgeContent: 0, showZero: true,
  }, target('Inbox, zero unread messages')));
  assert.match(shown, /aria-hidden="true">0<\/span>/);
  const hidden = renderToStaticMarkup(createElement(Badge, {
    badgeContent: 7, invisible: true,
  }, target('Inbox, 7 unread messages')));
  assertSsrAttributes(requireSsrElement(readSsrOpeningTags(hidden), { tag: 'SPAN', attributes: { 'data-vf-badge-indicator': true } }, 'hidden indicator'), {
    'aria-hidden': 'true', hidden: true,
  }, 'hidden indicator');
  assert.match(hidden, /<button type="button"/);
});

test('dot has no accessible duplicate or implicit focus target', () => {
  const html = renderToStaticMarkup(createElement(Badge, {
    variant: 'dot', tone: 'danger', anchorOrigin: { vertical: 'bottom', horizontal: 'start' },
    overlap: 'circular',
  }, target('Notifications, new items')));
  const elements = readSsrOpeningTags(html);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'SPAN', attributes: { 'data-vf-badge-variant': 'dot' } }, 'Dot Badge'), {
    'data-vf-badge-vertical': 'bottom', 'data-vf-badge-horizontal': 'start', 'data-vf-badge-overlap': 'circular',
  }, 'Dot Badge');
  assertSsrAttributes(requireSsrElement(elements, { tag: 'SPAN', attributes: { 'data-vf-badge-indicator': true } }, 'Dot indicator'), {
    'aria-hidden': 'true', hidden: null,
  }, 'Dot indicator');
  assert.match(html, /<span\b[^>]*data-vf-badge-indicator[^>]*><\/span>/);
  assert.doesNotMatch(html, /role="img"|role="status"|aria-live=|tabindex=/i);
});

test('large indicator sizing is presentational and keeps the wrapped target intact', () => {
  const count = renderToStaticMarkup(createElement(Badge, {
    badgeContent: 42, size: 'lg',
  }, target('Inbox, 42 unread messages')));
  assert.match(count, /data-vf-badge-size="lg"/);
  assert.match(count, /aria-label="Inbox, 42 unread messages"/);
  const dot = renderToStaticMarkup(createElement(Badge, {
    variant: 'dot', size: 'lg',
  }, target('Notifications, new items')));
  assert.match(dot, /data-vf-badge-variant="dot"/);
  assert.match(dot, /data-vf-badge-size="lg"/);
  assert.match(dot, /aria-hidden="true"/);
});

test('logical positioning maps every authored side and alignment during SSR', () => {
  for (const vertical of ['top', 'bottom']) {
    for (const horizontal of ['start', 'end']) {
      const html = renderToStaticMarkup(createElement(Badge, {
        badgeContent: 'NEW', anchorOrigin: { vertical, horizontal }, overlap: 'rectangular',
      }, createElement('span', null, 'Item')));
      assert.match(html, new RegExp('data-vf-badge-vertical="' + vertical + '"'));
      assert.match(html, new RegExp('data-vf-badge-horizontal="' + horizontal + '"'));
      assert.match(html, /data-vf-badge-overlap="rectangular"/);
      assert.match(html, /aria-hidden="true">NEW<\/span>/);
    }
  }
});
