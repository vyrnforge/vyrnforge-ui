import { Icon, type IconDefinition } from '@vyrnforge/react/icon';
import { measurementSpecimen, type Configuration, type PreviewProps } from '../../../../tooling/studio/authoring.tsx';
import { codeFor, type Artwork } from './source.ts';

type IconEntry = { name: string; exportName: string; definition: IconDefinition };

function iconLabel(name: string) {
  return name.charAt(0).toUpperCase() + name.slice(1).replaceAll('-', ' ');
}

export default function makeIconPlayground(input: unknown, configuration?: { fields: readonly { key: string }[] }) {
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
    Preview({ config }: PreviewProps) {
      const { entry, artwork, label } = selection(config);
      return measurementSpecimen(<Icon icon={entry.definition} {...artwork} {...(label ? { label } : {})} />);
    },
    source(config: Configuration) {
      const { entry, artwork, label } = selection(config);
      return codeFor(entry, artwork, label);
    },
  };
}
