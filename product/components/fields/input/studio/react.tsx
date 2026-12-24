import { useId } from 'react';
import { Input, type InputProps } from '@vyrnforge/react/input';
import { attribute, measurementSpecimen, type Configuration, type PreviewProps } from '../../../../../tooling/studio/authoring.tsx';
import { editorLabel, editorProps, editorSource, LabeledEditor, type EditorValues } from '../../studio/native-editor.tsx';

type InputConfig = Configuration & EditorValues & { type: NonNullable<InputProps['type']> };

export default {
  studio: true,
  compactPresets: true,
  measurementZoom: '2',
  measurementControls: () => ['variant', 'fieldSize'],
  Preview({ config, report }: PreviewProps) {
    const values = config as InputConfig;
    const id = useId();
    const input = (
      <Input
        {...editorProps(values, id)}
        id={id}
        key={JSON.stringify([values.type, values.initial])}
        type={values.type}
        onChange={event => report?.('onChange', { length: event.currentTarget.value.length })}
      />
    );
    return (
      <LabeledEditor id={id} title={editorLabel(values, 'Input')} fullWidth={values.fullWidth} invalid={values.invalid}>
        {values.fullWidth ? input : measurementSpecimen(input)}
      </LabeledEditor>
    );
  },
  source(config: Configuration) {
    const values = config as InputConfig;
    return editorSource('Input', values, [attribute('type', values.type, 'text')]);
  },
};
