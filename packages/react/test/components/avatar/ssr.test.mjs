import { test } from 'vitest';
import assert from 'node:assert/strict';
import { assertSsrAttributes, requireSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Avatar } from '@vyrnforge/react/avatar';
import { Avatar as RootAvatar } from '@vyrnforge/react';

test('Avatar initials SSR uses native accessible image-like host with deterministic fallback', () => {
  const html = renderToStaticMarkup(createElement(Avatar, {
    id: 'ada', name: 'Ada Lovelace', className: 'person', size: 'sm',
  }));
  const elements = readSsrOpeningTags(html);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'SPAN', attributes: { 'data-vf-avatar': true } }, 'Avatar'), {
    id: 'ada', class: 'person', role: 'img', 'aria-label': 'Ada Lovelace', 'data-vf-avatar-size': 'sm', tabindex: null,
  }, 'Avatar');
  requireSsrElement(elements, { attributes: { 'data-vf-avatar-initials': true } }, 'Initials');
  assert.match(html, />AL<\/span>/);
  assert.doesNotMatch(html, /<img|tabindex=|src=/);
  assert.match(html, /id="ada"/);
});

test('Avatar SSR includes native decorative image and retains a visible initials fallback', () => {
  const html = renderToStaticMarkup(createElement(Avatar, {
    name: 'Alex Chen', src: '/alex.webp', initials: 'AC', size: 'lg',
    loading: 'lazy', decoding: 'async', srcSet: '/alex-2x.webp 2x', sizes: '48px',
  }));
  const elements = readSsrOpeningTags(html);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'SPAN', attributes: { 'data-vf-avatar': true } }, 'Avatar image host'), {
    role: 'img', 'aria-label': 'Alex Chen', 'data-vf-avatar-size': 'lg',
  }, 'Avatar image host');
  requireSsrElement(elements, { attributes: { 'data-vf-avatar-initials': true } }, 'Image fallback');
  assert.match(html, />AC<\/span>/);
  const images = readSsrOpeningTags(html).filter(({ tag }) => tag === 'IMG');
  assert.equal(images.length, 1);
  const { attributes } = images[0];
  assert.ok(attributes.has('data-vf-avatar-image'));
  assert.equal(attributes.get('alt'), '');
  assert.equal(attributes.get('loading'), 'lazy');
  assert.equal(attributes.get('decoding'), 'async');
  assert.equal(attributes.get('src'), '/alex.webp');
  assert.equal(attributes.get('srcset'), '/alex-2x.webp 2x');
  assert.equal(attributes.get('sizes'), '48px');
});

test('Avatar accessible identity does not double-announce image and initials', () => {
  const html = renderToStaticMarkup(createElement(RootAvatar, {
    name: 'Maria García', initials: 'MG', decorative: true,
  }));
  assertSsrAttributes(requireSsrElement(readSsrOpeningTags(html), { tag: 'SPAN', attributes: { 'data-vf-avatar': true } }, 'Decorative Avatar'), {
    'aria-hidden': 'true', role: null, 'aria-label': null,
  }, 'Decorative Avatar');
  assert.doesNotMatch(html, /role="img"|aria-label=/);
  assert.match(html, />MG<\/span>/);
});

test('Avatar handles names with one word and authored locale initials without inventing data', () => {
  const oneWord = renderToStaticMarkup(createElement(Avatar, { name: 'Ada' }));
  assert.match(oneWord, />A<\/span>/);
  const localized = renderToStaticMarkup(createElement(Avatar, { name: '李 小明', initials: '李明' }));
  assert.match(localized, />李明<\/span>/);
});

test('Avatar icon appearance uses one named host and decorative icon content', async () => {
  const { Avatar } = await import('@vyrnforge/react/avatar');
  const html = renderToStaticMarkup(createElement(Avatar, {
    name: 'Anonymous member', appearance: 'icon', shape: 'square',
    icon: createElement('svg', { viewBox: '0 0 24 24' }, createElement('circle', { cx: 12, cy: 12, r: 8 })),
  }));
  const elements = readSsrOpeningTags(html);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'SPAN', attributes: { 'data-vf-avatar': true } }, 'Icon Avatar'), {
    'data-vf-avatar-appearance': 'icon', 'data-vf-avatar-shape': 'square', role: 'img', 'aria-label': 'Anonymous member',
  }, 'Icon Avatar');
  requireSsrElement(elements, { attributes: { 'data-vf-avatar-icon': true } }, 'Avatar icon');
  assert.doesNotMatch(html, /data-vf-avatar-image|data-vf-avatar-initials/);
});

test('Avatar can use a supplied icon as the fallback under a native image', () => {
  const html = renderToStaticMarkup(createElement(Avatar, {
    name: 'Alex Chen', src: '/alex.webp', fallback: 'icon',
    icon: createElement('svg', { viewBox: '0 0 24 24' }),
  }));
  assert.match(html, /<img[^>]*alt=""/);
  assert.match(html, /data-vf-avatar-icon=""/);
  assert.doesNotMatch(html, /data-vf-avatar-initials/);
  const letter = renderToStaticMarkup(createElement(Avatar, {
    name: 'Alex Chen', src: '/alex.webp', fallback: 'icon',
  }));
  assert.match(letter, /data-vf-avatar-initials=""/);
});

test('AvatarGroup SSR has a labeled native list, size inheritance and localized surplus', async () => {
  const { AvatarGroup } = await import('@vyrnforge/react/avatar');
  const html = renderToStaticMarkup(createElement(AvatarGroup, {
    id: 'reviewers', label: 'Review team', limit: 2, total: 7,
    size: 'lg', shape: 'square', spacing: 'md',
    formatOverflow: (count) => count + ' more reviewers',
  }, [
    createElement(Avatar, { key: 'ada', name: 'Ada Lovelace' }),
    createElement(Avatar, { key: 'alex', name: 'Alex Chen', size: 'sm' }),
    createElement(Avatar, { key: 'maria', name: 'Maria García' }),
  ]));
  assertSsrAttributes(requireSsrElement(readSsrOpeningTags(html), { tag: 'UL', attributes: { id: 'reviewers' } }, 'AvatarGroup'), {
    role: 'list', 'aria-label': 'Review team', 'data-vf-avatar-group-spacing': 'md',
  }, 'AvatarGroup');
  assert.equal((html.match(/<li\b/g) ?? []).length, 3);
  const avatars = readSsrOpeningTags(html).filter(({ attributes }) => attributes.has('data-vf-avatar') && attributes.has('aria-label'));
  const ada = avatars.find(({ attributes }) => attributes.get('aria-label') === 'Ada Lovelace');
  const alex = avatars.find(({ attributes }) => attributes.get('aria-label') === 'Alex Chen');
  assert.ok(ada && alex, 'both visible members must be rendered');
  assert.equal(ada.attributes.get('data-vf-avatar-size'), 'lg');
  assert.equal(alex.attributes.get('data-vf-avatar-size'), 'sm');
  for (const member of [ada, alex]) assert.equal(member.attributes.get('data-vf-avatar-shape'), 'square');
  assert.doesNotMatch(html, /aria-label="Maria García"/);
  assert.match(html, /data-vf-avatar-overflow=""/);
  assert.match(html, /aria-label="5 more reviewers"/);
  assert.match(html, />\+5<\/span>/);
});

test('AvatarGroup truncation clamps counts, avoids unknown labels and supports no visible members', async () => {
  const { AvatarGroup } = await import('@vyrnforge/react/avatar');
  const children = [
    createElement(Avatar, { key: 'one', name: 'Ada Lovelace' }),
    createElement(Avatar, { key: 'two', name: 'Alex Chen' }),
  ];
  const html = renderToStaticMarkup(createElement(AvatarGroup, {
    label: 'Contributors', limit: 0, total: 1,
  }, children));
  assert.equal((html.match(/<li\b/g) ?? []).length, 1);
  assert.match(html, /aria-label="\+2"/);
  assert.match(html, />\+2<\/span>/);
  assert.doesNotMatch(html, /aria-label="Ada Lovelace"/);
  const full = renderToStaticMarkup(createElement(AvatarGroup, {
    label: 'Contributors', total: 2,
  }, children));
  assert.equal((full.match(/<li\b/g) ?? []).length, 2);
  assert.doesNotMatch(full, /data-vf-avatar-overflow/);
});
