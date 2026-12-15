import { ThemeScope } from '@vyrnforge/react';
import type { ComponentProps } from 'react';
import { Switch, type SwitchProps } from '@vyrnforge/react/switch';
import { checkIcon } from '@vyrnforge/icons/check';
import { closeIcon } from '@vyrnforge/icons/close';
import { moonIcon } from '@vyrnforge/icons/moon';
import { sunIcon } from '@vyrnforge/icons/sun';
import { Icon } from '@vyrnforge/react/icon';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import switchStudio from '../../../../../../../product/components/interactive-controls/switch/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, markup, snippet, iconImports, measurementSpecimen } from './helpers.tsx';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type SwitchConfig = Configuration & Required<Pick<SwitchProps, 'size' | 'variant' | 'color' | 'labelPlacement' | 'checked' | 'disabled' | 'readOnly' | 'loading' | 'required'>> & {
  label: string;
  visibleLabel: boolean;
  shape: NonNullable<SwitchProps['shape']> | 'theme';
  invalid: boolean;
  artwork: 'none' | 'check / close' | 'moon / sun' | 'state labels';
  artworkPlacement: 'thumb' | 'track';
  checkedLabel: string;
  uncheckedLabel: string;
  customGeometry: boolean;
  trackWidth: number;
  trackHeight: number;
  thumbSize: number;
  trackRadius: number;
  thumbRadius: number;
};

const switchGeometry = (config: SwitchConfig) => ({
  trackWidth: config.trackWidth + 'px',
  trackHeight: config.trackHeight + 'px',
  thumbSize: config.thumbSize + 'px',
  trackRadius: config.trackRadius + 'px',
  thumbRadius: config.thumbRadius + 'px',
});
const switchArtwork = (config: SwitchConfig): SwitchProps['thumbArtwork'] => config.artwork === 'check / close'
  ? { checked: <Icon icon={checkIcon} />, unchecked: <Icon icon={closeIcon} /> }
  : config.artwork === 'moon / sun'
    ? { checked: <Icon icon={moonIcon} />, unchecked: <Icon icon={sunIcon} /> } : undefined;
function SwitchPreview({ config: configuration, update, report }: PreviewProps) {
  const config = configuration as SwitchConfig;
  const name = label(config, 'Notifications');
  const artwork = switchArtwork(config);
  const control = <Switch
    {...(config.visibleLabel ? { label: name, labelPlacement: config.labelPlacement } : { 'aria-label': name })}
    checked={config.checked} onCheckedChange={next => { update('checked', next); report?.('onCheckedChange', { checked: next }); }}
    size={config.size} {...(config.shape === 'theme' ? {} : { shape: config.shape })}
    variant={config.variant} color={config.color}
    disabled={config.disabled} readOnly={config.readOnly} loading={config.loading} required={config.required}
    aria-invalid={config.invalid || undefined}
    {...(artwork && config.artworkPlacement === 'thumb' ? { thumbArtwork: artwork } : {})}
    {...(artwork && config.artworkPlacement === 'track' ? { trackArtwork: artwork } : {})}
    {...(config.artwork === 'state labels' ? { trackLabels: { checked: config.checkedLabel, unchecked: config.uncheckedLabel } } : {})}
  />;
  return measurementSpecimen(config.customGeometry ? <ThemeScope tokens={{ switch: switchGeometry(config) }}>{control}</ThemeScope> : control);
}
export const switchPlayground = {
  recipeUnit: 'component:switch',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  measurementZoom: 'fit',
  measurementControls: () => ['variant','size'],
  ...bindStudioConfiguration(resolveStudioConfiguration(switchStudio.configuration), {
    "labelPlacement": { available: (c: Configuration) => Boolean(c.visibleLabel), hideWhenUnavailable: true },
    "artworkPlacement": { available: (c: Configuration) => c.artwork === 'check / close' || c.artwork === 'moon / sun', hideWhenUnavailable: true },
    "checkedLabel": { available: (c: Configuration) => c.artwork === 'state labels', hideWhenUnavailable: true },
    "uncheckedLabel": { available: (c: Configuration) => c.artwork === 'state labels', hideWhenUnavailable: true },
    "trackWidth": { available: (c: Configuration) => Boolean(c.customGeometry), hideWhenUnavailable: true },
    "trackHeight": { available: (c: Configuration) => Boolean(c.customGeometry), hideWhenUnavailable: true },
    "thumbSize": { available: (c: Configuration) => Boolean(c.customGeometry), hideWhenUnavailable: true },
    "trackRadius": { available: (c: Configuration) => Boolean(c.customGeometry), hideWhenUnavailable: true },
    "thumbRadius": { available: (c: Configuration) => Boolean(c.customGeometry), hideWhenUnavailable: true },
  }),
  Preview: SwitchPreview,
  source(configuration: Configuration) {
    const config = configuration as SwitchConfig;
    const name = label(config, 'Notifications');
    const imports = [importLine('Switch', 'switch')];
    const props = [attribute(config.visibleLabel ? 'label' : 'aria-label', name),
      config.visibleLabel ? attribute('labelPlacement', config.labelPlacement, 'end') : '',
      // Studio selects a fixed nominal size; omission would inherit consumer scope.
      attribute('size', config.size), config.shape === 'theme' ? '' : attribute('shape', config.shape),
      attribute('variant', config.variant, 'filled'), attribute('color', config.color, 'accent'),
      flag('defaultChecked', config.checked), flag('disabled', config.disabled), flag('readOnly', config.readOnly),
      flag('loading', config.loading), flag('required', config.required), config.invalid ? 'aria-invalid="true"' : ''];
    if (config.artwork === 'state labels') {
      props.push('trackLabels={{ checked: ' + JSON.stringify(config.checkedLabel) + ', unchecked: ' + JSON.stringify(config.uncheckedLabel) + ' }}');
    } else if (config.artwork !== 'none') {
      const checked = config.artwork === 'check / close' ? 'check' : 'moon';
      const unchecked = config.artwork === 'check / close' ? 'close' : 'sun';
      imports.push(...iconImports(checked + 'Icon', checked), ...iconImports(unchecked + 'Icon', unchecked));
      props.push(config.artworkPlacement + 'Artwork={{ checked: <Icon icon={' + checked + 'Icon} />, unchecked: <Icon icon={' + unchecked + 'Icon} /> }}');
    }
    let jsx = markup('Switch', props);
    if (config.customGeometry) {
      imports.push("import { ThemeScope } from '@vyrnforge/react';");
      jsx = markup('ThemeScope', ['tokens={{ switch: ' + JSON.stringify(switchGeometry(config)) + ' }}'], jsx);
    }
    return snippet(imports, jsx);
  },
} satisfies StudioAdapter & { recipeUnit: string };
