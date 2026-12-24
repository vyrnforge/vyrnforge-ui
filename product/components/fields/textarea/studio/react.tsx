import { useId } from 'react';
import { Textarea } from '@vyrnforge/react/textarea';
import type { Configuration, PreviewProps } from '../../../../../tooling/studio/authoring.tsx';
import { editorLabel, editorProps, editorSource, LabeledEditor, type EditorValues } from '../../studio/native-editor.tsx';
import { multilineAttributes, multilineSizing, type MultilineValues } from '../../studio/multiline.ts';

type TextareaConfig = Configuration & EditorValues & MultilineValues & { autosize: boolean };

const autosizeOnly = { available: (config: Configuration) => Boolean(config.autosize), hideWhenUnavailable: true };

export default {
  studio: true,
  compactPresets: true,
  measurementControls: () => ['variant', 'fieldSize'],
  configurationRules: {
    rows: { available: (config: Configuration) => !config.autosize, hideWhenUnavailable: true },
    minRows: autosizeOnly,
    maxRows: autosizeOnly,
  },
  Preview({ config, report }: PreviewProps) {
    const values = config as TextareaConfig;
    const id = useId();
    return (
      <LabeledEditor id={id} title={editorLabel(values, 'Textarea')} fullWidth={values.fullWidth} invalid={values.invalid}>
        <Textarea
          {...editorProps(values, id)}
          {...multilineSizing(values, values.autosize)}
          id={id}
          key={values.initial}
          onChange={event => report?.('onChange', { length: event.currentTarget.value.length })}
        />
      </LabeledEditor>
    );
  },
  source(config: Configuration) {
    const values = config as TextareaConfig;
    return editorSource('Textarea', values, multilineAttributes(multilineSizing(values, values.autosize)));
  },
};
