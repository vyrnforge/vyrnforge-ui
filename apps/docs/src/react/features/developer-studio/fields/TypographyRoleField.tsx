import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import type { TextVariant } from '@vyrnforge/react/text';
import { Select } from '@vyrnforge/react/select';
import type { SelectOptionData, SelectOptionGroup } from '@vyrnforge/react/select';
import type { EditorProps } from './types.ts';

/** The shared Text component renders the real token role, never an invented font scale. */
export function TypographyRoleField({field,value,disabled,id,description,describedBy,update}: EditorProps) {
  const groups = new Map<string, SelectOptionData[]>();
  for (const option of field.options ?? []) {
    const role = option.value.split('-')[0] ?? '';
    const label = role === 'default' ? 'Component default' : role === 'caption' || role === 'overline' ? 'Supporting text' : role.charAt(0).toUpperCase() + role.slice(1);
    const entries = groups.get(label) ?? [];
    entries.push(option);
    groups.set(label, entries);
  }
  const options: SelectOptionGroup[] = [...groups].map(([label, options]) => ({label, options}));
  return <Flow gap="xs" className="vf-docs-playground-field">
    <Select id={id} label={field.label} value={String(value)} disabled={disabled} options={options} fullWidth maxPopupHeight="min(24rem, 60dvh)"
      {...(describedBy ? {'aria-describedby':describedBy} : {})}
      onValueChange={next => { if (next) update(next); }}
      renderOption={option => <span className="vf-docs-type-option">
        <span className="vf-docs-type-option-sample" aria-hidden="true">{option.value === 'default' ? <span>Aa</span> : <Text as="span" variant={option.value as TextVariant}>Aa</Text>}</span>
        <span className="vf-docs-type-option-label"><Text as="span" variant="body-sm">{option.label}</Text></span>
      </span>} />
    {description}
  </Flow>;
}
