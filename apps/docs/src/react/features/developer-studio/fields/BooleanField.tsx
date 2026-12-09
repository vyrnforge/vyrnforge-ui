import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Checkbox } from '@vyrnforge/react/checkbox';
import { Switch } from '@vyrnforge/react/switch';
import type { EditorProps } from './types.ts';
export function BooleanField({ field, value, disabled, id, description, describedBy, update, immediate = false }: EditorProps & { immediate?: boolean }) {
  if (immediate) return <Flow gap="xs" className="vf-docs-boolean-editor">
    <Switch id={id} size="sm" label={field.label} disabled={disabled} checked={Boolean(value)}
      {...(describedBy ? { 'aria-describedby': describedBy } : {})} onCheckedChange={update} />
    {description}
  </Flow>;
  return <Flow gap="xs" className="vf-docs-boolean-editor">
    <Flow as="label" direction="inline" gap="xs" align="center">
      <Checkbox id={id} disabled={disabled} checked={Boolean(value)} {...(describedBy ? { 'aria-describedby': describedBy } : {})}
        onChange={event => update(event.currentTarget.checked)} />
      <Text as="span">{field.label}</Text>
    </Flow>
    {description}
  </Flow>;
}
