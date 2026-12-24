import { Text, type TextVariant } from '@vyrnforge/react/text';
import type { SelectOptionData, SelectOptionGroup } from '@vyrnforge/react/select';

export function typographyRoleGroups(options: readonly SelectOptionData[]): SelectOptionGroup[] {
  const groups = new Map<string, SelectOptionData[]>();
  for (const option of options) {
    const role = option.value.split('-')[0] ?? '';
    const label = role === 'default' ? 'Component default' : role === 'caption' || role === 'overline' ? 'Supporting text' : role.charAt(0).toUpperCase() + role.slice(1);
    const entries = groups.get(label) ?? [];
    entries.push(option);
    groups.set(label, entries);
  }
  return [...groups].map(([label, entries]) => ({ label, options: entries }));
}

export function renderTypographyRole(option: SelectOptionData) {
  const variant = option.value === 'default' ? 'body-md' : option.value as TextVariant;
  return <span className="vf-docs-type-option">
    <Text as="span" aria-hidden="true" variant={variant}>{variant.startsWith('display-') ? 'A' : 'Aa'}</Text>
    <Text as="span" variant="body-sm">{option.label}</Text>
  </span>;
}
