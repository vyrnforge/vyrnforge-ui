import { useId, useState, useEffect, useRef, type ComponentProps } from 'react';
import { Button } from '@vyrnforge/react/button';
import { Avatar, AvatarGroup, type AvatarProps, type AvatarGroupProps } from '@vyrnforge/react/avatar';
import { Badge, type BadgeProps, type BadgeAnchorOrigin } from '@vyrnforge/react/badge';
import { Chip, type ChipProps } from '@vyrnforge/react/chip';
import { tagIcon } from '@vyrnforge/icons/tag';
import { trashIcon } from '@vyrnforge/icons/trash';
import { chevronRightIcon } from '@vyrnforge/icons/chevron-right';
import { Icon } from '@vyrnforge/react/icon';
import { userIcon } from '@vyrnforge/icons/user';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import avatarStudio from '../../../../../../../product/components/composition-primitives/avatar/docs/studio.json' with { type: 'json' };
import badgeStudio from '../../../../../../../product/components/composition-primitives/badge/docs/studio.json' with { type: 'json' };
import chipStudio from '../../../../../../../product/components/composition-primitives/chip/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, content, indent, markup, snippet, iconImports, measurementSpecimen, studioMediaProps, studioMediaAttributes, studioMediaRules } from './helpers.tsx';

import type { Configuration, CollectionItem } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type AvatarConfig = Configuration & {
  mode: 'single' | 'group'; label: string; size: NonNullable<AvatarProps['size']>; shape: NonNullable<AvatarProps['shape']>;
  decorative: boolean; appearance: NonNullable<AvatarProps['appearance']>; fallback: NonNullable<AvatarProps['fallback']>;
  initials: string; groupName: string; spacing: NonNullable<AvatarGroupProps['spacing']>;
  limitMembers: boolean; limit: number; additional: number; overflowLabel: string; members: readonly CollectionItem[];
};
type BadgeConfig = Configuration & {
  presentation: 'count' | 'dot' | 'text'; placement: `${BadgeAnchorOrigin['vertical']}-${BadgeAnchorOrigin['horizontal']}`;
  tone: NonNullable<BadgeProps['tone']>; size: NonNullable<BadgeProps['size']>; target: string;
  count: number; badgeText: string; max: number; showZero: boolean; invisible: boolean;
};
type ChipConfig = Configuration & Required<Pick<ChipProps, 'variant' | 'size' | 'tone' | 'disabled' | 'wrap'>> & {
  label: string; mode: 'static' | 'link' | 'action' | 'selectable'; selected: boolean;
  leadingArtwork: string; trailingArtwork: boolean; removable: boolean; customRemove: boolean;
};

// Deterministic, self-contained illustration; no external identity service.
const avatarSample = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#c4d6e8"/><circle cx="40" cy="29" r="14" fill="#5b8071"/><path d="M10 80c0-24 14-34 30-34s30 10 30 34" fill="#5b8071"/></svg>');
function avatarProps(config: AvatarConfig): AvatarProps {
  const image = config.appearance === 'image';
  const icon = config.appearance === 'icon' || (image && config.fallback === 'icon');
  return { name: label(config, 'Ada Lovelace'), size: config.size, shape: config.shape,
    decorative: config.decorative, appearance: config.appearance,
    ...(image ? {...studioMediaProps(config,avatarSample,'data:image/png;base64,invalid'),fallback:config.fallback} : {}),
    ...(icon ? { icon: <Icon icon={userIcon} /> } :
      config.initials.trim() ? { initials: config.initials } : {}) };
}
function avatarOverflowTemplate(config: AvatarConfig): string | undefined {
  const template = String(config.overflowLabel ?? '').trim();
  return template.includes('{count}') ? template : undefined;
}
function avatarGroupProps(config: AvatarConfig): AvatarGroupProps {
  const template = avatarOverflowTemplate(config);
  const additional = Math.trunc(Number(config.additional));
  return { label: String(config.groupName).trim() || 'Design team', size: config.size, shape: config.shape,
    spacing: config.spacing,
    ...(config.limitMembers ? {limit: Math.trunc(Number(config.limit))} : {}),
    ...(additional > 0 ? {total: config.members.length + additional} : {}),
    ...(template === undefined ? {} : {formatOverflow: (count: number) => template.split('{count}').join(String(count))}) };
}
function avatarMembers(config: AvatarConfig) {
  return config.members.map(item => ({ key: item.id, name: String(item.values.name).trim() || 'New member',
    ...(String(item.values.initials ?? '').trim() ? { initials: String(item.values.initials) } : {}) }));
}
function AvatarPreview({ config: configuration }: PreviewProps) {
  const config = configuration as AvatarConfig;
  if (config.mode === 'group') return <AvatarGroup {...avatarGroupProps(config)}>
    {avatarMembers(config).map(({ key, ...member }) => <Avatar key={key} {...member} />)}
  </AvatarGroup>;
  const props = avatarProps(config);
  return <Flow align="center" gap="sm">{measurementSpecimen(<Avatar {...props} />)}
    {config.decorative ? <Text>{props.name}</Text> : null}
  </Flow>;
}
export const avatarPlayground = {
  recipeUnit: 'component:avatar',
  studio: true, previewEvents: false,
  railPresentation: {field:'mode',value:'group',id:'avatar-group',presetLabel:'AvatarGroup',previewTitle:'AvatarGroup',purpose:'A group of identities with shared size, spacing and overflow'},
  measurementZoom: '2',
  measurementControls: () => ['size', 'shape'],
  measurementAvailable: (config: Configuration) => config.mode !== 'group',
  ...bindStudioConfiguration(resolveStudioConfiguration(avatarStudio.configuration), {
    "label": { available: (config: Configuration) => config.mode === 'single', hideWhenUnavailable: true },
    "appearance": { available: (config: Configuration) => config.mode === 'single', hideWhenUnavailable: true },
    "decorative": { available: (config: Configuration) => config.mode === 'single', hideWhenUnavailable: true },
    "initials": { available: (config: Configuration) => config.mode === 'single' && (config.appearance === 'letter' || (config.appearance === 'image' && config.fallback === 'letter')), hideWhenUnavailable: true },
    ...studioMediaRules((config: Configuration)=>config.mode==='single'&&config.appearance==='image'),
    "fallback": { available: (config: Configuration) => config.mode === 'single' && config.appearance === 'image', hideWhenUnavailable: true },
    ...Object.fromEntries(['groupName', 'spacing', 'limitMembers', 'additional', 'overflowLabel', 'members'].map(key => [key, { available: (config: Configuration) => config.mode === 'group', hideWhenUnavailable: true }])),
    limit: { available: (config: Configuration) => config.mode === 'group' && Boolean(config.limitMembers), hideWhenUnavailable: true, maxFor: (config: Configuration) => Array.isArray(config.members) ? config.members.length : 0 },
  }),
  Preview: AvatarPreview,
  source(configuration: Configuration) {
    const config = configuration as AvatarConfig;
    if (config.mode === 'group') {
      const props = avatarGroupProps(config);
      const children = avatarMembers(config).map(member => markup('Avatar', [attribute('name', member.name), attribute('initials', member.initials, undefined)])).join('\n');
      return snippet([importLine('Avatar, AvatarGroup', 'avatar')], markup('AvatarGroup', [
        attribute('label', props.label), attribute('size', props.size, 'md'), attribute('shape', props.shape, 'rounded'),
        attribute('spacing', props.spacing, 'overlap'), attribute('limit', props.limit), attribute('total', props.total),
        props.formatOverflow ? 'formatOverflow={(count) => ' + JSON.stringify(avatarOverflowTemplate(config)) + '.split("{count}").join(String(count))}' : '',
      ], children));
    }
    const props = avatarProps(config);
    const image = config.appearance === 'image';
    const icon = config.appearance === 'icon' || (image && config.fallback === 'icon');
    const avatar = markup('Avatar', [attribute('name', props.name), attribute('size', props.size, 'md'),
      attribute('shape', props.shape, 'rounded'), flag('decorative', props.decorative),
      attribute('appearance', props.appearance, 'letter'),
      ...(image ? studioMediaAttributes(props) : []), image ? attribute('fallback', props.fallback, 'letter') : '',
      icon ? 'icon={<Icon icon={userIcon} />}' : attribute('initials', props.initials, undefined)]);
    return snippet([importLine('Avatar', 'avatar'), ...(icon ? iconImports('userIcon', 'user') : []),
      ...(props.decorative ? [importLine('Flow', 'layout'), importLine('Text', 'text')] : [])],
      props.decorative ? markup('Flow', ['align="center"', 'gap="sm"'], avatar + '\n' + markup('Text', [], content(props.name))) : avatar);
  },
} satisfies StudioAdapter & { recipeUnit: string };

function badgeProps(config: BadgeConfig) {
  const count = config.presentation === 'count';
  const anchorOrigin: BadgeAnchorOrigin = {
    vertical: config.placement.startsWith('bottom-') ? 'bottom' : 'top',
    horizontal: config.placement.endsWith('-start') ? 'start' : 'end',
  };
  const common = { tone: config.tone, size: config.size,
    overlap: config.target === 'avatar' ? 'circular' as const : 'rectangular' as const,
    invisible: config.invisible, anchorOrigin };
  return config.presentation === 'dot' ? { ...common, variant: 'dot' as const }
    : { ...common, variant: 'standard' as const, badgeContent: count ? config.count : config.badgeText.trim(),
        ...(count ? { max: config.max, showZero: config.showZero } : {}) };
}
function badgeName(config: BadgeConfig) {
  const name = config.target === 'avatar' ? 'Ada Lovelace' : 'Inbox';
  if (config.invisible) return name;
  if (config.presentation === 'dot') return name + ', new activity';
  if (config.presentation === 'text') return config.badgeText.trim() ? name + ', ' + config.badgeText.trim() : name;
  return config.count === 0 && !config.showZero ? name : name + ', ' + config.count + (config.count === 1 ? ' unread message' : ' unread messages');
}
function BadgePreview({ config: configuration }: PreviewProps) {
  const config = configuration as BadgeConfig;
  return <Badge {...badgeProps(config)}>
    {config.target === 'avatar' ? <Avatar name={badgeName(config)} initials="AL" /> : <Button type="button" aria-label={badgeName(config)} variant="secondary">Inbox</Button>}
  </Badge>;
}
export const badgePlayground = {
  recipeUnit: 'component:badge',
  studio: true, previewEvents: false,
  ...bindStudioConfiguration(resolveStudioConfiguration(badgeStudio.configuration), {
    badgeText: { available:(c: Configuration)=>c.presentation==='text', hideWhenUnavailable:true },
    ...Object.fromEntries(['count','max','showZero'].map(key=>[key,{available:(c: Configuration)=>c.presentation==='count',hideWhenUnavailable:true}])),
  }),
  Preview: BadgePreview,
  source(configuration: Configuration) {
    const config = configuration as BadgeConfig;
    const props = badgeProps(config);
    const avatar = config.target==='avatar';
    return snippet([importLine('Badge','badge'),importLine(avatar?'Avatar':'Button',avatar?'avatar':'button')],
      markup('Badge',[attribute('variant',props.variant,'standard'),
        props.variant==='standard'?attribute('badgeContent',props.badgeContent):'',
        config.presentation==='count'?attribute('max',config.max,99):'',
        flag('showZero',config.presentation === 'count' && config.showZero),attribute('tone',props.tone,'neutral'),attribute('size',props.size,'md'),
        attribute('overlap',props.overlap,'rectangular'),flag('invisible',props.invisible),
        config.placement!=='top-end'?'anchorOrigin={{ vertical: '+JSON.stringify(props.anchorOrigin.vertical)+', horizontal: '+JSON.stringify(props.anchorOrigin.horizontal)+' }}':''],
      avatar?markup('Avatar',[attribute('name',badgeName(config)),'initials="AL"']):markup('Button',['type="button"','variant="secondary"',attribute('aria-label',badgeName(config))],'Inbox')));
  },
} satisfies StudioAdapter & { recipeUnit: string };

function chipProps(config: ChipConfig, destination: string) {
  return { children: label(config, 'Engineering'), variant: config.variant, size: config.size,
    tone: config.tone, disabled: (config.mode !== 'static' || config.removable) && config.disabled, wrap: config.wrap,
    ...(config.mode === 'link' ? { href: destination } : {}),
    ...(config.mode === 'selectable' ? { selectable: true as const, selected: config.selected } : {}),
    ...(config.leadingArtwork === 'icon' ? { leading: <Icon icon={tagIcon} size="sm" /> } : {}),
    ...(config.leadingArtwork === 'avatar' ? { leading: <Avatar name="Engineering" decorative size="sm" /> } : {}),
    ...(config.trailingArtwork ? { trailing: <Icon icon={chevronRightIcon} size="sm" /> } : {}),
    ...(config.removable ? { removeLabel: 'Remove ' + label(config, 'Engineering'),
      ...(config.customRemove ? { removeIcon: <Icon icon={trashIcon} size="sm" /> } : {}) } : {}) };
}
function ChipPreview({ config: configuration, update, report }: PreviewProps) {
  const config = configuration as ChipConfig;
  const destination = useId();
  const restore = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLSpanElement>(null);
  const shouldFocus = useRef(false);
  const [visible, setVisible] = useState(true);
  const [clicks, setClicks] = useState(0);
  useEffect(() => {
    if (!visible) restore.current?.focus();
    else if (shouldFocus.current) {
      shouldFocus.current = false;
      root.current?.querySelector<HTMLElement>('button:not(:disabled), a[href]')?.focus();
    }
  }, [visible]);
  const { href, selectable, selected, removeLabel, removeIcon, ...common } = chipProps(config, '#' + destination);
  const modeProps = href !== undefined ? { href } : selectable ? { selectable, selected: selected ?? false,
    onSelectedChange: (value: boolean) => { update('selected', value); report?.('onSelectedChange', { selected: value }); } }
    : config.mode === 'action' ? { onClick: () => { setClicks(n => n + 1); report?.('onClick'); } } : {};
  const removeProps = removeLabel === undefined ? {} : { removeLabel, ...(removeIcon === undefined ? {} : { removeIcon }),
    onRemove: () => { setVisible(false); report?.('onRemove'); } };
  return <Flow align="center" gap="sm">
    {visible ? <Chip {...common} {...modeProps} {...removeProps} ref={root} /> : <Button ref={restore} type="button" variant="secondary" onClick={() => {
      shouldFocus.current = true; setVisible(true);
    }}>Restore</Button>}
    <Text role="status" variant="body-sm" className="vf-docs-playground-feedback">{!visible ? 'Chip removed' : config.mode === 'action' && clicks ? 'Activations: ' + clicks : ''}</Text>
    {config.mode === 'link' ? <Text as="p" id={destination} tabIndex={-1} variant="body-sm">Link example destination</Text> : null}
  </Flow>;
}
export const chipPlayground = {
  recipeUnit: 'component:chip',
  studio: true, reportsValueChanges:true,
  ...bindStudioConfiguration(resolveStudioConfiguration(chipStudio.configuration), {
    "customRemove": { available: (config: Configuration) => Boolean(config.removable), hideWhenUnavailable:true },
    "selected": { available: (config: Configuration) => config.mode === 'selectable', hideWhenUnavailable:true },
    "disabled": { available: (config: Configuration) => config.mode !== 'static' || Boolean(config.removable), hideWhenUnavailable:true },
  }),
  Preview: ChipPreview,
  source(configuration: Configuration) {
    const config = configuration as ChipConfig;
    const props = chipProps(config, '#chip-destination');
    const callbacks = [
      ...(config.mode === 'action' ? ['onClick'] : []), ...(config.removable ? ['onRemove'] : []),
    ];
    return snippet([importLine('Chip', 'chip'),
      ...(config.mode === 'selectable' ? ["import { useState } from 'react';"] : []),
      ...(config.leadingArtwork === 'icon' ? iconImports('tagIcon', 'tag') : []),
      ...(config.trailingArtwork ? iconImports('chevronRightIcon', 'chevron-right') : []),
      ...(config.removable && config.customRemove ? iconImports('trashIcon', 'trash') : []),
      ...(config.leadingArtwork === 'avatar' ? [importLine('Avatar', 'avatar')] : [])],
    markup('Chip', [attribute('variant', props.variant, 'filled'), attribute('size', props.size, 'md'),
      attribute('tone', props.tone, 'neutral'), flag('disabled', props.disabled), flag('wrap', props.wrap),
      config.mode === 'link' ? attribute('href', props.href) : '',
      config.mode === 'action' ? 'onClick={onClick}' : '',
      flag('selectable', config.mode === 'selectable'), config.mode === 'selectable' ? 'selected={selected}' : '', config.mode === 'selectable' ? 'onSelectedChange={setSelected}' : '',
      config.leadingArtwork === 'icon' ? 'leading={<Icon icon={tagIcon} size="sm" />}' : '',
      config.leadingArtwork === 'avatar' ? 'leading={<Avatar name="Engineering" decorative size="sm" />}' : '',
      config.trailingArtwork ? 'trailing={<Icon icon={chevronRightIcon} size="sm" />}' : '',
      config.removable ? 'onRemove={onRemove}' : '', config.removable ? attribute('removeLabel', props.removeLabel) : '',
      config.removable && config.customRemove ? 'removeIcon={<Icon icon={trashIcon} size="sm" />}' : ''], content(props.children)),
    {
      ...(callbacks.length ? {signature: '{ ' + callbacks.join(', ') + ' }: { ' + callbacks.map(name => name + ': () => void').join('; ') + ' }'} : {}),
      ...(config.mode === 'selectable' ? {setup:['const [selected, setSelected] = useState('+JSON.stringify(config.selected)+');']} : {}),
    });
  },
} satisfies StudioAdapter & { recipeUnit: string };
