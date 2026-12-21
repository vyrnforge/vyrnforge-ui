import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Input } from '@vyrnforge/react/input';
import type { EditorProps } from './types.ts';

export function NumberField({ field, value, resolvedMin: min, resolvedMax: max, resolvedStep = field.step, disabled, id, description, describedBy, update, compact = false }: EditorProps & { compact?: boolean }) {
  return <Flow gap="xs" className="vf-docs-playground-field">
    <label htmlFor={id}><Text as="span" variant={compact ? 'label-md' : 'body-sm'}>{field.label}</Text></label>
    <Input id={id} fullWidth {...(compact && { fieldSize: 'sm' as const })} disabled={disabled} type="number" value={Number(value)} {...(describedBy ? { 'aria-describedby': describedBy } : {})}
      {...(min === undefined ? {} : { min })} {...(max === undefined ? {} : { max })}
      {...(resolvedStep === undefined ? {} : { step: resolvedStep })}
      onChange={event => { const next = event.currentTarget.valueAsNumber; if (Number.isFinite(next)) update(next); }} />
    {description}
  </Flow>;
}
