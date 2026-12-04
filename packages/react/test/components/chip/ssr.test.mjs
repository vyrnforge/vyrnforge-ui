import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Chip } from '@vyrnforge/react/chip';
import { Chip as RootChip } from '@vyrnforge/react';

test('static Chip has readable text and no synthetic interactive semantics', () => {
  const html = renderToStaticMarkup(h(RootChip, { tone: 'accent', size: 'sm', variant: 'outlined' }, 'Draft'));
  assert.match(html, /^<span\b/);
  assert.match(html, /data-vf-chip-tone="accent"/);
  assert.match(html, /data-vf-chip-label="">Draft<\/span>/);
  assert.doesNotMatch(html, /<button|aria-pressed|tabindex|aria-live/i);
});

test('selectable and removable actions are sibling native controls', () => {
  const html = renderToStaticMarkup(h(Chip, { selectable: true, selected: true, onRemove() {}, removeLabel: 'Remove Design' }, 'Design'));
  const buttons = readSsrOpeningTags(html).filter(({ tag }) => tag === 'BUTTON');
  assert.equal(buttons.length, 2);
  assertSsrAttributes(requireSsrElement(buttons, { attributes: { 'aria-pressed': 'true' } }, 'Select Chip'), {
    type: 'button', 'aria-label': null,
  }, 'Select Chip');
  assertSsrAttributes(requireSsrElement(buttons, { attributes: { 'aria-label': 'Remove Design' } }, 'Remove Chip'), {
    type: 'button', 'aria-pressed': null,
  }, 'Remove Chip');
  assert.match(html, /<\/button><button/);
  assert.doesNotMatch(html, /aria-live|role="listbox"/);
});

test('disabled selection and removal are both native disabled buttons', () => {
  const html = renderToStaticMarkup(h(Chip, { selectable: true, defaultSelected: true, disabled: true, onRemove() {}, removeLabel: 'Remove Draft' }, 'Draft'));
  const buttons = readSsrOpeningTags(html).filter(({ tag }) => tag === 'BUTTON');
  assert.equal(buttons.length, 2);
  assertSsrAttributes(requireSsrElement(buttons, { attributes: { 'aria-pressed': 'true' } }, 'Disabled select'), { disabled: true, type: 'button' }, 'Disabled select');
  assertSsrAttributes(requireSsrElement(buttons, { attributes: { 'aria-label': 'Remove Draft' } }, 'Disabled remove'), { disabled: true, type: 'button', 'aria-pressed': null }, 'Disabled remove');
});

test('wrap keeps the full accessible text and selection mark is decorative', () => {
  const html = renderToStaticMarkup(h(Chip, { selectable: true, wrap: true }, 'Long label that must remain available'));
  assert.match(html, /data-vf-chip-wrap=""/);
  assert.match(html, /aria-hidden="true">✓/);
  assert.match(html, /Long label that must remain available/);
});

test('link Chip renders a native anchor and sibling removal button', () => {
  const html = renderToStaticMarkup(h(Chip, { href: '/docs', target: '_blank', rel: 'noopener', onRemove() {}, removeLabel: 'Remove Docs' }, 'Docs'));
  const elements = readSsrOpeningTags(html);
  assertSsrAttributes(requireSsrElement(elements, { tag: 'A' }, 'Chip link'), {
    href: '/docs', target: '_blank', rel: 'noopener', 'aria-pressed': null,
  }, 'Chip link');
  assertSsrAttributes(requireSsrElement(elements, { tag: 'BUTTON', attributes: { 'aria-label': 'Remove Docs' } }, 'Remove link Chip'), {
    type: 'button', 'aria-pressed': null,
  }, 'Remove link Chip');
  assert.match(html, /<\/a><button/);
  assert.doesNotMatch(html, /aria-pressed/);
});
test('disabled link Chip cannot navigate and is not a tab stop', () => {
  const html = renderToStaticMarkup(h(Chip, { href: '/docs', disabled: true }, 'Docs'));
  assertSsrAttributes(requireSsrElement(readSsrOpeningTags(html), { attributes: { role: 'link' } }, 'Disabled link Chip'), {
    'aria-disabled': 'true', href: null, tabindex: null,
  }, 'Disabled link Chip');
  assert.doesNotMatch(html, /href=|tabindex=/i);
});


test('default removal artwork is decorative and custom removal artwork bypasses the circle', () => {
  const defaultHtml = renderToStaticMarkup(h(Chip, { onRemove() {}, removeLabel: 'Remove Draft' }, 'Draft'));
  assert.match(defaultHtml, /data-vf-icon-only=""/);
  assert.match(defaultHtml, /aria-hidden="true" data-vf-chip-default-remove=""><svg/);
  assert.match(defaultHtml, /<path\b[^>]*\sd="[^"]+"/);
  assert.match(defaultHtml, /focusable="false"/);
  const customHtml = renderToStaticMarkup(h(Chip, { onRemove() {}, removeLabel: 'Remove Draft', removeIcon: h('span', null, 'Custom') }, 'Draft'));
  assert.doesNotMatch(customHtml, /data-vf-chip-default-remove/);
  assert.match(customHtml, /Custom/);
});
