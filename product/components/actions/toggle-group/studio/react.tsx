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
} from '../../../../../tooling/studio/authoring.tsx';
import { useState } from 'react';
import { checkIcon } from '@vyrnforge/icons/check';
import { heartIcon } from '@vyrnforge/icons/heart';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { userIcon } from '@vyrnforge/icons/user';
import { Icon } from '@vyrnforge/react/icon';
import { Text } from '@vyrnforge/react/text';
import { ToggleGroupRoot, ToggleGroupItem } from '@vyrnforge/react/toggle-group';
type ToggleConfig = Configuration & {
  type: 'single' | 'multiple';
  controlled: boolean;
  requiredSelection: boolean;
  artwork: string;
  size: string;
  groupName: string;
  items: readonly CollectionItem[];
};
import { Flow } from '@vyrnforge/react/layout';
const toggleIcons = { bookmark: bookmarkIcon, heart: heartIcon, check: checkIcon, user: userIcon };
// Preserve each choice's identity as labels and public values are edited.
function toggleChoices(c: ToggleConfig) {
  const reserved = new Set(c.items.map((item) => String(item.values.value ?? '').trim()).filter(Boolean));
  const used = new Set<string>();
  return c.items.map((item, index) => {
    let value = String(item.values.value ?? '').trim();
    if (!value || used.has(value)) {
      value = item.id;
      let suffix = 1;
      while (reserved.has(value) || used.has(value)) value = item.id + '-' + suffix++;
    }
    used.add(value);
    const iconPath =
      item.values.icon === 'heart' || item.values.icon === 'bookmark' || item.values.icon === 'user'
        ? item.values.icon
        : 'check';
    return {
      id: item.id,
      value,
      label: String(item.values.label ?? '').trim() || 'Choice ' + (index + 1),
      disabled: item.values.disabled === true,
      ariaDisabled: item.values.ariaDisabled === true,
      selected: item.values.selected === true,
      iconPath,
      icon: toggleIcons[iconPath],
      symbol: iconPath + 'Icon',
      adjusted: value !== String(item.values.value ?? '').trim(),
    };
  });
}
function reconcileToggleChoices(items: readonly CollectionItem[], c: Configuration) {
  if (c.type === 'multiple') return items;
  let selected = false;
  const reconciled = items.map((item) => {
    if (!item.values.selected) return item;
    if (!selected) {
      selected = true;
      return item;
    }
    return { ...item, values: { ...item.values, selected: false } };
  });
  // Required selection is consumer policy, not a component prop. Establish
  // one initial value, preferring an enabled choice when available.
  if (!selected && c.controlled && c.requiredSelection) {
    const first = reconciled.find((item) => !item.values.disabled && !item.values.ariaDisabled) ?? reconciled[0];
    return reconciled.map((item) =>
      item.id === first?.id ? { ...item, values: { ...item.values, selected: true } } : item,
    );
  }
  return reconciled;
}
function groupValue(c: ToggleConfig, items: ReturnType<typeof toggleChoices>) {
  const selected = items.filter((item) => item.selected).map((item) => item.value);
  return c.type === 'single' ? (selected[0] ?? '') : selected;
}
const groupName = (c: ToggleConfig) => c.groupName.trim() || 'Period';
function ToggleGroupPreview({ config, update, report }: PreviewProps) {
  const c = config as ToggleConfig;
  const items = toggleChoices(c);
  const iconOnly = c.artwork === 'icon only';
  const value = groupValue(c, items);
  const signature = (next: string | string[]) => JSON.stringify([c.type, c.controlled, next]);
  const [snapshot, setSnapshot] = useState(() => ({ observed: signature(value), initial: value, revision: 0 }));
  // Native uncontrolled state is not replaced on activation. A change in
  // authored selection, identity or ownership intentionally starts a fresh specimen.
  if (snapshot.observed !== signature(value)) {
    setSnapshot({ observed: signature(value), initial: value, revision: snapshot.revision + 1 });
  }
  const onValueChange = (next: string | string[]) => {
    report?.('onValueChange', { value: next });
    if (c.controlled && c.type === 'single' && c.requiredSelection && next === '') return;
    const selected = new Set(Array.isArray(next) ? next : next ? [next] : []);
    const ids = new Set(items.filter((item) => selected.has(item.value)).map((item) => item.id));
    const nextItems = c.items.map((item) => ({ ...item, values: { ...item.values, selected: ids.has(item.id) } }));
    const ordered = items.filter((item) => selected.has(item.value)).map((item) => item.value);
    const observed = c.type === 'single' ? (ordered[0] ?? '') : ordered;
    setSnapshot((previous) => ({ ...previous, observed: signature(observed) }));
    update('items', nextItems);
  };
  const choiceProps = Array.isArray(value)
    ? {
        type: 'multiple' as const,
        ...(c.controlled ? { value } : { defaultValue: Array.isArray(snapshot.initial) ? snapshot.initial : value }),
      }
    : {
        type: 'single' as const,
        ...(c.controlled
          ? { value }
          : { defaultValue: typeof snapshot.initial === 'string' ? snapshot.initial : value }),
      };
  return (
    <Flow gap="sm" align="center">
      <ToggleGroupRoot
        key={snapshot.revision}
        {...choiceProps}
        aria-label={groupName(c)}
        data-vf-control-size={c.size === 'inherit' ? undefined : c.size}
        onValueChange={onValueChange}
      >
        {items.map((item) => (
          <ToggleGroupItem
            key={item.id}
            value={item.value}
            disabled={item.disabled}
            aria-disabled={item.ariaDisabled || undefined}
            {...(iconOnly ? { 'data-vf-icon-only': '', 'aria-label': item.label } : {})}
          >
            {c.artwork !== 'none' ? <Icon icon={item.icon} /> : null}
            {iconOnly ? null : item.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroupRoot>
      {items.some((item) => item.adjusted) ? (
        <Text role="status" variant="body-sm" tone="secondary">
          Blank or duplicate values use a unique item ID in the preview and generated source.
        </Text>
      ) : null}
    </Flow>
  );
}
export default {
  studio: true,
  reportsValueChanges: true,
  configurationRules: {
    requiredSelection: {
      available: (c: Configuration) => c.type === 'single' && c.controlled === true,
      hideWhenUnavailable: true,
    },
    items: {
      normalizeItems: reconcileToggleChoices,
      itemRules: {
        ariaDisabled: { available: (item: Configuration) => item.disabled !== true, hideWhenUnavailable: true },
      },
    },
  },
  Preview: ToggleGroupPreview,
  source: (configuration: Configuration) => {
    const c = configuration as ToggleConfig;
    const items = toggleChoices(c);
    const iconOnly = c.artwork === 'icon only';
    const initial = JSON.stringify(groupValue(c, items));
    return snippet(
      [
        ...(c.controlled ? ["import { useState } from 'react';"] : []),
        importLine('ToggleGroupRoot, ToggleGroupItem', 'toggle-group'),
        ...(c.artwork !== 'none' ? items.flatMap((item) => iconImports(item.symbol, item.iconPath)) : []),
      ],
      markup(
        'ToggleGroupRoot',
        [
          attribute('type', c.type),
          c.controlled ? 'value={value}' : 'defaultValue={' + initial + '}',
          c.controlled
            ? c.requiredSelection && c.type === 'single'
              ? 'onValueChange={next => { if (next) setValue(next); }}'
              : 'onValueChange={setValue}'
            : '',
          attribute('aria-label', groupName(c)),
          attribute('data-vf-control-size', c.size, 'inherit'),
        ],
        items
          .map((item) =>
            markup(
              'ToggleGroupItem',
              [
                attribute('value', item.value),
                flag('disabled', item.disabled),
                item.ariaDisabled ? 'aria-disabled={true}' : '',
                iconOnly ? attribute('data-vf-icon-only', '') : '',
                iconOnly ? attribute('aria-label', item.label) : '',
              ],
              [c.artwork !== 'none' ? '<Icon icon={' + item.symbol + '} />' : '', iconOnly ? '' : content(item.label)]
                .filter(Boolean)
                .join('\n'),
            ),
          )
          .join('\n'),
      ),
      c.controlled
        ? {
            setup: [
              'const [value, setValue] = useState' +
                (c.type === 'multiple' ? '<string[]>' : '<string>') +
                '(' +
                initial +
                ');',
            ],
          }
        : {},
    );
  },
} as const;
