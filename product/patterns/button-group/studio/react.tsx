import {
  importLine,
  flag,
  attribute,
  content,
  markup,
  snippet,
  iconImports,
  type Configuration,
  type PreviewProps,
  type CollectionItem,
} from '../../../../tooling/studio/authoring.tsx';
import { Button } from '@vyrnforge/react/button';
import { ToggleButton } from '@vyrnforge/react/toggle-button';
import { editIcon } from '@vyrnforge/icons/edit';
import { copyIcon } from '@vyrnforge/icons/copy';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { Icon } from '@vyrnforge/react/icon';
import { Flow } from '@vyrnforge/react/layout';

type GroupConfig = Configuration & {
  spacing: 'joined' | 'separate';
  orientation: 'horizontal' | 'vertical';
  artwork: 'none' | 'icon' | 'icon only';
  size: 'inherit' | 'sm' | 'md' | 'lg';
  variant: 'primary' | 'secondary' | 'ghost';
  groupName: string;
  items: readonly CollectionItem[];
};
/** Button Group is a real composition pattern, not an invented public component. */
function groupComposition(config: GroupConfig) {
  const joined = config.spacing === 'joined';
  const vertical = config.orientation === 'vertical';
  const iconOnly = config.artwork === 'icon only';
  const artwork = config.artwork !== 'none';
  const size = config.size === 'inherit' ? undefined : config.size;
  const name = config.groupName.trim() || 'Document actions';
  const icons = {
    edit: [editIcon, 'editIcon'],
    copy: [copyIcon, 'copyIcon'],
    bookmark: [bookmarkIcon, 'bookmarkIcon'],
  } as const;
  const items = config.items.map((item, index) => {
    const iconPath = item.values.icon === 'copy' || item.values.icon === 'bookmark' ? item.values.icon : 'edit';
    const [icon, symbol] = icons[iconPath];
    return {
      key: item.id,
      label: String(item.values.label ?? '').trim() || 'Action ' + (index + 1),
      disabled: item.values.disabled === true,
      icon,
      symbol,
      iconPath,
      toggle: item.values.kind === 'toggle',
      loading: item.values.kind === 'button' && item.values.loading === true,
      initialPressed: item.values.kind === 'toggle' && item.values.initialPressed === true,
    };
  });
  return { joined, vertical, iconOnly, artwork, size, name, items };
}

function ButtonGroupPreview({ config: configuration, report }: PreviewProps) {
  const config = configuration as GroupConfig;
  const group = groupComposition(config);
  return (
    <Flow
      direction={group.vertical ? 'block' : 'inline'}
      gap={group.joined ? 'none' : 'sm'}
      {...(!group.joined && !group.vertical ? { wrap: 'wrap' as const } : {})}
      role="group"
      aria-label={group.name}
      data-vf-button-group={group.joined ? '' : undefined}
      data-vf-button-group-orientation={group.joined && group.vertical ? 'vertical' : undefined}
    >
      {group.items.map((item) => {
        const props = {
          type: 'button' as const,
          ...(group.size === undefined ? {} : { size: group.size }),
          disabled: item.disabled,
          iconOnly: group.iconOnly,
          'aria-label': group.iconOnly ? item.label : undefined,
        };
        const children = (
          <>
            {group.artwork ? <Icon icon={item.icon} /> : null}
            {group.iconOnly ? null : item.label}
          </>
        );
        return item.toggle ? (
          <ToggleButton
            key={item.key + ':' + item.initialPressed}
            {...props}
            defaultPressed={item.initialPressed}
            onPressedChange={(pressed) => report?.('onPressedChange', { item: item.key, pressed })}
          >
            {children}
          </ToggleButton>
        ) : (
          <Button
            key={item.key}
            {...props}
            variant={config.variant}
            loading={item.loading}
            onClick={() => report?.('onClick', { item: item.key })}
          >
            {children}
          </Button>
        );
      })}
    </Flow>
  );
}

export default {
  studio: true,
  reportsValueChanges: true,
  configurationRules: {
    items: {
      itemRules: {
        loading: { available: (item: Configuration) => item.kind === 'button', hideWhenUnavailable: true },
        initialPressed: { available: (item: Configuration) => item.kind === 'toggle', hideWhenUnavailable: true },
      },
    },
    variant: {
      available: (c: Configuration) =>
        Array.isArray(c.items) && c.items.some((item: CollectionItem) => item.values.kind === 'button'),
      hideWhenUnavailable: true,
    },
  },
  Preview: ButtonGroupPreview,
  source(configuration: Configuration) {
    const config = configuration as GroupConfig;
    const group = groupComposition(config);
    const imports = [
      ...(group.items.some((item) => !item.toggle) ? [importLine('Button', 'button')] : []),
      importLine('Flow', 'layout'),
      ...(group.items.some((item) => item.toggle) ? [importLine('ToggleButton', 'toggle-button')] : []),
      ...(group.artwork ? group.items.flatMap((item) => iconImports(item.symbol, item.iconPath)) : []),
    ];
    const children = group.items
      .map((item) =>
        markup(
          item.toggle ? 'ToggleButton' : 'Button',
          [
            attribute('type', 'button'),
            item.toggle ? '' : attribute('variant', config.variant, 'primary'),
            attribute('size', group.size, undefined),
            flag('disabled', item.disabled),
            flag('iconOnly', group.iconOnly),
            item.toggle ? flag('defaultPressed', item.initialPressed) : flag('loading', item.loading),
            group.iconOnly ? attribute('aria-label', item.label) : '',
          ],
          [group.artwork ? '<Icon icon={' + item.symbol + '} />' : '', group.iconOnly ? '' : content(item.label)]
            .filter(Boolean)
            .join('\n'),
        ),
      )
      .join('\n');
    return snippet(
      imports,
      markup(
        'Flow',
        [
          attribute('direction', group.vertical ? 'block' : 'inline'),
          attribute('gap', group.joined ? 'none' : 'sm'),
          !group.joined && !group.vertical ? attribute('wrap', 'wrap') : '',
          attribute('role', 'group'),
          attribute('aria-label', group.name),
          group.joined ? attribute('data-vf-button-group', '') : '',
          group.joined && group.vertical ? attribute('data-vf-button-group-orientation', 'vertical') : '',
        ],
        children,
      ),
    );
  },
} as const;
