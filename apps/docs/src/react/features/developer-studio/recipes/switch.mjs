import { tokens, ThemeScope } from '@vyrnforge/react';
import { createElement as h } from 'react';
import { Switch } from '@vyrnforge/react/switch';
import { checkIcon } from '@vyrnforge/icons/check';
import { closeIcon } from '@vyrnforge/icons/close';
import { moonIcon } from '@vyrnforge/icons/moon';
import { sunIcon } from '@vyrnforge/icons/sun';
import { Icon } from '@vyrnforge/react/icon';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import switchStudio from '../../../../../../../product/components/interactive-controls/switch/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, markup, snippet, iconImports, measurementSpecimen } from './helpers.mjs';

const switchGeometry = config => ({
  trackWidth: config.trackWidth + 'px',
  trackHeight: config.trackHeight + 'px',
  thumbSize: config.thumbSize + 'px',
  trackRadius: config.trackRadius + 'px',
  thumbRadius: config.thumbRadius + 'px',
});
const switchArtwork = config => config.artwork === 'check / close'
  ? { checked: h(Icon, { icon: checkIcon }), unchecked: h(Icon, { icon: closeIcon }) }
  : config.artwork === 'moon / sun'
    ? { checked: h(Icon, { icon: moonIcon }), unchecked: h(Icon, { icon: sunIcon }) } : undefined;
function SwitchPreview({ config, update, report }) {
  const name = label(config, 'Notifications');
  const artwork = switchArtwork(config);
  const control = h(Switch, {
    ...(config.visibleLabel ? { label: name, labelPlacement: config.labelPlacement } : { 'aria-label': name }),
    checked: config.checked, onCheckedChange: next => { update('checked', next); report?.('onCheckedChange', { checked: next }); },
    size: config.size, shape: config.shape === 'theme' ? undefined : config.shape,
    variant: config.variant, color: config.color,
    disabled: config.disabled, readOnly: config.readOnly, loading: config.loading, required: config.required,
    'aria-invalid': config.invalid || undefined,
    ...(artwork && config.artworkPlacement === 'thumb' ? { thumbArtwork: artwork } : {}),
    ...(artwork && config.artworkPlacement === 'track' ? { trackArtwork: artwork } : {}),
    ...(config.artwork === 'state labels' ? { trackLabels: { checked: config.checkedLabel, unchecked: config.uncheckedLabel } } : {}),
  });
  return measurementSpecimen(config.customGeometry ? h(ThemeScope, { tokens: { switch: switchGeometry(config) } }, control) : control);
}
export const switchPlayground = {
  recipeUnit: 'component:switch',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  measurementZoom: 'fit',
  measurementControls: () => ['variant','size'],
  ...bindStudioConfiguration(resolveStudioConfiguration(switchStudio.configuration), {
    "labelPlacement": { available: c => c.visibleLabel, hideWhenUnavailable: true },
    "artworkPlacement": { available: c => c.artwork === 'check / close' || c.artwork === 'moon / sun', hideWhenUnavailable: true },
    "checkedLabel": { available: c => c.artwork === 'state labels', hideWhenUnavailable: true },
    "uncheckedLabel": { available: c => c.artwork === 'state labels', hideWhenUnavailable: true },
    "trackWidth": { available: c => c.customGeometry, hideWhenUnavailable: true },
    "trackHeight": { available: c => c.customGeometry, hideWhenUnavailable: true },
    "thumbSize": { available: c => c.customGeometry, hideWhenUnavailable: true },
    "trackRadius": { available: c => c.customGeometry, hideWhenUnavailable: true },
    "thumbRadius": { available: c => c.customGeometry, hideWhenUnavailable: true },
  }),
  Preview: SwitchPreview,
  source(config) {
    const name = label(config, 'Notifications');
    const imports = [importLine('Switch', 'switch')];
    const props = [attribute(config.visibleLabel ? 'label' : 'aria-label', name),
      config.visibleLabel ? attribute('labelPlacement', config.labelPlacement, 'end') : '',
      attribute('size', config.size, 'md'), config.shape === 'theme' ? '' : attribute('shape', config.shape),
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
};
