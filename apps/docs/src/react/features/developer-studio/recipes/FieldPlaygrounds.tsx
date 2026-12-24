import type { InputProps } from '@vyrnforge/react/input';
import type { TextareaProps } from '@vyrnforge/react/textarea';
import { TextField, type TextFieldProps, type TextFieldInputProps } from '@vyrnforge/react/text-field';
import { useState, type ComponentProps, type ChangeEvent } from 'react';
import { Icon } from '@vyrnforge/react/icon';
import { userIcon } from '@vyrnforge/icons/user';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../build-support/studio-configuration.mjs';
import textFieldStudio from '../../../../../../../product/components/composite-widgets/compound-fields/text-field/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, markup, snippet, iconImports } from './helpers.tsx';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type NativeFieldValues = {
  label: string; placeholder: string; initial: string; disabled: boolean; readOnly: boolean; required: boolean; invalid: boolean;
  variant: NonNullable<InputProps['variant']>; fieldSize: NonNullable<InputProps['fieldSize']> | 'inherit';
  fullWidth: boolean; textAlign: NonNullable<InputProps['textAlign']>; type: NonNullable<InputProps['type']>;
  autosize: boolean; rows: number; minRows: number; maxRows: number; resize: NonNullable<TextareaProps['resize']> | 'native';
};
type TextConfig = Configuration & Omit<NativeFieldValues, 'type' | 'variant'> & {
  type: NonNullable<TextFieldInputProps['type']>; variant: NonNullable<TextFieldInputProps['variant']>;
  labelPlacement: NonNullable<TextFieldInputProps['labelPlacement']>; status: NonNullable<TextFieldInputProps['status']> | 'none';
  description: string; error: string; prefix: string; suffix: string; editingMode: 'single' | 'multiline' | 'autosize'; leadingIcon: boolean;
};
function textFieldProps(config: TextConfig): TextFieldProps {
  const common = {
    label: label(config, 'Text field'), placeholder: config.placeholder,
    ...(config.description ? { description: config.description } : {}), ...(config.error ? { error: config.error } : {}),
    variant: config.variant, labelPlacement: config.labelPlacement,
    ...(config.fieldSize === 'inherit' ? {} : { fieldSize: config.fieldSize }), fullWidth: config.fullWidth,
    textAlign: config.textAlign, disabled: config.disabled, readOnly: config.readOnly, required: config.required,
    ...(config.prefix ? { prefix: config.prefix } : {}), ...(config.suffix ? { suffix: config.suffix } : {}),
    ...(config.status === 'none' ? {} : { status: config.status }),
    ...(config.leadingIcon ? { leading: <Icon icon={userIcon} /> } : {}),
  };
  const resize = config.resize === 'native' ? {} : { resize: config.resize };
  if (config.editingMode === 'autosize') return { ...common, autosize: true, minRows: Number(config.minRows), maxRows: Number(config.maxRows), ...resize };
  if (config.editingMode === 'multiline') return { ...common, multiline: true, rows: Number(config.rows), ...resize };
  return { ...common, type: config.type };
}
export const textFieldPlayground = {
  recipeUnit: 'component:text-field',
  studio: true,
  compactPresets: true,
  measurementControls: () => ['variant','fieldSize'],
  ...bindStudioConfiguration(resolveStudioConfiguration(textFieldStudio.configuration), {
    "type": { available: (c: Configuration) => c.editingMode === 'single', hideWhenUnavailable: true },
    "rows": { available: (c: Configuration) => c.editingMode === 'multiline', hideWhenUnavailable: true },
    "minRows": { available: (c: Configuration) => c.editingMode === 'autosize', hideWhenUnavailable: true },
    "maxRows": { available: (c: Configuration) => c.editingMode === 'autosize', hideWhenUnavailable: true },
    "resize": { available: (c: Configuration) => c.editingMode !== 'single', hideWhenUnavailable: true },
  }),
  Preview({ config: configuration, report }: PreviewProps) {
    const config = configuration as TextConfig;
    const [value, setValue] = useState('');
    return <TextField {...textFieldProps(config)} value={value} onChange={(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const next = event.currentTarget.value;
      setValue(next);
      // Do not copy any input content into the inspector, especially passwords.
      report?.('onChange', { length: next.length });
    }} onFocus={() => report?.('onFocus')} onBlur={() => report?.('onBlur')} />;
  },
  source(configuration: Configuration) {
    const config = configuration as TextConfig;
    const p = textFieldProps(config);
    return snippet([importLine('TextField', 'text-field'), ...(config.leadingIcon ? iconImports('userIcon', 'user') : [])],
      markup('TextField', [attribute('label', p.label, ''), attribute('placeholder', config.placeholder, ''),
        attribute('description', config.description, ''), attribute('error', config.error, ''),
        attribute('variant', config.variant, 'outlined'), attribute('labelPlacement', config.labelPlacement, 'outside'), attribute('fieldSize', config.fieldSize, 'inherit'),
        (config.editingMode === 'autosize') ? 'autosize' : (config.editingMode === 'multiline') ? 'multiline' : attribute('type', config.type, 'text'),
        config.editingMode === 'multiline' ? 'rows={' + Number(config.rows) + '}' : '',
        (config.editingMode === 'autosize') ? 'minRows={' + Number(config.minRows) + '}' : '', (config.editingMode === 'autosize') ? 'maxRows={' + Number(config.maxRows) + '}' : '',
        config.editingMode !== 'single' ? attribute('resize', config.resize, 'native') : '', attribute('textAlign', config.textAlign, 'start'),
        attribute('status', config.status, 'none'), attribute('prefix', config.prefix, ''), attribute('suffix', config.suffix, ''),
        config.leadingIcon ? 'leading={<Icon icon={userIcon} />}' : '',
        flag('fullWidth', config.fullWidth), flag('required', config.required), flag('disabled', config.disabled), flag('readOnly', config.readOnly)]));
  },
} satisfies StudioAdapter & { recipeUnit: string };
