import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Checkbox } from '@vyrnforge/react/checkbox';
import type { EditorProps } from './types.ts';
export function BooleanField({ field, value, disabled, id, description, describedBy, update }: EditorProps) {
  return <Flow gap="xs">
    <Flow as="label" direction="inline" gap="xs" align="center">
      <Checkbox id={id} disabled={disabled} checked={Boolean(value)} {...(describedBy ? { 'aria-describedby': describedBy } : {})}
        onChange={event => update(event.currentTarget.checked)} />
      <Text as="span">{field.label}</Text>
    </Flow>
    {description}
  </Flow>;
}
