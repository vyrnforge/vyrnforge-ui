import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeScope, Text, SvgIcon, tokens } from '@vyrnforge/react';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';

test('ThemeScope is a native SSR-safe theme boundary with local semantic token overrides', () => {
  const scope = renderToStaticMarkup(createElement(ThemeScope, {
    as: 'section',
    theme: 'dark',
    id: 'preview',
    colors: { primary: 'rebeccapurple', danger: '#d10', onAccent: '#fff' },
    style: { padding: tokens.space.md },
  }, createElement(Text, { as: 'p', tone: 'secondary' }, 'Theme-aware')));
  const elements = readSsrOpeningTags(scope);
  assert.deepEqual(elements.map(({ tag }) => tag), ['SECTION', 'P']);
  const host = requireSsrElement(elements, { tag: 'SECTION', attributes: { id: 'preview' } }, 'ThemeScope');
  assertSsrAttributes(host, { 'data-vf-theme': 'dark' }, 'ThemeScope');
  for (const declaration of ['--vf-color-accent-background:rebeccapurple', '--vf-color-danger-border:#d10', '--vf-color-accent-foreground:#fff', 'padding:var(--vf-space-md)']) {
    assert.ok(host.attributes.get('style')?.split(';').includes(declaration), declaration);
  }
  assertSsrAttributes(elements[1], { style: 'color:var(--vf-color-text-muted)' }, 'Theme-aware Text');

  const brand = renderToStaticMarkup(createElement(ThemeScope, { theme: 'acme' }, 'Brand'));
  assert.match(brand, /data-vf-theme="acme"/);
  const inherited = renderToStaticMarkup(createElement(ThemeScope, null, 'Inherit'));
  assert.doesNotMatch(inherited, /data-vf-theme=/);
});

test('Semantic tones preserve native Text and Icon behavior including explicit style overrides', () => {
  const styled = renderToStaticMarkup(createElement(Text,
    { as: 'strong', tone: 'accent', style: { fontWeight: 600 } }, 'Highlight'));
  assert.match(styled, /^<strong/);
  assert.match(styled, /color:var\(--vf-color-accent-background\)/);
  assert.match(styled, /font-weight:600/);
  const svg = renderToStaticMarkup(createElement(SvgIcon, { label: 'Alert', tone: 'danger' },
    createElement('path', { d: 'M12 2L22 22H2Z', stroke: 'currentColor' })));
  assert.match(svg, /aria-label="Alert"/);
  assert.match(svg, /color:var\(--vf-color-danger-border\)/);
  assert.match(svg, /<path/);
});

test('ThemeScope maps React motion roles to canonical Web CSS without a new token catalog', () => {
  const motion = {
    controlDuration: '80ms', entranceDuration: '480ms', standardEasing: 'linear',
    loadingSpinDuration: '900ms', loadingShimmerDuration: '1800ms', loadingEasing: 'ease',
  };
  const html = renderToStaticMarkup(createElement(ThemeScope, { motion }, 'Motion'));
  for (const [role, value] of Object.entries(motion)) {
    assert.ok(html.includes(tokens.motion[role].slice(4, -1) + ':' + value));
  }
  assert.doesNotMatch(html, / motion=|<style|<script/);
  const empty = renderToStaticMarkup(createElement(ThemeScope, { motion: { unsupported: 'x' } }, 'Ignore'));
  assert.doesNotMatch(empty, /unsupported|undefined|--vf-/);
});

test('feedback aliases permit a local SSR override', () => {
  const html = renderToStaticMarkup(createElement(ThemeScope, {
    colors: { successForeground: '#166534', warningBorder: '#b45309', infoBackground: '#f0f9ff' },
  }, 'Feedback'));
  assert.match(html, /--vf-color-success-foreground:#166534/);
  assert.match(html, /--vf-color-warning-border:#b45309/);
  assert.match(html, /--vf-color-info-background:#f0f9ff/);
});

test('named token overrides serialize on ThemeScope', () => {
  const scoped = renderToStaticMarkup(createElement(ThemeScope, { tokens: { skeleton: { duration: '2s' }, space: { md: '12px' } } }, 'Scope'));
  assert.match(scoped, /--vf-skeleton-duration:2s/);
  assert.match(scoped, /--vf-space-md:12px/);
});

test('Tooltip named theme tokens serialize on the native scope', () => {
  const tooltip = { background: '#1e3a8a', foreground: '#fff', radius: '8px', font: '400 14px/1.5 sans-serif', maxWidth: '14rem', offset: '6px', arrowSize: '5px' };
  const scope = renderToStaticMarkup(createElement(ThemeScope, { tokens: { tooltip } }, 'Help'));
  const host = requireSsrElement(readSsrOpeningTags(scope), { tag: 'DIV' }, 'Tooltip ThemeScope');
  for (const [role, value] of Object.entries(tooltip)) {
    const variable = tokens.tooltip[role].slice(4, -1);
    assert.ok(host.attributes.get('style')?.split(';').includes(variable + ':' + value), variable);
  }
});
