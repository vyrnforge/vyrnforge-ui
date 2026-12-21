import { expect, it } from 'vitest';
import { defaultsFor, normalizeConfiguration, changeConfiguration } from '../../playground-config.mjs';
import { typographyRoles } from '@vyrnforge/core/typography';
import { resolveStudioAdapter } from '../../src/react/features/developer-studio/recipe-registry.ts';
import { compileFrameworkDocumentation } from '../../build-support/framework-documentation.mjs';

import { iconEntries } from '../../src/react/features/icons/catalog.ts';
import { makeIconPlayground } from '../../src/react/features/developer-studio/recipes/IconPlayground.tsx';
import { resolveStudioConfiguration } from '../../build-support/studio-configuration.mjs';
import iconStudio from '../../../../product/foundations/icon/docs/studio.json' with { type: 'json' };

const { studioPages } = compileFrameworkDocumentation('react');
const recipe = unit => resolveStudioAdapter(studioPages.find(page => page.current.unit === unit).current);
const textPlayground = recipe('component:text');
const codePlayground = recipe('component:code');
const kbdPlayground = recipe('component:kbd');
const iconPlayground = makeIconPlayground(iconEntries, resolveStudioConfiguration(iconStudio.configuration));

it('shares one typography role vocabulary and preserves optional inline Code semantics', () => {
  const text = textPlayground.fields.find(field => field.key === 'variant');
  const code = codePlayground.fields.find(field => field.key === 'variant');
  expect(text.options.map(option => option.value)).toEqual(typographyRoles);
  expect(code.visual).toBe(text.visual);
  expect(code.options.slice(1)).toEqual(text.options);
  expect(text.default).toBe('body-md');
  expect(code.default).toBe('default');
  const fields = codePlayground.fields;
  const initial = normalizeConfiguration(fields, defaultsFor(fields));
  expect(codePlayground.Preview({config:initial}).props.variant).toBeUndefined();
  expect(codePlayground.source(initial)).not.toContain('variant=');
  const styled = changeConfiguration(fields, initial, {variant:'body-lg'});
  expect(codePlayground.Preview({config:styled}).props.variant).toBe('body-lg');
  expect(codePlayground.source(styled)).toContain('variant="body-lg"');
  const block = changeConfiguration(fields, styled, {presentation:'block'});
  expect(block.variant).toBe('default');
  expect(code.available(block)).toBe(false);
  expect(codePlayground.source(block)).toContain('CodeBlock');
  expect(codePlayground.source(block)).not.toContain('variant=');
});

it('exposes the same optional roles on Kbd and omits default props in generated JSX', () => {
  const field = kbdPlayground.fields.find(field => field.key === 'variant');
  expect(field.options.slice(1).map(option => option.value)).toEqual(typographyRoles);
  const initial = defaultsFor(kbdPlayground.fields);
  expect(kbdPlayground.source(initial)).not.toContain('variant=');
  const styled = changeConfiguration(kbdPlayground.fields, initial, { variant: 'label-md' });
  expect(kbdPlayground.source(styled)).toContain('variant="label-md"');
});

it('shares canonical foreground roles while retaining contextual Text tone choices', () => {
  const text = textPlayground.fields.find(field => field.key === 'tone');
  const icon = iconPlayground.fields.find(field => field.key === 'tone');
  expect(text.options.filter(option => icon.options.some(common => common.value === option.value))).toEqual(icon.options);
  expect(text.options.map(option=>option.value)).toEqual(['inherit','text','muted','accent','danger','subtle','onAccent']);
  expect(text.editor).toBe('select');
  expect(icon.visual).toBe('text-tone');
  expect(text.default).toBe('inherit');
  const initial = normalizeConfiguration(textPlayground.fields, defaultsFor(textPlayground.fields));
  expect(textPlayground.Preview({config:initial}).props.tone).toBeUndefined();
  expect(textPlayground.source(initial)).not.toContain('tone=');
  expect(icon.default).toBe('accent');
  const config = normalizeConfiguration(iconPlayground.fields, {...defaultsFor(iconPlayground.fields),tone:'muted'});
  expect(iconPlayground.source(config)).toContain('tone="muted"');
});
