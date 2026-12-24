import {
  importLine,
  label,
  flag,
  attribute,
  content,
  markup,
  iconImports,
  type Configuration,
  type PreviewProps,
  type CollectionItem,
} from '../../../../../tooling/studio/authoring.tsx';
import { nativeActionForm, nativeActionSource } from '../../studio/native-action-form.tsx';
import { useState, type ComponentProps } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Icon } from '@vyrnforge/react/icon';
import { chevronDownIcon } from '@vyrnforge/icons/chevron-down';
import { copyIcon } from '@vyrnforge/icons/copy';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { editIcon } from '@vyrnforge/icons/edit';
import {
  SplitButtonRoot,
  SplitButtonAction,
  SplitButtonTrigger,
  SplitButtonContent,
  SplitButtonItem,
} from '@vyrnforge/react/split-button';
type SplitConfig = Configuration & {
  items: readonly CollectionItem[];
  triggerName: string;
  menuName: string;
  disabled: boolean;
  disableMenu: boolean;
  artwork: string;
  trailing: boolean;
  nativeType: NonNullable<ComponentProps<typeof SplitButtonAction>['type']>;
};
const splitIcons = {
  copy: [copyIcon, 'copyIcon'],
  bookmark: [bookmarkIcon, 'bookmarkIcon'],
  edit: [editIcon, 'editIcon'],
} as const;
const splitTriggerName = (c: SplitConfig) => c.triggerName.trim() || 'More save options';
const splitMenuName = (c: SplitConfig) => c.menuName.trim() || 'Save options';
const splitActions = (c: SplitConfig) =>
  c.items.map((item, index) => {
    const iconPath =
      item.values.icon === 'copy' || item.values.icon === 'bookmark' || item.values.icon === 'edit'
        ? item.values.icon
        : undefined;
    return {
      id: item.id,
      label: String(item.values.label ?? '').trim() || 'Action ' + (index + 1),
      disabled: item.values.disabled === true,
      iconPath,
      icon: iconPath ? splitIcons[iconPath][0] : undefined,
      symbol: iconPath ? splitIcons[iconPath][1] : undefined,
      description: String(item.values.description ?? '').trim(),
      shortcut: String(item.values.shortcut ?? '').trim(),
      danger: item.values.danger === true,
    };
  });
export default {
  studio: true,
  configurationRules: {
    trailing: { available: (c: Configuration) => c.artwork === 'icon', hideWhenUnavailable: true },
  },
  Preview: function SplitPreview({ config, report }: PreviewProps) {
    const c = config as SplitConfig;
    const [lastAction, setLastAction] = useState('');
    const name = label(c, 'Save');
    const activate = (name: string, event: string, id?: string) => {
      setLastAction(name);
      report?.(event, { action: name, ...(id ? { item: id } : {}) });
    };
    const items = splitActions(c);
    const artwork = <Icon icon={bookmarkIcon} />;
    return nativeActionForm(
      c.nativeType,
      <Flow gap="sm" align="center">
        <SplitButtonRoot>
          <SplitButtonAction
            type={c.nativeType}
            disabled={c.disabled}
            aria-label={c.artwork === 'icon only' ? name : undefined}
            onClick={() => activate(name, 'onClick')}
          >
            {c.artwork === 'icon only' || (c.artwork === 'icon' && !c.trailing) ? artwork : null}
            {c.artwork === 'icon only' ? null : name}
            {c.artwork === 'icon' && c.trailing ? artwork : null}
          </SplitButtonAction>
          <SplitButtonTrigger aria-label={splitTriggerName(c)} disabled={c.disableMenu}>
            <Icon icon={chevronDownIcon} />
          </SplitButtonTrigger>
          <SplitButtonContent aria-label={splitMenuName(c)}>
            {items.map((item) => (
              <SplitButtonItem
                key={item.id}
                aria-label={item.label}
                aria-description={item.description || undefined}
                data-vf-text-value={item.label}
                data-vf-menu-tone={item.danger ? 'danger' : undefined}
                disabled={item.disabled}
                onSelect={() => activate(item.label, 'onSelect', item.id)}
              >
                {item.icon ? (
                  <span data-vf-menu-leading="" aria-hidden>
                    <Icon icon={item.icon} />
                  </span>
                ) : null}
                <span data-vf-menu-label="">
                  {item.label}
                  {item.description ? <span data-vf-menu-description="">{item.description}</span> : null}
                </span>
                {item.shortcut ? (
                  <span data-vf-menu-trailing="" aria-hidden>
                    {item.shortcut}
                  </span>
                ) : null}
              </SplitButtonItem>
            ))}
          </SplitButtonContent>
        </SplitButtonRoot>
        <Text role="status" variant="body-sm" tone="secondary">
          {lastAction}
        </Text>
      </Flow>,
      report,
    );
  },
  source: (configuration: Configuration) => {
    const c = configuration as SplitConfig;
    const items = splitActions(c);
    const name = label(c, 'Save');
    const icon = '<Icon icon={bookmarkIcon} />';
    const action =
      c.artwork === 'none'
        ? content(name)
        : c.artwork === 'icon only'
          ? icon
          : (c.trailing ? [content(name), icon] : [icon, content(name)]).join('\n');
    const imports = [
      "import { useState } from 'react';",
      importLine(
        'SplitButtonRoot, SplitButtonAction, SplitButtonTrigger, SplitButtonContent, SplitButtonItem',
        'split-button',
      ),
      ...iconImports('chevronDownIcon', 'chevron-down'),
      ...(c.artwork !== 'none' ? iconImports('bookmarkIcon', 'bookmark') : []),
      ...items.flatMap((item) => (item.symbol && item.iconPath ? iconImports(item.symbol, item.iconPath) : [])),
      importLine('Flow', 'layout'),
      importLine('Text', 'text'),
    ];
    const jsx = markup(
      'Flow',
      ['gap="sm"', 'align="center"'],
      markup(
        'SplitButtonRoot',
        [],
        markup(
          'SplitButtonAction',
          [
            attribute('type', c.nativeType, 'button'),
            flag('disabled', c.disabled),
            c.artwork === 'icon only' ? attribute('aria-label', name) : '',
            'onClick={() => setLastAction(' + JSON.stringify(name) + ')}',
          ],
          action,
        ) +
          '\n' +
          markup(
            'SplitButtonTrigger',
            [attribute('aria-label', splitTriggerName(c)), flag('disabled', c.disableMenu)],
            '<Icon icon={chevronDownIcon} />',
          ) +
          '\n' +
          markup(
            'SplitButtonContent',
            [attribute('aria-label', splitMenuName(c))],
            items
              .map((item) =>
                markup(
                  'SplitButtonItem',
                  [
                    attribute('aria-label', item.label),
                    attribute('aria-description', item.description, ''),
                    attribute('data-vf-text-value', item.label),
                    item.danger ? 'data-vf-menu-tone="danger"' : '',
                    flag('disabled', item.disabled),
                    'onSelect={() => setLastAction(' + JSON.stringify(item.label) + ')}',
                  ],
                  [
                    item.icon
                      ? markup(
                          'span',
                          ['data-vf-menu-leading=""', 'aria-hidden="true"'],
                          '<Icon icon={' + item.symbol + '} />',
                        )
                      : '',
                    markup(
                      'span',
                      ['data-vf-menu-label=""'],
                      [
                        content(item.label),
                        item.description
                          ? markup('span', ['data-vf-menu-description=""'], content(item.description))
                          : '',
                      ]
                        .filter(Boolean)
                        .join('\n'),
                    ),
                    item.shortcut
                      ? markup('span', ['data-vf-menu-trailing=""', 'aria-hidden="true"'], content(item.shortcut))
                      : '',
                  ]
                    .filter(Boolean)
                    .join('\n'),
                ),
              )
              .join('\n'),
          ),
      ) +
        '\n' +
        markup('Text', ['role="status"', 'variant="body-sm"', 'tone="secondary"'], '{lastAction}'),
    );
    return nativeActionSource(c.nativeType, imports, jsx, ["const [lastAction, setLastAction] = useState('');"]);
  },
} as const;
