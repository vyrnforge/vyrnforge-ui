import { createElement as h, useState } from 'react';
import { Button, Fab } from '@vyrnforge/react/button';
import { ToggleButton } from '@vyrnforge/react/toggle-button';
import { editIcon } from '@vyrnforge/icons/edit';
import { copyIcon } from '@vyrnforge/icons/copy';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { Icon } from '@vyrnforge/react/icon';
import { Flow, Float } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Input } from '@vyrnforge/react/input';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import buttonStudio from '../../../../../../../product/components/interactive-controls/button/docs/studio.json' with { type: 'json' };
import buttonGroupStudio from '../../../../../../../product/patterns/button-group/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, content, markup, snippet, iconImports, measurementSpecimen } from './helpers.mjs';

function buttonProps(config) {
  return { type: config.nativeType ?? 'button', variant: config.variant, ...(config.size === 'inherit' ? {} : { size: config.size }), disabled: config.disabled, loading: config.loading,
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
  const action = measurementSpecimen(h(Button, { ...buttonProps(config), onClick: activate },
    config.artwork !== 'none' ? h(Icon, { icon: bookmarkIcon }) : null,
    config.artwork !== 'icon only' ? label(config, 'Save changes') : null));
  const nativeForm = config.nativeType === 'submit' || config.nativeType === 'reset';
  return h(Flow, { align: 'center', gap: 'sm', className: 'vf-docs-button-specimen' },
    nativeForm ? h(Flow, { as: 'form', gap: 'sm', align: 'center',
      onSubmit: event => { event.preventDefault(); report?.('onSubmit', {}); },
      onReset: () => report?.('onReset', {}) },
      h('label', null, 'Form value ', h(Input, { name: 'example', defaultValue: 'Example' })), action) : action,
    h(Text, { role: 'status', variant: 'body-sm', className: 'vf-docs-playground-feedback' }, count ? 'Activations: ' + count : ''));
}
const buttonIconPreset = buttonStudio.configuration.presets.find(preset => preset.label === 'With icon');
export const buttonPlayground = {
  recipeUnit: 'component:button',
  studio: true,
  railPresentation: {field:'presentation',value:'fab',id:'fab',presetLabel:'FAB',purpose:'Floating action button presentation'},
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
    "nativeType": { hideWhenUnavailable: true, available: c => c.presentation === 'button' },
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
    const action = markup('Button', [attribute('type', props.type), attribute('variant', props.variant, 'primary'),
      attribute('size', props.size, undefined), flag('disabled', props.disabled), flag('loading', props.loading),
      flag('iconOnly', props.iconOnly), props.iconOnly ? attribute('aria-label', props['aria-label']) : ''],
      [config.artwork !== 'none' ? '<Icon icon={bookmarkIcon} />' : '',
        props.iconOnly ? '' : content(label(config, 'Save changes'))].filter(Boolean).join('\n'));
    const imports = [importLine('Button', 'button'), ...(config.artwork !== 'none' ? iconImports('bookmarkIcon', 'bookmark') : [])];
    if (props.type === 'submit' || props.type === 'reset') {
      return snippet([...imports, importLine('Input', 'input')], markup('form', ['onSubmit={event => event.preventDefault()}'],
        '<label>Form value <Input name="example" defaultValue="Example" /></label>\n' + action), { signature: '' , setup: ['// Native form behavior; handle submission in your application.'] });
    }
    return snippet(imports, action);
  },
};

/** Button Group is a real composition pattern, not an invented public component. */
function groupComposition(config) {
  const joined = config.spacing === 'joined';
  const vertical = config.orientation === 'vertical';
  const iconOnly = config.artwork === 'icon only';
  const artwork = config.artwork !== 'none';
  const size = config.size === 'inherit' ? undefined : config.size;
  const name = config.groupName.trim() || 'Document actions';
  const icons = { edit: [editIcon, 'editIcon'], copy: [copyIcon, 'copyIcon'], bookmark: [bookmarkIcon, 'bookmarkIcon'] };
  const items = config.items.map((item, index) => {
    const iconPath = item.values.icon;
    const [icon, symbol] = icons[iconPath];
    return { key: item.id, label: item.values.label.trim() || 'Action ' + (index + 1),
      disabled: item.values.disabled, icon, symbol, iconPath, toggle: item.values.kind === 'toggle' };
  });
  return { joined, vertical, iconOnly, artwork, size, name, items };
}

function ButtonGroupPreview({ config, report }) {
  const group = groupComposition(config);
  return h(Flow, {
    direction: group.vertical ? 'block' : 'inline',
    gap: group.joined ? 'none' : 'sm',
    wrap: !group.joined && !group.vertical ? 'wrap' : undefined,
    role: 'group', 'aria-label': group.name,
    'data-vf-button-group': group.joined ? '' : undefined,
    'data-vf-button-group-orientation': group.joined && group.vertical ? 'vertical' : undefined,
  }, group.items.map(item => h(item.toggle ? ToggleButton : Button, {
    key: item.key, type: 'button', size: group.size, disabled: item.disabled, iconOnly: group.iconOnly,
    'aria-label': group.iconOnly ? item.label : undefined,
    ...(item.toggle
      ? { onPressedChange: pressed => report?.('onPressedChange', { item: item.key, pressed }) }
      : { variant: config.variant, onClick: () => report?.('onClick', { item: item.key }) }),
  }, group.artwork ? h(Icon, { icon: item.icon }) : null, group.iconOnly ? null : item.label)));
}

export const buttonGroupPlayground = {
  recipeUnit: 'pattern:button-group',
  studio: true,
  reportsValueChanges: true,
  ...bindStudioConfiguration(resolveStudioConfiguration(buttonGroupStudio.configuration), {
    variant: { available: c => c.items.some(item => item.values.kind === 'button'), hideWhenUnavailable: true },
  }),
  Preview: ButtonGroupPreview,
  source(config) {
    const group = groupComposition(config);
    const imports = [...(group.items.some(item => !item.toggle) ? [importLine('Button', 'button')] : []), importLine('Flow', 'layout'),
      ...(group.items.some(item => item.toggle) ? [importLine('ToggleButton', 'toggle-button')] : []),
      ...(group.artwork ? group.items.flatMap(item => iconImports(item.symbol, item.iconPath)) : [])];
    const children = group.items.map(item => markup(item.toggle ? 'ToggleButton' : 'Button', [
      attribute('type', 'button'), item.toggle ? '' : attribute('variant', config.variant, 'primary'),
      attribute('size', group.size, undefined), flag('disabled', item.disabled), flag('iconOnly', group.iconOnly),
      group.iconOnly ? attribute('aria-label', item.label) : '',
    ], [group.artwork ? '<Icon icon={' + item.symbol + '} />' : '', group.iconOnly ? '' : content(item.label)].filter(Boolean).join('\n'))).join('\n');
    return snippet(imports, markup('Flow', [
      attribute('direction', group.vertical ? 'block' : 'inline'),
      attribute('gap', group.joined ? 'none' : 'sm'),
      !group.joined && !group.vertical ? attribute('wrap', 'wrap') : '',
      attribute('role', 'group'), attribute('aria-label', group.name),
      group.joined ? attribute('data-vf-button-group', '') : '',
      group.joined && group.vertical ? attribute('data-vf-button-group-orientation', 'vertical') : '',
    ], children));
  },
};
