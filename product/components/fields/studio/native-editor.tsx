import type { ReactNode } from 'react';
import type { InputProps } from '@vyrnforge/react/input';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import {
  attribute, content, flag, importLine, label, markup, snippet,
} from '../../../../tooling/studio/authoring.tsx';

export type EditorValues = {
  label: string;
  placeholder: string;
  initial: string;
  variant: NonNullable<InputProps['variant']>;
  fieldSize: NonNullable<InputProps['fieldSize']> | 'inherit';
  textAlign: NonNullable<InputProps['textAlign']>;
  fullWidth: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  invalid: boolean;
};

type EditorName = 'Input' | 'Textarea';

const errorMessage = 'The value is invalid. Check the entry and try again.';

export function editorLabel(values: { label: string; required: boolean }, fallback: string) {
  return label(values, fallback) + (values.required ? ' (required)' : '');
}

export function editorProps(values: EditorValues, id?: string) {
  return {
    placeholder: values.placeholder,
    defaultValue: values.initial,
    variant: values.variant,
    ...(values.fieldSize === 'inherit' ? {} : { fieldSize: values.fieldSize }),
    textAlign: values.textAlign,
    fullWidth: values.fullWidth,
    disabled: values.disabled,
    readOnly: values.readOnly,
    required: values.required,
    'aria-invalid': values.invalid || undefined,
    'aria-describedby': values.invalid && id ? id + '-error' : undefined,
  };
}

export function LabeledEditor({ id, title, fullWidth, invalid, children }: {
  id: string;
  title: string;
  fullWidth?: boolean;
  invalid?: boolean;
  children: ReactNode;
}) {
  return (
    <Flow gap="xs" style={{ maxInlineSize: '100%', inlineSize: fullWidth ? '100%' : undefined }}>
      <label htmlFor={id}><Text variant="label-md">{title}</Text></label>
      {children}
      {invalid && <Text as="p" id={id + '-error'} variant="body-sm" tone="danger">{errorMessage}</Text>}
    </Flow>
  );
}

export function labeledSource(componentImport: string, title: string, control: string, invalid = false) {
  return snippet([
    "import { useId } from 'react';", componentImport, importLine('Flow', 'layout'), importLine('Text', 'text'),
  ], markup('Flow', ['gap="xs"'], [
    markup('label', ['htmlFor={id}'], markup('Text', ['variant="label-md"'], content(title))),
    control,
    invalid && markup('Text', ['as="p"', "id={id + '-error'}", 'variant="body-sm"', 'tone="danger"'], errorMessage),
  ].filter(Boolean).join('\n')), { setup: ['const id = useId();'] });
}

export function editorSource(name: EditorName, values: EditorValues, attributes: string[]) {
  const props = editorProps(values);
  const control = markup(name, [
    'id={id}', attribute('placeholder', props.placeholder, ''), attribute('defaultValue', props.defaultValue, ''),
    ...attributes, attribute('variant', props.variant, 'outlined'), attribute('fieldSize', props.fieldSize),
    attribute('textAlign', props.textAlign, 'start'), flag('fullWidth', props.fullWidth),
    flag('disabled', props.disabled), flag('readOnly', props.readOnly), flag('required', props.required),
    props['aria-invalid'] && 'aria-invalid="true"', props['aria-invalid'] && "aria-describedby={id + '-error'}",
  ]);
  return labeledSource(importLine(name, name.toLowerCase()), editorLabel(values, name), control, values.invalid);
}
