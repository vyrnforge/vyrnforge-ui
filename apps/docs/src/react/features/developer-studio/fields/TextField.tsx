import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Input } from '@vyrnforge/react/input';
import type { EditorProps } from './types.ts';

export function TextField({ field, value, disabled, id, description, describedBy, update, compact = false }: EditorProps & { compact?: boolean }) {
  return <Flow gap="xs" className="vf-docs-playground-field">
    <label htmlFor={id}><Text as="span" variant={compact ? 'label-md' : 'body-sm'}>{field.label}</Text></label>
    <Input id={id} fullWidth {...(compact && { fieldSize: 'sm' as const })} disabled={disabled} type="text" value={String(value)} {...(describedBy ? { 'aria-describedby': describedBy } : {})}
      onChange={event => update(event.currentTarget.value)} />{description}
  </Flow>;
}
