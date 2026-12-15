import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderRuntimeTokens, renderThemeAuthoringData } from './render.mjs';
import { componentThemeTokens, darkThemeOverrides, runtimeTokenCompilation, runtimeTokenDefaults } from './source.mjs';

test('preserves current light, dark, and system runtime output semantics', () => {
  const css = renderRuntimeTokens();

  const declarations = (block, label) => {
    assert.ok(block, label + ' must exist');
    const entries = [...block.matchAll(/^\s*(--vf-[a-z0-9-]+): (.*);$/gm)].map(([, name, value]) => [name, value]);
    assert.equal(new Set(entries.map(([name]) => name)).size, entries.length, label + ' must not duplicate tokens');
    return Object.fromEntries(entries);
  };
  const light = declarations(css.match(/:root,\n  \[data-vf-theme="light"\] \{\n    color-scheme: light;\n([\s\S]*?)\n  \}/)?.[1], 'light');
  const dark = declarations(css.match(/\[data-vf-theme="dark"\] \{\n    color-scheme: dark;\n([\s\S]*?)\n  \}/)?.[1], 'dark');
  const systemLight = declarations(css.match(/\[data-vf-theme="system"\] \{\n    color-scheme: light;\n([\s\S]*?)\n  \}/)?.[1], 'system light');
  const systemDark = declarations(css.match(/@media \(prefers-color-scheme: dark\) \{\n    \[data-vf-theme="system"\] \{\n      color-scheme: dark;\n([\s\S]*?)\n    \}/)?.[1], 'system dark');
  assert.deepEqual(light, runtimeTokenDefaults);
  assert.deepEqual(dark, darkThemeOverrides);
  assert.deepEqual(systemDark, darkThemeOverrides);
  assert.deepEqual(systemLight, Object.fromEntries(Object.keys(darkThemeOverrides).map((name) => [name, runtimeTokenDefaults[name]])));
  // Keep the previously explicit default-role regression witnesses scoped.
  assert.equal(light['--vf-color-accent-background'], '#175e95');
  assert.equal(light['--vf-color-border-required'], '#56677b');
  assert.equal(light['--vf-font-family-display'], 'var(--vf-font-family-sans)');
  assert.equal(dark['--vf-color-accent-background'], '#82c8fa');
  assert.equal(dark['--vf-color-border-required'], '#a4b4c9');
  assert.equal(light['--vf-color-surface-canvas'], '#f2f5fa');
  assert.equal(dark['--vf-color-surface-canvas'], '#0b1018');
  assert.equal(dark['--vf-color-surface-elevated'], '#1c2838');
});

test('runtime CSS aliases preserve a validated authoring relationship', () => {
  assert.equal(runtimeTokenCompilation.values['--vf-font-family-display'], runtimeTokenCompilation.values['--vf-font-family-sans']);
  assert.equal(runtimeTokenCompilation.cssValues['--vf-font-family-display'], 'var(--vf-font-family-sans)');
  assert.equal(runtimeTokenCompilation.values['--vf-control-font-weight'], runtimeTokenCompilation.values['--vf-font-weight-semibold']);
  assert.equal(runtimeTokenCompilation.cssValues['--vf-control-font-weight'], 'var(--vf-font-weight-semibold)');
});

test('both tracked generated artifacts match canonical rendering and authoring data has exact roles', () => {
  const css = readFileSync(new URL('../../packages/web/src/styles/tokens.css', import.meta.url), 'utf8');
  const generated = readFileSync(new URL('../../packages/web/src/theme/defaults.generated.ts', import.meta.url), 'utf8');
  assert.equal(css, renderRuntimeTokens(), 'tracked runtime CSS must not drift');
  assert.equal(generated, renderThemeAuthoringData(), 'theme authoring defaults must not drift');
  const data = (name) => {
    const match = generated.match(new RegExp('export const ' + name + ' = ([\\s\\S]*?) as const;'));
    assert.ok(match, 'missing generated ' + name);
    return JSON.parse(match[1]);
  };
  const roles = Object.keys(darkThemeOverrides);
  assert.deepEqual(data('themeDefaults'), {
    light: Object.fromEntries(roles.map((name) => [name, runtimeTokenDefaults[name]])),
    dark: darkThemeOverrides,
  });
  assert.deepEqual(data('themeableColorRoles'), roles.map((name) => name.slice('--vf-color-'.length)));
  assert.deepEqual(data('publicRuntimeTokens'), [...Object.keys(runtimeTokenDefaults), ...componentThemeTokens]);
  assert.deepEqual(data('runtimeTokenAliases'), Object.fromEntries(Object.entries(runtimeTokenDefaults)
    .flatMap(([name, value]) => {
      const match = /^var\((--vf-[a-z0-9-]+)\)$/.exec(value);
      return match ? [[name, match[1]]] : [];
    })));
});

test('default surfaces, actions and feedback colors have accessible contrast in both appearances', () => {
  function luminance(hex) {
    const channels = hex.slice(1).match(/../g).map((channel) => parseInt(channel, 16) / 255)
      .map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  }
  function contrast(a, b) {
    const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (values[0] + 0.05) / (values[1] + 0.05);
  }
  for (const theme of [runtimeTokenDefaults, { ...runtimeTokenDefaults, ...darkThemeOverrides }]) {
    for (const surface of ['surface', 'surface-subtle', 'surface-canvas', 'surface-elevated', 'surface-hover', 'surface-pressed', 'accent-subtle', 'accent-subtle-hover']) {
      for (const role of ['text', 'text-muted', 'text-subtle', 'accent-background', 'accent-background-hover']) {
        assert.ok(contrast(theme['--vf-color-' + role], theme['--vf-color-' + surface]) >= 4.5, role + ' on ' + surface);
      }
      for (const role of ['border-required', 'focus-ring']) {
        assert.ok(contrast(theme['--vf-color-' + role], theme['--vf-color-' + surface]) >= 3, role + ' on ' + surface);
      }
    }
    for (const state of ['accent-background', 'accent-background-hover', 'accent-background-pressed']) {
      assert.ok(contrast(theme['--vf-color-accent-foreground'], theme['--vf-color-' + state]) >= 4.5, state + ' text contrast');
    }
    for (const tone of ['danger', 'success', 'warning', 'info']) {
      const prefix = '--vf-color-' + tone;
      const foreground = theme[prefix + '-foreground'];
      const background = theme[prefix + '-background'];
      const border = theme[prefix + '-border'];
      for (const surface of [background, theme['--vf-color-surface']]) {
        assert.ok(contrast(foreground, surface) >= 4.5, tone + ' text contrast');
        assert.ok(contrast(border, surface) >= 3, tone + ' boundary contrast');
      }
    }
  }
});
