import { useState, type ComponentProps, type ReactNode } from 'react';
import { Button, Fab, type ButtonProps, type FabProps } from '@vyrnforge/react/button';
import { ToggleButton } from '@vyrnforge/react/toggle-button';
import { editIcon } from '@vyrnforge/icons/edit';
import { copyIcon } from '@vyrnforge/icons/copy';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { Icon } from '@vyrnforge/react/icon';
import { Flow, Float, type FloatProps } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import buttonStudio from '../../../../../../../product/components/interactive-controls/button/docs/studio.json' with { type: 'json' };
import buttonGroupStudio from '../../../../../../../product/patterns/button-group/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, content, markup, snippet, iconImports, measurementSpecimen, nativeActionForm, nativeActionSource } from './helpers.tsx';

import type { Configuration, CollectionItem, Field } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type ButtonConfig = Configuration & {
  label: string; presentation: 'button' | 'fab'; nativeType: NonNullable<ButtonProps['type']>;
  variant: NonNullable<ButtonProps['variant']>; fabVariant: NonNullable<FabProps['variant']>;
  size: NonNullable<ButtonProps['size']> | 'inherit'; shape: NonNullable<FabProps['shape']>;
  tone: NonNullable<FabProps['tone']>; disabled: boolean; loading: boolean; extended: boolean; trailing: boolean;
  artwork: 'none' | 'icon' | 'icon only'; placement: NonNullable<FloatProps['placement']> | 'inline'; offset: string;
};
type GroupConfig = Configuration & {
  spacing: 'joined' | 'separate'; orientation: 'horizontal' | 'vertical'; artwork: ButtonConfig['artwork'];
  size: ButtonConfig['size']; variant: ButtonConfig['variant']; groupName: string;
  items: readonly CollectionItem[];
};
function buttonProps(config: ButtonConfig) {
  return { type: config.nativeType ?? 'button', variant: config.variant, ...(config.size === 'inherit' ? {} : { size: config.size }), disabled: config.disabled, loading: config.loading,
    ...(config.artwork === 'icon only' ? { iconOnly: true, 'aria-label': label(config, 'Save changes') } : {}) };
}

function ButtonPreview({ config: configuration, report }: PreviewProps) {
  const config = configuration as ButtonConfig;
  const [count, setCount] = useState(0);
  const activate = () => { setCount(n => n + 1); report?.('onClick', { presentation: config.presentation }); };
  const inForm = (action: ReactNode) => nativeActionForm(config.nativeType,action,report);
  if (config.presentation === 'fab') {
    const name = label(config, 'Save bookmark');
    const action = <Fab {...(config.size === 'inherit' ? {} : { size: config.size })} type={config.nativeType ?? 'button'} variant={config.fabVariant}
      shape={config.shape} tone={config.tone} extended={config.extended} loading={config.loading}
      disabled={config.disabled} aria-label={config.extended ? undefined : name} onClick={activate}>
      {config.trailing && config.extended ? name : null}<Icon icon={bookmarkIcon} />
      {!config.trailing && config.extended ? name : null}
    </Fab>;
    return <Flow gap="sm" align="center" style={{ inlineSize: '100%', minInlineSize: 0 }}>
      {inForm(config.placement === 'inline' ? measurementSpecimen(action) : <div style={{ position: 'relative', minBlockSize: '12rem', inlineSize: '100%', border: '1px solid currentColor' }}>
        <Float placement={config.placement} blockOffset={config.offset} inlineOffset={config.offset}>{measurementSpecimen(action)}</Float>
      </div>)}
      <Text role="status" variant="body-sm" className="vf-docs-playground-feedback">{count ? 'Activations: ' + count : ''}</Text>
    </Flow>;
  }
  const action = measurementSpecimen(<Button {...buttonProps(config)} onClick={activate}>
    {config.artwork !== 'none' && !(config.artwork === 'icon' && config.trailing) ? <Icon icon={bookmarkIcon} /> : null}
    {config.artwork !== 'icon only' ? label(config, 'Save changes') : null}
    {config.artwork === 'icon' && config.trailing ? <Icon icon={bookmarkIcon} /> : null}
  </Button>);
  return <Flow align="center" gap="sm" className="vf-docs-button-specimen">
    {inForm(action)}
    <Text role="status" variant="body-sm" className="vf-docs-playground-feedback">{count ? 'Activations: ' + count : ''}</Text>
  </Flow>;
}
const buttonIconPreset = buttonStudio.configuration.presets.find(preset => preset.label === 'With icon');
export const buttonPlayground = {
  recipeUnit: 'component:button',
  studio: true,
  railPresentation: {field:'presentation',value:'fab',id:'fab',presetLabel:'FAB',purpose:'Floating action button presentation'},
  measurementPreset: buttonIconPreset,
  measurementZoom: '2',
  measurementControls: (config: Configuration) => [config.presentation==='fab'?'fabVariant':'variant','size'],
  measurementToggles: (config: Configuration) => config.presentation==='fab'?[]:[{key:'artwork',on:'icon',off:'none',label:'Icon',accessibleLabel:'Measurement inline icon'}],
  ...bindStudioConfiguration(resolveStudioConfiguration(buttonStudio.configuration), {
    "shape": { hideWhenUnavailable: true, available: (c: Configuration) => c.presentation === 'fab' },
    "tone": { hideWhenUnavailable: true, available: (c: Configuration) => c.presentation === 'fab' },
    "extended": { hideWhenUnavailable: true, available: (c: Configuration) => c.presentation === 'fab' },
    "trailing": { hideWhenUnavailable: true, available: (c: Configuration) => c.presentation === 'fab' ? Boolean(c.extended) : c.artwork === 'icon' },
    "placement": { hideWhenUnavailable: true, available: (c: Configuration) => c.presentation === 'fab' },
    "offset": { hideWhenUnavailable: true, available: (c: Configuration) => c.presentation === 'fab' && c.placement !== 'inline' },
    "variant": { hideWhenUnavailable: true, available: (c: Configuration) => c.presentation === 'button' },
    "fabVariant": { hideWhenUnavailable: true, available: (c: Configuration) => c.presentation === 'fab' },
    "artwork": { hideWhenUnavailable: true, available: (c: Configuration) => c.presentation === 'button' },
  }),
  Preview: ButtonPreview,
  source(configuration: Configuration) {
    const config = configuration as ButtonConfig;
    const sourceFor = (imports: string[], action: string) => nativeActionSource(config.nativeType,imports,action);
    if (config.presentation === 'fab') {
      const name = label(config, 'Save bookmark');
      const artwork = '<Icon icon={bookmarkIcon} />';
      const children = config.extended ? (config.trailing ? content(name) + '\n' + artwork : artwork + '\n' + content(name)) : artwork;
      const action = markup('Fab', [attribute('type', config.nativeType, 'button'), attribute('size', config.size, 'inherit'),
        attribute('variant', config.fabVariant, 'primary'),
        attribute('shape', config.shape, 'rounded'), attribute('tone', config.tone, 'accent'),
        flag('extended', config.extended), flag('disabled', config.disabled), flag('loading', config.loading),
        config.extended ? '' : attribute('aria-label', name)], children);
      const imports = [importLine('Fab', 'button'), ...iconImports('bookmarkIcon', 'bookmark')];
      if (config.placement === 'inline') return sourceFor(imports, action);
      return sourceFor([...imports, importLine('Float', 'layout')],
        markup('div', ['style={{ position: "relative", minHeight: "12rem" }}'],
          markup('Float', [attribute('placement', config.placement, 'bottom-end'),
            attribute('blockOffset', config.offset, '1rem'), attribute('inlineOffset', config.offset, '1rem')], action)));
    }
    const props = buttonProps(config);
    const action = markup('Button', [attribute('type', props.type), attribute('variant', props.variant, 'primary'),
      attribute('size', props.size, undefined), flag('disabled', props.disabled), flag('loading', props.loading),
      flag('iconOnly', props.iconOnly), props.iconOnly ? attribute('aria-label', props['aria-label']) : ''],
      [config.artwork !== 'none' && !(config.artwork === 'icon' && config.trailing) ? '<Icon icon={bookmarkIcon} />' : '',
        props.iconOnly ? '' : content(label(config, 'Save changes')),
        config.artwork === 'icon' && config.trailing ? '<Icon icon={bookmarkIcon} />' : ''].filter(Boolean).join('\n'));
    const imports = [importLine('Button', 'button'), ...(config.artwork !== 'none' ? iconImports('bookmarkIcon', 'bookmark') : [])];
    return sourceFor(imports, action);
  },
} satisfies StudioAdapter & { recipeUnit: string };

/** Button Group is a real composition pattern, not an invented public component. */
function groupComposition(config: GroupConfig) {
  const joined = config.spacing === 'joined';
  const vertical = config.orientation === 'vertical';
  const iconOnly = config.artwork === 'icon only';
  const artwork = config.artwork !== 'none';
  const size = config.size === 'inherit' ? undefined : config.size;
  const name = config.groupName.trim() || 'Document actions';
  const icons = { edit: [editIcon, 'editIcon'], copy: [copyIcon, 'copyIcon'], bookmark: [bookmarkIcon, 'bookmarkIcon'] } as const;
  const items = config.items.map((item, index) => {
    const iconPath = item.values.icon === 'copy' || item.values.icon === 'bookmark' ? item.values.icon : 'edit';
    const [icon, symbol] = icons[iconPath];
    return { key: item.id, label: String(item.values.label ?? '').trim() || 'Action ' + (index + 1),
      disabled: item.values.disabled === true, icon, symbol, iconPath, toggle: item.values.kind === 'toggle',
      loading: item.values.kind === 'button' && item.values.loading === true,
      initialPressed: item.values.kind === 'toggle' && item.values.initialPressed === true };
  });
  return { joined, vertical, iconOnly, artwork, size, name, items };
}

function ButtonGroupPreview({ config: configuration, report }: PreviewProps) {
  const config = configuration as GroupConfig;
  const group = groupComposition(config);
  return <Flow direction={group.vertical ? 'block' : 'inline'} gap={group.joined ? 'none' : 'sm'}
    {...(!group.joined && !group.vertical ? { wrap: 'wrap' as const } : {})}
    role="group" aria-label={group.name}
    data-vf-button-group={group.joined ? '' : undefined}
    data-vf-button-group-orientation={group.joined && group.vertical ? 'vertical' : undefined}>
    {group.items.map(item => {
      const props = { type: 'button' as const, ...(group.size === undefined ? {} : { size: group.size }),
        disabled: item.disabled, iconOnly: group.iconOnly, 'aria-label': group.iconOnly ? item.label : undefined };
      const children = <>{group.artwork ? <Icon icon={item.icon} /> : null}{group.iconOnly ? null : item.label}</>;
      return item.toggle
        ? <ToggleButton key={item.key + ':' + item.initialPressed} {...props} defaultPressed={item.initialPressed} onPressedChange={pressed => report?.('onPressedChange', { item: item.key, pressed })}>{children}</ToggleButton>
        : <Button key={item.key} {...props} variant={config.variant} loading={item.loading} onClick={() => report?.('onClick', { item: item.key })}>{children}</Button>;
    })}
  </Flow>;
}

const groupConfiguration = resolveStudioConfiguration(buttonGroupStudio.configuration);
// Member-level rules use the same scalar applicability/normalization contract
// as root fields. Unavailable fields reset rather than leak to the other action.
const groupFields = groupConfiguration.fields.map((field:Field) => field.kind === 'collection' && field.key === 'items'
  ? {...field,itemFields:field.itemFields?.map((member:Field) => member.key === 'loading'
    ? {...member,available:(item:Configuration)=>item.kind==='button',hideWhenUnavailable:true}
    : member.key === 'initialPressed'
      ? {...member,available:(item:Configuration)=>item.kind==='toggle',hideWhenUnavailable:true}
      : member)}
  : field);
export const buttonGroupPlayground = {
  recipeUnit: 'pattern:button-group',
  studio: true,
  reportsValueChanges: true,
  ...bindStudioConfiguration({...groupConfiguration,fields:groupFields}, {
    variant: { available: (c: Configuration) => Array.isArray(c.items) && c.items.some((item: CollectionItem) => item.values.kind === 'button'), hideWhenUnavailable: true },
  }),
  Preview: ButtonGroupPreview,
  source(configuration: Configuration) {
    const config = configuration as GroupConfig;
    const group = groupComposition(config);
    const imports = [...(group.items.some(item => !item.toggle) ? [importLine('Button', 'button')] : []), importLine('Flow', 'layout'),
      ...(group.items.some(item => item.toggle) ? [importLine('ToggleButton', 'toggle-button')] : []),
      ...(group.artwork ? group.items.flatMap(item => iconImports(item.symbol, item.iconPath)) : [])];
    const children = group.items.map(item => markup(item.toggle ? 'ToggleButton' : 'Button', [
      attribute('type', 'button'), item.toggle ? '' : attribute('variant', config.variant, 'primary'),
      attribute('size', group.size, undefined), flag('disabled', item.disabled), flag('iconOnly', group.iconOnly),
      item.toggle ? flag('defaultPressed',item.initialPressed) : flag('loading',item.loading),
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
} satisfies StudioAdapter & { recipeUnit: string };
