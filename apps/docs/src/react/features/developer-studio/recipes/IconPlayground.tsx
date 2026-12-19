import { Icon } from '@vyrnforge/react/icon';
import { iconLabel } from '../../icons/icon-search.ts';
import { codeFor, type IconEntry } from '../../icons/icon-model.ts';
import type { Artwork } from '../../icons/artwork.ts';
import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter, StudioConfiguration } from '../model.ts';
import { measurementSpecimen } from './helpers.tsx';

export function makeIconPlayground(input: unknown, configuration?: StudioConfiguration): StudioAdapter {
  if (!configuration || !Array.isArray(input) || !input.length) {
    throw new Error('Missing icon catalog or Studio configuration');
  }
  const entries: readonly IconEntry[] = input;
  const catalog = new Map(entries.map(entry => [entry.name, entry]));
  const options = entries.map(({ name }) => ({ value: name, label: name }));
  const fields = configuration.fields.map(field => {
    if (field.key === 'icon') return { ...field, editor: 'icon' as const, options };
    if (field.key === 'label') return { ...field, suggestedLabel: { source: 'icon', format: iconLabel } };
    return field;
  });

  function selection(config: Configuration) {
    const entry = catalog.get(String(config.icon));
    if (!entry) throw new Error('Unknown icon ' + config.icon);
    const { size, shape, variant, tone } = config as Configuration & Artwork;
    return { entry, artwork: { size, shape, variant, tone }, label: String(config.label).trim() };
  }

  return {
    ...configuration,
    fields,
    studio: true,
    compactPresets: true,
    previewEvents: false,
    measurementZoom: '3',
    measurementControls: () => ['size'],
    Preview({ config }) {
      const { entry, artwork, label } = selection(config);
      return measurementSpecimen(<Icon icon={entry.definition} {...artwork} {...(label ? { label } : {})} />);
    },
    source(config) {
      const { entry, artwork, label } = selection(config);
      return codeFor(entry, artwork, label);
    },
  };
}
