import { memo, useId } from 'react';
import type { Field, Value } from '../../../../../playground-config.mjs';
import { useStudioActions, useStudioSelector } from '../state/StudioStateProvider.tsx';
import { fieldAvailable, editorMinimum, editorMaximum, editorStep, editorSampleLabel } from '../state/field-state.ts';
import { CollectionField } from '../fields/CollectionField.tsx';
import { ScalarFieldEditor, fieldDescription } from '../fields/ScalarFieldEditor.tsx';
import type { FieldPresentation } from '../fields/ScalarFieldEditor.tsx';
import type { EditorProps } from '../fields/types.ts';

export const PropertyField = memo(function PropertyField({ field, disabled, ...presentation }: { field: Field; disabled: boolean } & FieldPresentation) {
  const id = useId();
  const value = useStudioSelector(({config}) => config[field.key] ?? field.default);
  const available = useStudioSelector(({config}) => fieldAvailable(field, config));
  const revision = useStudioSelector(state => field.kind === 'collection' ? state.revision : 0);
  const resolvedMin = useStudioSelector(({config}) => editorMinimum(field, config));
  const resolvedMax = useStudioSelector(({config}) => editorMaximum(field, config));
  const resolvedStep = useStudioSelector(({config}) => editorStep(field, config));
  const sampleLabel = useStudioSelector(({config}) => editorSampleLabel(field, config));
  const { update } = useStudioActions();
  const props: EditorProps = {
    field, id, value, resolvedMin, resolvedMax, resolvedStep, sampleLabel,
    disabled: disabled || !available,
    ...fieldDescription(field, id, presentation),
    update: (value: Value) => update(field.key, value),
  };
  return field.kind === 'collection'
    ? <CollectionField key={revision} {...props} presentation={presentation} />
    : <ScalarFieldEditor {...props} presentation={presentation} />;
});
