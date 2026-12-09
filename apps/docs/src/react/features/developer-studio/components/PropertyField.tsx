import { useId } from 'react';
import type { Field, Value } from '../../../../../playground-config.mjs';
import { useStudioActions, useStudioConfiguration } from '../state/StudioStateProvider.tsx';
import { CollectionField } from '../fields/CollectionField.tsx';
import { ScalarFieldEditor, fieldDescription } from '../fields/ScalarFieldEditor.tsx';
import type { FieldPresentation } from '../fields/ScalarFieldEditor.tsx';
import type { EditorProps } from '../fields/types.ts';

export function PropertyField({ field, disabled, ...presentation }: { field: Field; disabled: boolean } & FieldPresentation) {
  const id = useId();
  const { config, revision } = useStudioConfiguration();
  const { update } = useStudioActions();
  const props: EditorProps = {
    field, config, id, value: config[field.key] ?? field.default,
    disabled: disabled || (field.available ? !field.available(config) : false),
    ...fieldDescription(field, id, presentation),
    update: (value: Value) => update(field.key, value),
  };
  return field.kind === 'collection'
    ? <CollectionField key={revision} {...props} presentation={presentation} />
    : <ScalarFieldEditor {...props} presentation={presentation} />;
}
