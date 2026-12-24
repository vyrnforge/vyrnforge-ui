import { expect, it } from 'vitest';
import { build } from 'esbuild';
import { iconEntries } from '../../src/react/features/icons/catalog.ts';
import { matchesIcon } from '../../src/react/features/icons/icon-search.ts';
import { resolveStudioAdapter } from '../../src/react/features/developer-studio/recipe-registry.ts';
import { createConfigurationState, reduceConfiguration } from '../../src/react/features/developer-studio/state/configuration.ts';
import { resolveStudioConfiguration } from '../../build-support/studio-configuration.mjs';
import iconStudio from '../../../../product/foundations/icon/studio/studio.json' with { type: 'json' };

const adapter = resolveStudioAdapter({
  unit: 'component:icon',
  recipeInput: iconEntries,
  configuration: resolveStudioConfiguration(iconStudio.configuration),
});

it('uses public catalog names and granular imports for every Icon choice', () => {
  const field = adapter.fields.find(field => field.key === 'icon');
  expect(field.options.map(option => option.value)).toEqual(iconEntries.map(entry => entry.name));
  const initial = createConfigurationState(adapter.fields);
  for (const entry of iconEntries) {
    const { config } = reduceConfiguration(adapter.fields, true, initial, { type: 'update', key: 'icon', value: entry.name });
    expect(adapter.source(config)).toContain("import { " + entry.exportName + " } from '@vyrnforge/icons/" + entry.name + "'");
  }
  for (const query of ['check circle', 'CHECK_circle', 'checkCircle', 'success']) {
    expect(matchesIcon('check-circle', query)).toBe(true);
  }
});

it('follows artwork until a custom or deliberately empty label is supplied', () => {
  const { fields } = adapter;
  let state = createConfigurationState(fields);
  const update = (key, value) => {
    state = reduceConfiguration(fields, true, state, { type: 'update', key, value });
  };
  update('icon', 'check-circle');
  expect(state.config.label).toBe('Check circle');
  update('label', 'Saved "items"');
  update('icon', 'heart');
  expect(state.config.label).toBe('Saved "items"');
  expect(adapter.source(state.config)).toContain('label={' + JSON.stringify(state.config.label) + '}');
  update('label', '');
  update('icon', 'eye-off');
  expect(adapter.source(state.config)).not.toContain('label=');
  state = reduceConfiguration(fields, true, state, { type: 'restore', values: {}, scenario: 'Default' });
  update('icon', 'heart');
  expect(state.config.label).toBe('Heart');
});

it('keeps the full artwork catalog out of the shared browser entry', async () => {
  const { metafile } = await build({
    entryPoints: ['apps/docs/src/react/app/hydrate.tsx'],
    bundle: true, write: false, metafile: true, platform: 'browser', jsx: 'automatic', format: 'esm',
    external: ['react', 'react-dom/*', '@vyrnforge/*'],
  });
  const imports = Object.values(metafile.outputs).flatMap(output => output.imports.map(item => item.path));
  expect(imports).toContain('@vyrnforge/react/icon');
  expect(imports).not.toContain('@vyrnforge/icons');
  expect(imports).not.toContain('@vyrnforge/icons/system-icons');
});
