import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { colors, tokens, toneStyle, createTheme, renderThemeCss, tokenStyle } from '@vyrnforge/react';

test('React theme references are canonical Web tokens, not hardcoded light/dark colors', () => {
  const css = readFileSync(new URL('../../../../web/src/styles/tokens.css', import.meta.url), 'utf8');
  for (const token of Object.values(colors)) {
    assert.match(token, /^var\(--vf-color-[a-z-]+\)$/);
    assert.ok(css.includes(token.slice(4, -1) + ':'), 'public token must exist: ' + token);
  }
  assert.equal(colors.primary, colors.accent);
  assert.equal(colors.secondary, colors.muted);
  assert.equal(tokens.color.danger, colors.danger);
  assert.equal(tokens.space.md, 'var(--vf-space-md)');
  assert.equal(tokens.radius.control, 'var(--vf-control-radius)');
  assert.equal(tokens.space['2xs'], 'var(--vf-space-2xs)');
  assert.equal(tokens.fontSize['6xl'], 'var(--vf-font-size-6xl)');
  assert.equal(tokens.fontFamily.display, 'var(--vf-font-family-display)');
  assert.equal(colors.surfacePressed, 'var(--vf-color-surface-pressed)');
  assert.equal(colors.surfaceCanvas, 'var(--vf-color-surface-canvas)');
  assert.equal(colors.surfaceElevated, 'var(--vf-color-surface-elevated)');
  assert.equal(colors.disabledBorder, 'var(--vf-color-disabled-border)');

  // Every exposed React alias must resolve to an existing canonical Web runtime token.
  const publicVariables = new Set([...css.matchAll(/^\s+(--vf-[a-z0-9-]+):/gm)]
    .map((match) => match[1]));
  for (const [category, roles] of Object.entries(tokens)) {
    for (const [role, value] of Object.entries(roles)) {
      assert.match(value, /^var\(--vf-[a-z0-9-]+\)$/);
      if (category === 'color' || publicVariables.has(value.slice(4, -1))) continue;
      const theme = createTheme({ name: 'alias-audit', tokens: { [category]: { [role]: 'initial' } } });
      assert.equal(theme.variables[value.slice(4, -1)], 'initial');
    }
  }
  assert.deepEqual(toneStyle('danger', { fontWeight: 700 }),
    { color: 'var(--vf-color-danger-border)', fontWeight: 700 });
  assert.deepEqual(toneStyle('primary', { color: 'rebeccapurple' }), { color: 'rebeccapurple' });
  assert.equal(toneStyle(undefined), undefined);
});

test('React feedback aliases resolve canonical tokens', () => {
  assert.equal(colors.successForeground, 'var(--vf-color-success-foreground)');
  assert.equal(colors.warningBorder, 'var(--vf-color-warning-border)');
  assert.equal(colors.infoBackground, 'var(--vf-color-info-background)');
});

test('React theme authoring maps named token groups to shared CSS and validates unknown roles', () => {
  const theme = createTheme({ name: 'brand', appearance: 'dark', palette: { brand: { 600: '#123456' } },
    colors: { accent: '{brand.600}' }, tokens: { radius: { control: '12px' }, skeleton: { duration: '2s', color: '#555' }, progress: { size: '8px' }, textField: { labelFont: '600 1rem/1.5 sans-serif' }, loading: { spinnerColor: '#aaa' } } });
  const css = renderThemeCss(theme);
  for (const [variable, value] of [['--vf-color-accent-background', '#123456'], ['--vf-control-radius', '12px'], ['--vf-skeleton-duration', '2s'], ['--vf-progress-size', '8px'], ['--vf-text-field-label-font', '600 1rem/1.5 sans-serif'], ['--vf-loading-spinner-color', '#aaa']]) {
    assert.ok(css.includes(variable + ': ' + value + ';'));
  }
  const derived = createTheme({ name: 'brand-derived', base: theme, tokens: { radius: { surface: '1rem' } } });
  assert.equal(derived.variables['--vf-skeleton-duration'], '2s');
  assert.throws(() => createTheme({ name: 'bad', tokens: { skeleton: { secret: 'red' } } }), /Unknown React token/);
  assert.throws(() => createTheme({ name: 'bad', colors: { secret: 'red' } }), /Unknown React color/);
  assert.throws(() => createTheme({ name: 'bad', tokens: { skeleton: { color: 'red; color: blue' } } }), /safe CSS value/);
  assert.deepEqual(tokenStyle({ progress: { size: '8px' } }), { '--vf-progress-size': '8px' });
});

test('React token references cover the entire admitted public Web theme-authoring catalog', () => {
  const source = readFileSync(new URL('../../../../web/src/theme/defaults.generated.ts', import.meta.url), 'utf8');
  const canonical = JSON.parse(source.split('export const publicRuntimeTokens = ')[1].split(' as const;')[0]);
  const mapped = [...new Set(Object.values(tokens).flatMap(group => Object.values(group).map(value => value.slice(4, -1))))];
  assert.deepEqual(mapped.sort(), canonical.slice().sort());
});

test('Tooltip named theme tokens map to canonical CSS without raw consumer keys', () => {
  const tooltip = { background: '#1e3a8a', foreground: '#fff', radius: '8px', font: '400 14px/1.5 sans-serif', maxWidth: '14rem', offset: '6px', arrowSize: '5px' };
  const definition = createTheme({ name: 'tooltip-brand', tokens: { tooltip } });
  const css = renderThemeCss(definition);
  for (const [role, value] of Object.entries(tooltip)) {
    const variable = tokens.tooltip[role].slice(4, -1);
    assert.equal(definition.variables[variable], value);
    assert.ok(css.includes(variable + ': ' + value + ';'));
    assert.equal(tokenStyle({ tooltip })[variable], value);
  }
  assert.throws(() => createTheme({ name: 'invalid-tooltip', tokens: { tooltip: { unknown: 'red' } } }), /Unknown React token/);
});
