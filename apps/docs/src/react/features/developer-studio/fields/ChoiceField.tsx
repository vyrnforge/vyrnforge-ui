import { renderTypographyRole, typographyRoleGroups } from './TypographyRoleOptions.tsx';
import { ChoiceGlyph } from './ChoiceGlyph.tsx';
import { Autocomplete } from '@vyrnforge/react/combobox';
import { matchesIcon } from '../../icons/icon-search.ts';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Radio } from '@vyrnforge/react/radio';
import { Select, type SelectOptionData } from '@vyrnforge/react/select';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { SegmentedControlRoot, SegmentedControlItem } from '@vyrnforge/react/segmented-control';
import type { EditorProps } from './types.ts';

export function ChoiceField({ field, value, disabled, id, description, describedBy, update, inline = false }: EditorProps & { inline?: boolean }) {
  const options = field.options ?? [];
  const a11y = describedBy ? { 'aria-describedby': describedBy } : {};
  if (field.editor === 'icon') return (
    <Autocomplete id={id} label={field.label} options={options} value={String(value)}
      disabled={disabled} emptyText="No matching icons" fullWidth
      filterOptions={(items, query) => items.filter(item => matchesIcon(item.value, query))}
      onValueChange={name => { if (name) update(name); }} />
  );
  const typography = field.visual === 'typography-role';
  if (typography || field.editor === 'select' || (inline && (field.visual === 'tone' || field.visual === 'action-variant' || field.key === 'elevation'))) {
    const tone = field.visual === 'tone' || field.key === 'tone';
    return <Flow direction={inline ? 'inline' : 'block'} align={inline ? 'center' : 'stretch'} gap="xs" className="vf-docs-playground-field">
      <Select id={id} label={field.label} value={String(value)} options={typography ? typographyRoleGroups(options) : options}
        disabled={disabled} fullWidth {...a11y}
        labelPlacement={inline ? 'inline' : 'outside'} fieldSize={inline ? 'sm' : 'md'}
        popupWidth={inline && !typography ? 'trigger' : 'content'}
        {...(typography && { maxPopupHeight: 'min(24rem, 60dvh)', renderOption: renderTypographyRole })}
        {...(tone && {
          leading: <ChoiceGlyph kind="tone" value={String(value)} />,
          renderOption: (option: SelectOptionData) => <span className="vf-docs-tone-option">
            <ChoiceGlyph kind="tone" value={option.value} />{option.label}
          </span>,
        })}
        onValueChange={next => { if (next) update(next); }} />
      {description}
    </Flow>;
  }
  if (field.key !== 'nativeType' && options.length <= 3 && options.every(option => option.label.length <= 10)) return (
    <Flow gap="xs" className="vf-docs-playground-field">
      <Text as="span" id={id + '-label'} variant="body-sm">{field.label}</Text>
      <SegmentedControlRoot value={String(value)} name={id} aria-labelledby={id + '-label'} {...a11y} onValueChange={update}>
        {options.map(option => <SegmentedControlItem key={option.value} value={option.value} disabled={disabled}>{option.label}</SegmentedControlItem>)}
      </SegmentedControlRoot>{description}
    </Flow>
  );
  if (field.key !== 'nativeType' && options.length <= 4) return (
    <Flow as="fieldset" gap="xs" disabled={disabled} className="vf-docs-playground-field" {...a11y} style={{ border: 0, margin: 0, padding: 0, minInlineSize: 0 }}>
      <legend><Text as="span" variant="body-sm">{field.label}</Text></legend>
      <Flow direction="inline" wrap="wrap" gap="sm" align="center">
        {options.map(option => <Flow as="label" key={option.value} direction="inline" gap="xs" align="center">
          <Radio name={id} value={option.value} checked={value === option.value} onChange={() => update(option.value)} />
          <Text as="span" variant="body-sm">{option.label}</Text>
        </Flow>)}
      </Flow>{description}
    </Flow>
  );
  return <Flow gap="xs" className="vf-docs-playground-field">
    <label htmlFor={id}><Text as="span" variant="body-sm">{field.label}</Text></label>
    <NativeSelect id={id} fullWidth {...(inline && { fieldSize: 'sm' as const })} disabled={disabled} value={String(value)} {...a11y} onChange={event => update(event.currentTarget.value)}>
      {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </NativeSelect>{description}
  </Flow>;
}
