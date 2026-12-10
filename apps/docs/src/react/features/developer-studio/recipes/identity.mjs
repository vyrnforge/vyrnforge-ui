import { createElement as h, useId, useState, useEffect, useRef } from 'react';
import { Button } from '@vyrnforge/react/button';
import { Avatar, AvatarGroup } from '@vyrnforge/react/avatar';
import { Badge } from '@vyrnforge/react/badge';
import { Chip } from '@vyrnforge/react/chip';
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
import { Link } from '@vyrnforge/react/link';
import { importLine, label, flag, attribute, content, indent, markup, snippet, iconImports, measurementSpecimen } from './helpers.mjs';

// Deterministic, self-contained illustration; no external identity service.
const avatarSample = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#c4d6e8"/><circle cx="40" cy="29" r="14" fill="#5b8071"/><path d="M10 80c0-24 14-34 30-34s30 10 30 34" fill="#5b8071"/></svg>');
function avatarProps(config) {
  const image = config.appearance === 'image';
  const icon = config.appearance === 'icon' || (image && config.fallback === 'icon');
  return { name: label(config, 'Ada Lovelace'), size: config.size, shape: config.shape,
    decorative: config.decorative, appearance: config.appearance,
    ...(image ? { src: config.imageSource === 'broken' ? 'data:image/png;base64,invalid' : config.imageSource === 'custom' && config.imageUrl.trim() ? config.imageUrl.trim() : avatarSample, fallback: config.fallback } : {}),
    ...(icon ? { icon: h(Icon, { icon: userIcon }) } :
      config.initials.trim() ? { initials: config.initials } : {}) };
}
function avatarGroupProps(config) {
  return { label: String(config.groupName).trim() || 'Design team', size: config.size, shape: config.shape,
    spacing: config.spacing, limit: Math.trunc(Number(config.limit)), total: config.members.length + Math.trunc(Number(config.additional)) };
}
function avatarMembers(config) {
  return config.members.map(item => ({ key: item.id, name: String(item.values.name).trim() || 'New member',
    ...(item.values.initials.trim() ? { initials: item.values.initials } : {}) }));
}
function AvatarPreview({ config }) {
  if (config.mode === 'group') return h(AvatarGroup, avatarGroupProps(config), ...avatarMembers(config).map(member => h(Avatar, member)));
  const props = avatarProps(config);
  return h(Flow, { align: 'center', gap: 'sm' }, measurementSpecimen(h(Avatar, props)),
    config.decorative ? h(Text, null, props.name) : null);
}
export const avatarPlayground = {
  recipeUnit: 'component:avatar',
  studio: true, previewEvents: false,
  railPresentation: {field:'mode',value:'group',id:'avatar-group',presetLabel:'AvatarGroup',previewTitle:'AvatarGroup',purpose:'A group of identities with shared size, spacing and overflow'},
  measurementZoom: '2',
  measurementControls: () => ['size', 'shape'],
  measurementAvailable: config => config.mode !== 'group',
  ...bindStudioConfiguration(resolveStudioConfiguration(avatarStudio.configuration), {
    "label": { available: config => config.mode === 'single', hideWhenUnavailable: true },
    "appearance": { available: config => config.mode === 'single', hideWhenUnavailable: true },
    "decorative": { available: config => config.mode === 'single', hideWhenUnavailable: true },
    "initials": { available: config => config.mode === 'single' && (config.appearance === 'letter' || (config.appearance === 'image' && config.fallback === 'letter')), hideWhenUnavailable: true },
    "imageSource": { available: config => config.mode === 'single' && config.appearance === 'image', hideWhenUnavailable: true },
    "fallback": { available: config => config.mode === 'single' && config.appearance === 'image', hideWhenUnavailable: true },
    imageUrl: {available: config => config.mode === 'single' && config.appearance === 'image' && config.imageSource === 'custom', hideWhenUnavailable: true},
    ...Object.fromEntries(['groupName', 'spacing', 'additional', 'members'].map(key => [key, { available: config => config.mode === 'group', hideWhenUnavailable: true }])),
    limit: { available: config => config.mode === 'group', hideWhenUnavailable: true, maxFor: config => config.members.length },
  }),
  Preview: AvatarPreview,
  source(config) {
    if (config.mode === 'group') {
      const props = avatarGroupProps(config);
      const children = avatarMembers(config).map(member => markup('Avatar', [attribute('name', member.name), attribute('initials', member.initials, undefined)])).join('\n');
      return snippet([importLine('Avatar, AvatarGroup', 'avatar')], markup('AvatarGroup', [
        attribute('label', props.label), attribute('size', props.size, 'md'), attribute('shape', props.shape, 'rounded'),
        attribute('spacing', props.spacing, 'overlap'), attribute('limit', props.limit), attribute('total', props.total),
      ], children));
    }
    const props = avatarProps(config);
    const image = config.appearance === 'image';
    const icon = config.appearance === 'icon' || (image && config.fallback === 'icon');
    const avatar = markup('Avatar', [attribute('name', props.name), attribute('size', props.size, 'md'),
      attribute('shape', props.shape, 'rounded'), flag('decorative', props.decorative),
      attribute('appearance', props.appearance, 'letter'),
      image ? attribute('src', props.src) : '', image ? attribute('fallback', props.fallback, 'letter') : '',
      icon ? 'icon={<Icon icon={userIcon} />}' : attribute('initials', props.initials, undefined)]);
    return snippet([importLine('Avatar', 'avatar'), ...(icon ? iconImports('userIcon', 'user') : [])],
      props.decorative ? '<>\n' + indent(avatar + '\n<span>' + content(props.name) + '</span>', 2) + '\n</>' : avatar);
  },
};

function badgeProps(config) {
  const count = config.presentation === 'count';
  const variant = config.presentation === 'dot' ? 'dot' : 'standard';
  const [vertical, horizontal] = config.placement.split('-');
  return { variant, tone: config.tone, size: config.size,
    overlap: config.target === 'avatar' ? 'circular' : 'rectangular',
    ...(variant === 'standard' ? { badgeContent: count ? config.count : config.badgeText.trim(), ...(count ? {max:config.max,showZero:config.showZero}: {}) } : {}),
    invisible: config.invisible,
    anchorOrigin: { vertical, horizontal } };
}
function badgeName(config) {
  const name = config.target === 'avatar' ? 'Ada Lovelace' : 'Inbox';
  if (config.invisible) return name;
  if (config.presentation === 'dot') return name + ', new activity';
  if (config.presentation === 'text') return config.badgeText.trim() ? name + ', ' + config.badgeText.trim() : name;
  return config.count === 0 && !config.showZero ? name : name + ', ' + config.count + (config.count === 1 ? ' unread message' : ' unread messages');
}
function BadgePreview({ config }) {
  return h(Badge, badgeProps(config), config.target === 'avatar'
    ? h(Avatar, {name:badgeName(config),initials:'AL'})
    : h(Button, { type:'button','aria-label':badgeName(config),variant:'secondary' }, 'Inbox'));
}
export const badgePlayground = {
  recipeUnit: 'component:badge',
  studio: true, previewEvents: false,
  ...bindStudioConfiguration(resolveStudioConfiguration(badgeStudio.configuration), {
    badgeText: { available:c=>c.presentation==='text', hideWhenUnavailable:true },
    ...Object.fromEntries(['count','max','showZero'].map(key=>[key,{available:c=>c.presentation==='count',hideWhenUnavailable:true}])),
  }),
  Preview: BadgePreview,
  source(config) {
    const props = badgeProps(config);
    const avatar = config.target==='avatar';
    return snippet([importLine('Badge','badge'),importLine(avatar?'Avatar':'Button',avatar?'avatar':'button')],
      markup('Badge',[attribute('variant',props.variant,'standard'),
        props.variant==='standard'?attribute('badgeContent',props.badgeContent):'',
        config.presentation==='count'?attribute('max',props.max,99):'',
        flag('showZero',props.showZero),attribute('tone',props.tone,'neutral'),attribute('size',props.size,'md'),
        attribute('overlap',props.overlap,'rectangular'),flag('invisible',props.invisible),
        config.placement!=='top-end'?'anchorOrigin={{ vertical: '+JSON.stringify(props.anchorOrigin.vertical)+', horizontal: '+JSON.stringify(props.anchorOrigin.horizontal)+' }}':''],
      avatar?markup('Avatar',[attribute('name',badgeName(config)),'initials="AL"']):markup('Button',['type="button"','variant="secondary"',attribute('aria-label',badgeName(config))],'Inbox')));
  },
};

function chipProps(config, destination) {
  return { children: label(config, 'Engineering'), variant: config.variant, size: config.size,
    tone: config.tone, disabled: (config.mode !== 'static' || config.removable) && config.disabled, wrap: config.wrap,
    ...(config.mode === 'link' ? { href: destination } : {}),
    ...(config.mode === 'selectable' ? { selectable: true, selected: config.selected } : {}),
    ...(config.leadingArtwork === 'icon' ? { leading: h(Icon, { icon: tagIcon, size: 'sm' }) } : {}),
    ...(config.leadingArtwork === 'avatar' ? { leading: h(Avatar, { name: 'Engineering', decorative: true, size: 'sm' }) } : {}),
    ...(config.trailingArtwork ? { trailing: h(Icon, { icon: chevronRightIcon, size: 'sm' }) } : {}),
    ...(config.removable ? { removeLabel: 'Remove ' + label(config, 'Engineering'),
      ...(config.customRemove ? { removeIcon: h(Icon, { icon: trashIcon, size: 'sm' }) } : {}) } : {}) };
}
function ChipPreview({ config, update, report }) {
  const destination = useId();
  const restore = useRef(null);
  const root = useRef(null);
  const shouldFocus = useRef(false);
  const [visible, setVisible] = useState(true);
  const [clicks, setClicks] = useState(0);
  useEffect(() => {
    if (!visible) restore.current?.focus();
    else if (shouldFocus.current) {
      shouldFocus.current = false;
      root.current?.querySelector('button:not(:disabled), a[href]')?.focus();
    }
  }, [visible]);
  return h(Flow, { align: 'center', gap: 'sm' },
    visible ? h(Chip, { ...chipProps(config, '#' + destination), ref: root,
      ...(config.mode === 'action' ? { onClick: () => { setClicks(n => n + 1); report?.('onClick'); } } : {}),
      ...(config.mode === 'selectable' ? { onSelectedChange: value => { update('selected', value); report?.('onSelectedChange', {selected:value}); } } : {}),
      ...(config.removable ? { onRemove: () => { setVisible(false); report?.('onRemove'); } } : {}) })
      : h(Button, { ref: restore, type: 'button', variant: 'secondary', onClick: () => {
        shouldFocus.current = true; setVisible(true);
      } }, 'Restore'),
    h(Text, { role: 'status', variant: 'body-sm', className: 'vf-docs-playground-feedback' }, !visible ? 'Chip removed' :
      config.mode === 'action' && clicks ? 'Activations: ' + clicks : ''),
    config.mode === 'link' ? h(Text, { as: 'p', id: destination, tabIndex: -1, variant: 'body-sm' }, 'Link example destination') : null);
}
export const chipPlayground = {
  recipeUnit: 'component:chip',
  studio: true, reportsValueChanges:true,
  ...bindStudioConfiguration(resolveStudioConfiguration(chipStudio.configuration), {
    "customRemove": { available: config => config.removable, hideWhenUnavailable:true },
    "selected": { available: config => config.mode === 'selectable', hideWhenUnavailable:true },
    "disabled": { available: config => config.mode !== 'static' || config.removable, hideWhenUnavailable:true },
  }),
  Preview: ChipPreview,
  source(config) {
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
};
