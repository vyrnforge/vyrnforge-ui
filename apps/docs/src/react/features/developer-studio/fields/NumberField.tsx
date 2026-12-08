import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Input } from '@vyrnforge/react/input';
import type { EditorProps } from './types.ts';

export function NumberField({ field, value, config, disabled, id, description, describedBy, update }: EditorProps) {
  const max = field.maxFor ? Math.min(field.max ?? Infinity, field.maxFor(config)) : field.max;
  return <Flow gap="xs" className="vf-docs-playground-field">
    <label htmlFor={id}><Text as="span" variant="body-sm">{field.label}</Text></label>
    <Input id={id} disabled={disabled} type="number" value={Number(value)} {...(describedBy ? { 'aria-describedby': describedBy } : {})}
      {...(field.min === undefined ? {} : { min: field.min })} {...(max === undefined ? {} : { max })}
      {...(field.step === undefined ? {} : { step: field.step })}
      onChange={event => { const next = event.currentTarget.valueAsNumber; if (Number.isFinite(next)) update(next); }} />
    {description}
  </Flow>;
}
