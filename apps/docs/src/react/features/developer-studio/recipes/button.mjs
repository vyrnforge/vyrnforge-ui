import { createElement as h, useState } from 'react';
import { Button, Fab } from '@vyrnforge/react/button';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { Icon } from '@vyrnforge/react/icon';
import { Flow, Float } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import buttonStudio from '../../../../../../../product/components/interactive-controls/button/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, content, markup, snippet, iconImports, measurementSpecimen } from './helpers.mjs';

function buttonProps(config) {
  return { type: 'button', variant: config.variant, ...(config.size === 'inherit' ? {} : { size: config.size }), disabled: config.disabled, loading: config.loading,
    ...(config.artwork === 'icon only' ? { iconOnly: true, 'aria-label': label(config, 'Save changes') } : {}) };
}

function ButtonPreview({ config, report }) {
  const [count, setCount] = useState(0);
  const activate = () => { setCount(n => n + 1); report?.('onClick', { presentation: config.presentation }); };
  if (config.presentation === 'fab') {
    const name = label(config, 'Save bookmark');
    const action = h(Fab, { ...(config.size === 'inherit' ? {} : { size: config.size }), variant: config.fabVariant,
      shape: config.shape, tone: config.tone, extended: config.extended, loading: config.loading,
      disabled: config.disabled, 'aria-label': config.extended ? undefined : name,
      onClick: activate },
      config.trailing && config.extended ? name : null, h(Icon, { icon: bookmarkIcon }),
      !config.trailing && config.extended ? name : null);
    return h(Flow, { gap: 'sm', align: 'center', style: { inlineSize: '100%', minInlineSize: 0 } },
      config.placement === 'inline' ? measurementSpecimen(action) : h('div', { style: { position: 'relative', minBlockSize: '12rem', inlineSize: '100%', border: '1px solid currentColor' } },
        h(Float, { placement: config.placement, blockOffset: config.offset, inlineOffset: config.offset }, measurementSpecimen(action))),
      h(Text, { role: 'status', variant: 'body-sm', className: 'vf-docs-playground-feedback' }, count ? 'Activations: ' + count : ''));
  }
  return h(Flow, { align: 'center', gap: 'sm', className: 'vf-docs-button-specimen' },
    measurementSpecimen(h(Button, { ...buttonProps(config), onClick: activate },
      config.artwork !== 'none' ? h(Icon, { icon: bookmarkIcon }) : null,
      config.artwork !== 'icon only' ? label(config, 'Save changes') : null)),
    h(Text, { role: 'status', variant: 'body-sm', className: 'vf-docs-playground-feedback' }, count ? 'Activations: ' + count : ''));
}
const buttonIconPreset = buttonStudio.configuration.presets.find(preset => preset.label === 'With icon');
export const buttonPlayground = {
  recipeUnit: 'component:button',
  studio: true,
  measurementPreset: buttonIconPreset,
  measurementZoom: '2',
  measurementControls: config => [config.presentation==='fab'?'fabVariant':'variant','size'],
  measurementToggles: config => config.presentation==='fab'?[]:[{key:'artwork',on:'icon',off:'none',label:'Icon',accessibleLabel:'Measurement inline icon'}],
  ...bindStudioConfiguration(resolveStudioConfiguration(buttonStudio.configuration), {
    "shape": { hideWhenUnavailable: true, available: c => c.presentation === 'fab' },
    "tone": { hideWhenUnavailable: true, available: c => c.presentation === 'fab' },
    "extended": { hideWhenUnavailable: true, available: c => c.presentation === 'fab' },
    "trailing": { hideWhenUnavailable: true, available: c => c.presentation === 'fab' && c.extended },
    "placement": { hideWhenUnavailable: true, available: c => c.presentation === 'fab' },
    "offset": { hideWhenUnavailable: true, available: c => c.presentation === 'fab' && c.placement !== 'inline' },
    "variant": { hideWhenUnavailable: true, available: c => c.presentation === 'button' },
    "fabVariant": { hideWhenUnavailable: true, available: c => c.presentation === 'fab' },
    "artwork": { hideWhenUnavailable: true, available: c => c.presentation === 'button' },
  }),
  Preview: ButtonPreview,
  source(config) {
    if (config.presentation === 'fab') {
      const name = label(config, 'Save bookmark');
      const artwork = '<Icon icon={bookmarkIcon} />';
      const children = config.extended ? (config.trailing ? content(name) + '\n' + artwork : artwork + '\n' + content(name)) : artwork;
      const action = markup('Fab', [attribute('size', config.size, 'inherit'),
        attribute('variant', config.fabVariant, 'primary'),
        attribute('shape', config.shape, 'rounded'), attribute('tone', config.tone, 'accent'),
        flag('extended', config.extended), flag('disabled', config.disabled), flag('loading', config.loading),
        config.extended ? '' : attribute('aria-label', name)], children);
      const imports = [importLine('Fab', 'button'), ...iconImports('bookmarkIcon', 'bookmark')];
      if (config.placement === 'inline') return snippet(imports, action);
      return snippet([...imports, importLine('Float', 'layout')],
        markup('div', ['style={{ position: "relative", minHeight: "12rem" }}'],
          markup('Float', [attribute('placement', config.placement, 'bottom-end'),
            attribute('blockOffset', config.offset, '1rem'), attribute('inlineOffset', config.offset, '1rem')], action)));
    }
    const props = buttonProps(config);
    return snippet([importLine('Button', 'button'),
      ...(config.artwork !== 'none' ? iconImports('bookmarkIcon', 'bookmark') : [])],
    markup('Button', ['type="button"', attribute('variant', props.variant, 'primary'),
      attribute('size', props.size, undefined), flag('disabled', props.disabled), flag('loading', props.loading),
      flag('iconOnly', props.iconOnly), props.iconOnly ? attribute('aria-label', props['aria-label']) : ''],
    [config.artwork !== 'none' ? '<Icon icon={bookmarkIcon} />' : '',
      props.iconOnly ? '' : content(label(config, 'Save changes'))].filter(Boolean).join('\n')));
  },
};
