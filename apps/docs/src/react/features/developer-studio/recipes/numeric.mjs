import { NumberField } from '@vyrnforge/react/number-field';
import { createElement as h, useState } from 'react';
import { Rating } from '@vyrnforge/react/rating';
import { heartIcon } from '@vyrnforge/icons/heart';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import numberFieldStudio from '../../../../../../../product/components/composite-widgets/compound-fields/number-field/docs/studio.json' with { type: 'json' };
import ratingStudio from '../../../../../../../product/components/composite-widgets/choice-value/rating/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, markup, snippet } from './helpers.mjs';

function numericInitial(value) {
  return value.trim() !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
}
function NumberFieldPreview({ config, report }) {
    const [value, setValue] = useState(() => numericInitial(config.initial));
    const name = label(config, 'Quantity');
    const custom = ['stacked', 'horizontal'].includes(config.stepControls);
    return h(NumberField, {
      label: name, ...(config.controlled ? { value, onValueChange: next => { setValue(next); report?.('onValueChange', { hasValue: next !== null }); } } : { defaultValue: numericInitial(config.initial), onValueChange: next => report?.('onValueChange', { hasValue: next !== null }) }),
      min: numericInitial(config.min) ?? undefined, max: numericInitial(config.max) ?? undefined,
      step: config.step === 'any' ? 'any' : Number(config.step), stepControls: config.stepControls,
      ...(custom ? { incrementLabel: 'Increase ' + name, decrementLabel: 'Decrease ' + name } : {}),
      variant: config.variant, labelPlacement: config.labelPlacement, textAlign: config.textAlign,
      fieldSize: config.fieldSize === 'inherit' ? undefined : config.fieldSize,
      placeholder: config.placeholder, description: config.description || undefined, error: config.error || undefined,
      prefix: config.prefix || undefined, suffix: config.suffix || undefined,
      fullWidth: config.fullWidth, required: config.required, disabled: config.disabled, readOnly: config.readOnly,
    });
}

export const numberFieldPlayground = {
  recipeUnit: 'component:number-field',
  studio: true,
  compactPresets: true,
  measurementControls: () => ['variant','fieldSize'],
  ...resolveStudioConfiguration(numberFieldStudio.configuration),
  Preview({ config, report }) {
    return h(NumberFieldPreview, { config, key: JSON.stringify([config.initial, config.controlled]), report });
  },
  source(config) {
    const name = label(config, 'Quantity');
    const custom = ['stacked', 'horizontal'].includes(config.stepControls);
    const numericProp = (key, value) => numericInitial(value) === null ? '' : key + '={' + numericInitial(value) + '}';
    return snippet([...(config.controlled ? ["import { useState } from 'react';"] : []), importLine('NumberField', 'number-field')], markup('NumberField', [
      attribute('label', name), config.controlled ? 'value={value}' : numericProp('defaultValue', config.initial), config.controlled ? 'onValueChange={setValue}' : '', numericProp('min', config.min), numericProp('max', config.max),
      config.step === 'any' ? 'step="any"' : config.step === '1' ? '' : 'step={' + Number(config.step) + '}',
      attribute('stepControls', config.stepControls, 'native'),
      custom ? attribute('incrementLabel', 'Increase ' + name) : '', custom ? attribute('decrementLabel', 'Decrease ' + name) : '',
      attribute('variant', config.variant, 'outlined'), attribute('labelPlacement', config.labelPlacement, 'outside'),
      attribute('fieldSize', config.fieldSize, 'inherit'), attribute('textAlign', config.textAlign, 'start'),
      attribute('placeholder', config.placeholder, ''), attribute('description', config.description, ''), attribute('error', config.error, ''),
      attribute('prefix', config.prefix, ''), attribute('suffix', config.suffix, ''),
      flag('fullWidth', config.fullWidth), flag('required', config.required), flag('disabled', config.disabled), flag('readOnly', config.readOnly),
    ]), config.controlled ? { setup: ['const [value, setValue] = useState<number | null>(' + JSON.stringify(numericInitial(config.initial)) + ');'] } : {});
  },
};

export const ratingPlayground = {
  recipeUnit: 'component:rating',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  ...bindStudioConfiguration(resolveStudioConfiguration(ratingStudio.configuration), Object.fromEntries(
    ['precision','disabled','clearable','controlled'].map(key=>[key,{available:c=>!c.readOnly,hideWhenUnavailable:true}])
  )),
  Preview({ config, update, report }) {
    const value = Math.min(config.max, config.value);
    const name = label(config, 'Product quality');
    return h(Rating, { 'aria-label': config.readOnly ? name + ': ' + value + ' out of ' + config.max : name,
      size: config.size, max: config.max, precision: Number(config.precision), value, readOnly: config.readOnly,
      disabled: !config.readOnly && config.disabled, clearable: !config.readOnly && config.clearable,
      icon: config.artwork === 'heart' ? heartIcon : undefined, onValueChange: v => { update('value', v); report?.('onValueChange', { value: v }); } });
  },
  source(config) {
    const value = Math.min(config.max, config.value);
    const name = label(config, 'Product quality');
    const imports = [importLine('Rating', 'rating')];
    if (config.artwork === 'heart') imports.push("import { heartIcon } from '@vyrnforge/icons/heart';");
    const controlled = config.controlled && !config.readOnly;
    if (controlled) imports.push("import { useState } from 'react';");
    return snippet(imports, markup('Rating', [
      attribute('aria-label', config.readOnly ? name + ': ' + value + ' out of ' + config.max : name),
      config.readOnly ? 'value={' + value + '}' : controlled ? 'value={value}' : 'defaultValue={' + value + '}',
      controlled ? 'onValueChange={setValue}' : '', config.max !== 5 ? 'max={' + config.max + '}' : '',
      attribute('size', config.size, 'md'), config.precision === '0.5' && !config.readOnly ? 'precision={0.5}' : '',
      config.artwork === 'heart' ? 'icon={heartIcon}' : '',
      flag('readOnly', config.readOnly), flag('disabled', !config.readOnly && config.disabled),
      flag('clearable', !config.readOnly && config.clearable),
    ]), { setup: controlled ? ['const [value, setValue] = useState(' + value + ');'] : [] });
  },
};
