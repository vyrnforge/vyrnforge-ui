import { Kbd } from '@vyrnforge/react/kbd';
import type { TextVariant } from '@vyrnforge/react/text';
import {
  attribute,
  content,
  importLine,
  label,
  markup,
  measurementSpecimen,
  snippet,
  type Configuration,
  type PreviewProps,
} from '../../../../../tooling/studio/authoring.tsx';

type KbdConfig = Configuration & { label: string; variant: TextVariant | 'default' };

export default {
  studio: true,
  previewEvents: false,
  measurementZoom: '2',
  Preview({ config }: PreviewProps) {
    const c = config as KbdConfig;
    return measurementSpecimen(
      <Kbd {...(c.variant === 'default' ? {} : { variant: c.variant })}>{label(c, 'Ctrl')}</Kbd>,
    );
  },
  source(configuration: Configuration) {
    const c = configuration as KbdConfig;
    return snippet(
      [importLine('Kbd', 'kbd')],
      markup('Kbd', [attribute('variant', c.variant, 'default')], content(label(c, 'Ctrl'))),
    );
  },
};
