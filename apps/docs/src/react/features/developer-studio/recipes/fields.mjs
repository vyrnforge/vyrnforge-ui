import { Input } from '@vyrnforge/react/input';
import { Textarea } from '@vyrnforge/react/textarea';
import { TextField } from '@vyrnforge/react/text-field';
import { createElement as h, useId, useState } from 'react';
import { Icon } from '@vyrnforge/react/icon';
import { userIcon } from '@vyrnforge/icons/user';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import inputStudio from '../../../../../../../product/components/interactive-controls/input/docs/studio.json' with { type: 'json' };
import textareaStudio from '../../../../../../../product/components/interactive-controls/textarea/docs/studio.json' with { type: 'json' };
import textFieldStudio from '../../../../../../../product/components/composite-widgets/compound-fields/text-field/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, content, indent, markup, snippet, iconImports, measurementSpecimen } from './helpers.mjs';

function nativeFieldAdapter(multiline, definition) {
  const name = multiline ? 'Textarea' : 'Input';
  const Component = multiline ? Textarea : Input;
  const fieldProps = config => ({
    placeholder: config.placeholder, disabled: config.disabled, readOnly: config.readOnly, required: config.required,
    defaultValue: config.initial, 'aria-invalid': config.invalid || undefined,
    variant: config.variant, fieldSize: config.fieldSize === 'inherit' ? undefined : config.fieldSize,
    fullWidth: config.fullWidth, textAlign: config.textAlign,
    ...(multiline ? { rows: config.autosize ? undefined : Number(config.rows), autosize: config.autosize, resize: config.resize === 'native' ? undefined : config.resize,
      minRows: config.autosize ? Number(config.minRows) : undefined, maxRows: config.autosize ? Number(config.maxRows) : undefined } : { type: config.type }),
  });
  return {
    studio: true,
    compactPresets: true,
    ...bindStudioConfiguration(resolveStudioConfiguration(definition), multiline ? {
      rows: { available: c => !c.autosize, hideWhenUnavailable: true },
      minRows: { available: c => c.autosize, hideWhenUnavailable: true },
      maxRows: { available: c => c.autosize, hideWhenUnavailable: true },
    } : {}),
    Preview({ config, report }) {
      const id = useId();
      const control = h(Component, { ...fieldProps(config), id, key: JSON.stringify([config.type, config.initial]), onChange: event => report?.('onChange', { length: event.currentTarget.value.length }) });
      return h(Flow, { gap: 'xs', style: { maxInlineSize: '100%', inlineSize: config.fullWidth ? '100%' : undefined } },
        h('label', { htmlFor: id }, h(Text, { variant: 'label-md' }, label(config, name))),
        !multiline && !config.fullWidth ? measurementSpecimen(control) : control);
    },
    source(config) {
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
  recipeUnit: 'component:input', ...nativeFieldAdapter(false, inputStudio.configuration), measurementZoom:'2', measurementControls: () => ['variant','fieldSize'] };
export const textareaPlayground = {
  recipeUnit: 'component:textarea', ...nativeFieldAdapter(true, textareaStudio.configuration), measurementControls: () => ['variant','fieldSize'] };
function textFieldProps(config) {
  return {
    label: label(config, 'Text field'), placeholder: config.placeholder, description: config.description || undefined,
    error: config.error || undefined, variant: config.variant, labelPlacement: config.labelPlacement,
    fieldSize: config.fieldSize === 'inherit' ? undefined : config.fieldSize, fullWidth: config.fullWidth,
    textAlign: config.textAlign, disabled: config.disabled, readOnly: config.readOnly, required: config.required,
    prefix: config.prefix || undefined, suffix: config.suffix || undefined,
    status: config.status === 'none' ? undefined : config.status,
    ...((config.editingMode === 'autosize') ? { autosize: true, minRows: Number(config.minRows), maxRows: Number(config.maxRows), resize: config.resize === 'native' ? undefined : config.resize }
      : (config.editingMode === 'multiline') ? { multiline: true, rows: Number(config.rows), resize: config.resize === 'native' ? undefined : config.resize } : { type: config.type }),
    ...(config.leadingIcon ? { leading: h(Icon, { icon: userIcon }) } : {}),
  };
}
export const textFieldPlayground = {
  recipeUnit: 'component:text-field',
  studio: true,
  compactPresets: true,
  measurementControls: () => ['variant','fieldSize'],
  ...bindStudioConfiguration(resolveStudioConfiguration(textFieldStudio.configuration), {
    "type": { available: c => c.editingMode === 'single', hideWhenUnavailable: true },
    "rows": { available: c => c.editingMode === 'multiline', hideWhenUnavailable: true },
    "minRows": { available: c => c.editingMode === 'autosize', hideWhenUnavailable: true },
    "maxRows": { available: c => c.editingMode === 'autosize', hideWhenUnavailable: true },
    "resize": { available: c => c.editingMode !== 'single', hideWhenUnavailable: true },
  }),
  Preview({ config, report }) {
    const [value, setValue] = useState('');
    return h(TextField, { ...textFieldProps(config), value, onChange: event => {
      const next = event.currentTarget.value;
      setValue(next);
      // Do not copy any input content into the inspector, especially passwords.
      report?.('onChange', { length: next.length });
    }, onFocus: () => report?.('onFocus'), onBlur: () => report?.('onBlur') });
  },
  source(config) {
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
};
