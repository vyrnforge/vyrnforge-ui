import { Input, type InputProps } from '@vyrnforge/react/input';
import { Textarea, type TextareaProps } from '@vyrnforge/react/textarea';
import { TextField, type TextFieldProps, type TextFieldInputProps } from '@vyrnforge/react/text-field';
import { useId, useRef, useState, type ComponentProps, type ChangeEvent } from 'react';
import { Button } from '@vyrnforge/react/button';
import { Icon } from '@vyrnforge/react/icon';
import { userIcon } from '@vyrnforge/icons/user';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import inputStudio from '../../../../../../../product/components/interactive-controls/input/docs/studio.json' with { type: 'json' };
import textareaStudio from '../../../../../../../product/components/interactive-controls/textarea/docs/studio.json' with { type: 'json' };
import textFieldStudio from '../../../../../../../product/components/composite-widgets/compound-fields/text-field/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, content, indent, markup, snippet, iconImports, measurementSpecimen } from './helpers.tsx';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type NativeFieldValues = {
  label: string; placeholder: string; initial: string; disabled: boolean; readOnly: boolean; required: boolean; invalid: boolean;
  variant: NonNullable<InputProps['variant']>; fieldSize: NonNullable<InputProps['fieldSize']> | 'inherit';
  fullWidth: boolean; textAlign: NonNullable<InputProps['textAlign']>; type: NonNullable<InputProps['type']>;
  autosize: boolean; rows: number; minRows: number; maxRows: number; resize: NonNullable<TextareaProps['resize']> | 'native';
};
type NativeConfig = Configuration & NativeFieldValues;
type TextConfig = Configuration & Omit<NativeFieldValues, 'type' | 'variant'> & {
  type: NonNullable<TextFieldInputProps['type']>; variant: NonNullable<TextFieldInputProps['variant']>;
  labelPlacement: NonNullable<TextFieldInputProps['labelPlacement']>; status: NonNullable<TextFieldInputProps['status']> | 'none';
  description: string; error: string; prefix: string; suffix: string; editingMode: 'single' | 'multiline' | 'autosize'; leadingIcon: boolean; controlled: boolean; clearAction: boolean;
};
function nativeFieldAdapter(multiline: boolean, definition: Parameters<typeof resolveStudioConfiguration>[0]): StudioAdapter {
  const name = multiline ? 'Textarea' : 'Input';
  const fieldProps = (config: NativeConfig) => ({
    placeholder: config.placeholder, disabled: config.disabled, readOnly: config.readOnly, required: config.required,
    defaultValue: config.initial, 'aria-invalid': config.invalid || undefined,
    variant: config.variant, ...(config.fieldSize === 'inherit' ? {} : { fieldSize: config.fieldSize }),
    fullWidth: config.fullWidth, textAlign: config.textAlign,
  });
  return {
    studio: true,
    compactPresets: true,
    ...bindStudioConfiguration(resolveStudioConfiguration(definition), multiline ? {
      rows: { available: (c: Configuration) => !c.autosize, hideWhenUnavailable: true },
      minRows: { available: (c: Configuration) => Boolean(c.autosize), hideWhenUnavailable: true },
      maxRows: { available: (c: Configuration) => Boolean(c.autosize), hideWhenUnavailable: true },
    } : {}),
    Preview({ config: configuration, report }: PreviewProps) {
      const config = configuration as NativeConfig;
      const id = useId();
      const key = JSON.stringify([config.type, config.initial]);
      const onChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => report?.('onChange', { length: event.currentTarget.value.length });
      const control = multiline
        ? <Textarea {...fieldProps(config)} id={id} key={key} onChange={onChange} autosize={config.autosize}
            {...(config.autosize ? { minRows: Number(config.minRows), maxRows: Number(config.maxRows) } : { rows: Number(config.rows) })}
            {...(config.resize === 'native' ? {} : { resize: config.resize })} />
        : <Input {...fieldProps(config)} id={id} key={key} onChange={onChange} type={config.type} />;
      return <Flow gap="xs" style={{ maxInlineSize: '100%', inlineSize: config.fullWidth ? '100%' : undefined }}>
        <label htmlFor={id}><Text variant="label-md">{label(config, name)}</Text></label>
        {!multiline && !config.fullWidth ? measurementSpecimen(control) : control}
      </Flow>;
    },
    source(configuration: Configuration) {
      const config = configuration as NativeConfig;
      const control = markup(name, ['id="field"', attribute('placeholder', config.placeholder, ''), attribute('defaultValue', config.initial, ''),
        multiline ? (config.autosize ? '' : 'rows={' + Number(config.rows) + '}') : attribute('type', config.type, 'text'),
        attribute('variant', config.variant, 'outlined'), attribute('fieldSize', config.fieldSize, 'inherit'), attribute('textAlign', config.textAlign, 'start'), flag('fullWidth', config.fullWidth),
        multiline ? flag('autosize', config.autosize) : '', multiline && config.autosize ? 'minRows={' + Number(config.minRows) + '}' : '', multiline && config.autosize ? 'maxRows={' + Number(config.maxRows) + '}' : '', multiline ? attribute('resize', config.resize, 'native') : '',
        flag('disabled', config.disabled), flag('readOnly', config.readOnly), flag('required', config.required),
        config.invalid ? 'aria-invalid="true"' : '']);
      return snippet([importLine(name, name.toLowerCase()), importLine('Text', 'text')],
        '<>\n  <label htmlFor="field"><Text variant="label-md">' + content(label(config, name)) + '</Text></label>\n' + indent(control, 2) + '\n</>');
    },
  };
}
export const inputPlayground = {
  recipeUnit: 'component:input', ...nativeFieldAdapter(false, inputStudio.configuration), measurementZoom:'2', measurementControls: () => ['variant','fieldSize'] } satisfies StudioAdapter & { recipeUnit: string };
export const textareaPlayground = {
  recipeUnit: 'component:textarea', ...nativeFieldAdapter(true, textareaStudio.configuration), measurementControls: () => ['variant','fieldSize'] } satisfies StudioAdapter & { recipeUnit: string };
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
function TextFieldPreview({ config: configuration, report }: Pick<PreviewProps, 'config' | 'report'>) {
  const config = configuration as TextConfig;
  const [value, setValue] = useState(config.initial);
  const input = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  return <TextField {...textFieldProps(config)} ref={input} value={value}
    {...(config.controlled && config.clearAction ? {trailing: <Button type="button" size="sm" variant="ghost" disabled={config.disabled || config.readOnly || !value}
      onClick={() => {setValue('');input.current?.focus();report?.('Clear action',{length:0});}}>Clear</Button>} : {})}
    onChange={(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const next = event.currentTarget.value;
      setValue(next);
      // Never report raw input content, including passwords.
      report?.('onChange', { length: next.length });
    }} onFocus={() => report?.('onFocus')} onBlur={() => report?.('onBlur')} />;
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
    initial: {available: (c: Configuration) => c.editingMode !== 'single' || c.type !== 'password', hideWhenUnavailable:true},
    clearAction: {available: (c: Configuration) => Boolean(c.controlled), hideWhenUnavailable:true},
  }),
  Preview({ config, report }: PreviewProps) {
    return <TextFieldPreview key={JSON.stringify([config.initial,config.editingMode,config.type])} config={config} report={report} />;
  },
  source(configuration: Configuration) {
    const config = configuration as TextConfig;
    const p = textFieldProps(config);
    const clear = config.controlled && config.clearAction;
    const imports = [importLine('TextField', 'text-field'), ...(config.leadingIcon ? iconImports('userIcon', 'user') : [])];
    const setup: string[] = [];
    if (config.controlled) {
      imports.push(clear ? "import { useRef, useState } from 'react';" : "import { useState } from 'react';");
      setup.push('const [value, setValue] = useState(' + JSON.stringify(config.initial) + ');');
      if (clear) {
        imports.push(importLine('Button','button'));
        setup.push('const input = useRef<HTMLInputElement | HTMLTextAreaElement>(null);');
      }
    }
    return snippet(imports,
      markup('TextField', [attribute('label', p.label, ''), attribute('placeholder', config.placeholder, ''),
        config.controlled ? 'value={value}' : attribute('defaultValue', config.initial, ''),
        config.controlled ? 'onChange={event => setValue(event.currentTarget.value)}' : '',
        clear ? 'ref={input}' : '',
        clear ? 'trailing={<Button type="button" size="sm" variant="ghost" disabled={' + (config.disabled || config.readOnly ? 'true' : '!value') + '} onClick={() => { setValue(""); input.current?.focus(); }}>Clear</Button>}' : '',
        attribute('description', config.description, ''), attribute('error', config.error, ''),
        attribute('variant', config.variant, 'outlined'), attribute('labelPlacement', config.labelPlacement, 'outside'), attribute('fieldSize', config.fieldSize, 'inherit'),
        (config.editingMode === 'autosize') ? 'autosize' : (config.editingMode === 'multiline') ? 'multiline' : attribute('type', config.type, 'text'),
        config.editingMode === 'multiline' ? 'rows={' + Number(config.rows) + '}' : '',
        (config.editingMode === 'autosize') ? 'minRows={' + Number(config.minRows) + '}' : '', (config.editingMode === 'autosize') ? 'maxRows={' + Number(config.maxRows) + '}' : '',
        config.editingMode !== 'single' ? attribute('resize', config.resize, 'native') : '', attribute('textAlign', config.textAlign, 'start'),
        attribute('status', config.status, 'none'), attribute('prefix', config.prefix, ''), attribute('suffix', config.suffix, ''),
        config.leadingIcon ? 'leading={<Icon icon={userIcon} />}' : '',
        flag('fullWidth', config.fullWidth), flag('required', config.required), flag('disabled', config.disabled), flag('readOnly', config.readOnly)]), {setup});
  },
} satisfies StudioAdapter & { recipeUnit: string };
