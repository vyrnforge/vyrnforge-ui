import { useId } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Input } from '@vyrnforge/react/input';
import { Radio } from '@vyrnforge/react/radio';
import { Checkbox } from '@vyrnforge/react/checkbox';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { SegmentedControlRoot, SegmentedControlItem } from '@vyrnforge/react/segmented-control';
import type { Field } from '../../../../../playground-config.mjs';
import { useStudioActions, useStudioConfiguration } from '../state/StudioStateProvider.tsx';

export function PropertyField({ field, disabled }: { field: Field; disabled: boolean }) {
  const id = useId();
  const { config } = useStudioConfiguration();
  const { update } = useStudioActions();
  const value = config[field.key] ?? field.default;
  const locked = disabled || (field.available ? !field.available(config) : false);
  const description = field.description ? <Text id={id + '-description'} variant="body-sm">{field.description}</Text> : null;
  const common = { id, disabled: locked, ...(description ? { 'aria-describedby': id + '-description' } : {}) };
  const options = field.options ?? [];

  if (field.kind === 'boolean') return (
    <Flow gap="xs">
      <Flow as="label" direction="inline" gap="xs" align="center">
        <Checkbox {...common} checked={Boolean(value)} onChange={event => update(field.key, event.currentTarget.checked)} />
        <Text as="span">{field.label}</Text>
      </Flow>
      {description}
    </Flow>
  );
  if (field.kind === 'choice' && options.length <= 3 && options.every(option => option.label.length <= 10)) return (
    <Flow gap="xs" className="vf-docs-playground-field">
      <Text as="span" id={id + '-label'} variant="body-sm">{field.label}</Text>
      <SegmentedControlRoot value={String(value)} name={id} aria-labelledby={id + '-label'}
        {...(description ? { 'aria-describedby': id + '-description' } : {})} onValueChange={next => update(field.key, next)}>
        {options.map(option => <SegmentedControlItem key={option.value} value={option.value} disabled={locked}>{option.label}</SegmentedControlItem>)}
      </SegmentedControlRoot>
      {description}
    </Flow>
  );
  if (field.kind === 'choice' && options.length <= 4) return (
    <Flow as="fieldset" gap="xs" disabled={locked} className="vf-docs-playground-field"
      {...(description ? { 'aria-describedby': id + '-description' } : {})}
      style={{ border: 0, margin: 0, padding: 0, minInlineSize: 0 }}>
      <legend><Text as="span" variant="body-sm">{field.label}</Text></legend>
      <Flow direction="inline" wrap="wrap" gap="sm" align="center">
        {options.map(option => <Flow as="label" key={option.value} direction="inline" gap="xs" align="center">
          <Radio name={id} value={option.value} checked={value === option.value} onChange={() => update(field.key, option.value)} />
          <Text as="span" variant="body-sm">{option.label}</Text>
        </Flow>)}
      </Flow>
      {description}
    </Flow>
  );
  const max = field.maxFor ? Math.min(field.max ?? Infinity, field.maxFor(config)) : field.max;
  return (
    <Flow gap="xs" className="vf-docs-playground-field">
      <label htmlFor={id}><Text as="span" variant="body-sm">{field.label}</Text></label>
      {field.kind === 'choice' ? (
        <NativeSelect {...common} value={String(value)} onChange={event => update(field.key, event.currentTarget.value)}>
          {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </NativeSelect>
      ) : (
        <Input {...common} type={field.kind === 'number' ? 'number' : 'text'} value={typeof value === 'number' ? value : String(value)}
          {...(field.min === undefined ? {} : { min: field.min })}
          {...(max === undefined ? {} : { max })}
          {...(field.step === undefined ? {} : { step: field.step })}
          onChange={event => {
            const next = field.kind === 'number' ? event.currentTarget.valueAsNumber : event.currentTarget.value;
            if (typeof next !== 'number' || Number.isFinite(next)) update(field.key, next);
          }} />
      )}
      {description}
    </Flow>
  );
}
