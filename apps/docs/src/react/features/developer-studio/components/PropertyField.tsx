import { useId } from 'react';
import { Text } from '@vyrnforge/react/text';
import type { Field, Value } from '../../../../../playground-config.mjs';
import { useStudioActions, useStudioConfiguration } from '../state/StudioStateProvider.tsx';
import { BooleanField } from '../fields/BooleanField.tsx';
import { ChoiceField } from '../fields/ChoiceField.tsx';
import { NumberField } from '../fields/NumberField.tsx';
import { TextField } from '../fields/TextField.tsx';
import { VisualChoiceField } from '../fields/VisualChoiceField.tsx';
import { CollectionField } from '../fields/CollectionField.tsx';
import { Icon } from '@vyrnforge/react/icon';
import { infoIcon } from '@vyrnforge/icons/info';
import type { EditorProps } from '../fields/types.ts';

export function PropertyField({ field, disabled, compactHelp = false, visualCards = false, immediate = false, quietHelp = false, compactSize = false }: { field: Field; disabled: boolean; compactHelp?: boolean; visualCards?: boolean; immediate?: boolean; quietHelp?: boolean; compactSize?: boolean }) {
  const id = useId();
  const { config, revision } = useStudioConfiguration();
  const { update } = useStudioActions();
  const describedBy = field.description ? id + '-description' : undefined;
  const props: EditorProps = {
    field, config, id, value: config[field.key] ?? field.default,
    disabled: disabled || (field.available ? !field.available(config) : false), describedBy,
    description: field.description ? quietHelp ? <details className="vf-docs-field-help vf-docs-contextual-help">
      <summary aria-label={'Help for ' + field.label}><Icon icon={infoIcon} /></summary>
      <Text id={describedBy} variant="body-sm">{field.description}</Text>
    </details> : compactHelp ? <details className="vf-docs-field-help">
      <summary aria-label={'Help for ' + field.label}><Icon icon={infoIcon} /><Text as="span" variant="body-sm">Help</Text></summary>
      <Text id={describedBy} variant="body-sm">{field.description}</Text>
    </details> : <Text id={describedBy} variant="body-sm">{field.description}</Text> : null,
    update: (value: Value) => update(field.key, value),
  };
  // Expand only on explicit request, never on focus (which can move adjacent
  // controls during pointer activation). Keep the authored accessible description.
  switch (field.kind) {
    case 'collection': return <CollectionField key={revision} {...props} />;
    case 'boolean': return <BooleanField {...props} immediate={immediate} />;
    case 'choice': return field.visual ? <VisualChoiceField {...props} cards={visualCards} compactSize={compactSize} /> : <ChoiceField {...props} />;
    case 'number': return <NumberField {...props} />;
    case 'text': return <TextField {...props} />;
  }
}
