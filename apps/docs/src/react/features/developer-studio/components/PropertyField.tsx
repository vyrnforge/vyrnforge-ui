import { useId } from 'react';
import { Text } from '@vyrnforge/react/text';
import type { Field, Value } from '../../../../../playground-config.mjs';
import { useStudioActions, useStudioConfiguration } from '../state/StudioStateProvider.tsx';
import { BooleanField } from '../fields/BooleanField.tsx';
import { ChoiceField } from '../fields/ChoiceField.tsx';
import { NumberField } from '../fields/NumberField.tsx';
import { TextField } from '../fields/TextField.tsx';
import type { EditorProps } from '../fields/types.ts';

export function PropertyField({ field, disabled }: { field: Field; disabled: boolean }) {
  const id = useId();
  const { config } = useStudioConfiguration();
  const { update } = useStudioActions();
  const describedBy = field.description ? id + '-description' : undefined;
  const props: EditorProps = {
    field, config, id, value: config[field.key] ?? field.default,
    disabled: disabled || (field.available ? !field.available(config) : false), describedBy,
    description: field.description ? <Text id={describedBy} variant="body-sm">{field.description}</Text> : null,
    update: (value: Value) => update(field.key, value),
  };
  switch (field.kind) {
    case 'boolean': return <BooleanField {...props} />;
    case 'choice': return <ChoiceField {...props} />;
    case 'number': return <NumberField {...props} />;
    case 'text': return <TextField {...props} />;
  }
}
