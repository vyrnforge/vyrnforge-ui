import { expect, it } from 'vitest';
import { defaultsFor, normalizeConfiguration, changeConfiguration } from '../../playground-config.mjs';
import { textPlayground, codePlayground, iconPlayground } from '../../src/react/features/developer-studio/recipes/index.ts';

it('shares one typography role vocabulary and preserves optional inline Code semantics', () => {
  const text = textPlayground.fields.find(field => field.key === 'variant');
  const code = codePlayground.fields.find(field => field.key === 'variant');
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

it('reuses the same text tone editor and canonical foreground roles for monochrome artwork', () => {
  const text = textPlayground.fields.find(field => field.key === 'tone');
  const icon = iconPlayground.fields.find(field => field.key === 'tone');
  expect(icon.options).toEqual(text.options);
  expect(icon.visual).toBe('text-tone');
  expect(text.default).toBe('text');
  expect(icon.default).toBe('accent');
  const config = normalizeConfiguration(iconPlayground.fields, {...defaultsFor(iconPlayground.fields),tone:'muted'});
  expect(iconPlayground.source(config)).toContain('tone="muted"');
});
