import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import type { Field } from '../../../../../playground-config.mjs';
import { useStudioConfiguration } from '../state/StudioStateProvider.tsx';
import { PropertyField } from './PropertyField.tsx';

/** One placement for frequently adjusted authored fields. No separate state. */
export function QuickControls({ id, fields, ready }: { id: string; fields: readonly Field[]; ready: boolean }) {
  const { config } = useStudioConfiguration();
  const visible = fields.filter(field => !field.hideWhenUnavailable || !field.available || field.available(config));
  const sizes = visible.filter(field => field.visual === 'control-size');
  const states = visible.filter(field => field.kind === 'boolean');
  if (!visible.length) return null;
  return <Flow as="section" id={id} gap="sm" className="vf-docs-quick-controls" aria-label="Preview controls">
    {sizes.map(field => <PropertyField key={field.key} field={field} disabled={!ready} compactHelp visualCards quietHelp compactSize />)}
    {states.length > 0 && <Flow gap="xs" className="vf-docs-quick-states">
      <Text as="span" variant="label-md">States</Text>
      <Flow direction="inline" wrap="wrap" gap="md">
        {[...states].sort((a,b) => Number(b.key === 'loading') - Number(a.key === 'loading')).map(field => <PropertyField key={field.key} field={field} disabled={!ready} compactHelp immediate quietHelp />)}
      </Flow>
    </Flow>}
  </Flow>;
}
