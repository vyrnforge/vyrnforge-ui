import { NumberField, type NumberFieldProps } from '@vyrnforge/react/number-field';
import { useState, type ComponentProps } from 'react';
import { Rating, type RatingProps } from '@vyrnforge/react/rating';
import { ratingValue } from '@vyrnforge/web/rating';
import { heartIcon } from '@vyrnforge/icons/heart';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import numberFieldStudio from '../../../../../../../product/components/composite-widgets/compound-fields/number-field/docs/studio.json' with { type: 'json' };
import ratingStudio from '../../../../../../../product/components/composite-widgets/choice-value/rating/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, markup, snippet } from './helpers.tsx';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type NumberConfig = Configuration & Required<Pick<NumberFieldProps, 'variant' | 'labelPlacement' | 'textAlign' | 'fullWidth' | 'required' | 'disabled' | 'readOnly'>> & {
  initial: string; label: string; min: string; max: string; step: string;
  controlled: boolean; stepControls: NonNullable<NumberFieldProps['stepControls']>;
  fieldSize: NonNullable<NumberFieldProps['fieldSize']> | 'inherit';
  placeholder: string; description: string; error: string; prefix: string; suffix: string;
};
type RatingConfig = Configuration & Required<Pick<RatingProps, 'size' | 'max' | 'value' | 'readOnly' | 'disabled' | 'required' | 'clearable'>> & {
  label: string; precision: '1' | '0.5'; artwork: string; controlled: boolean;
};

function numericInitial(value: string) {
  return value.trim() !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
}
function NumberFieldPreview({ config: configuration, report }: Pick<PreviewProps, 'config' | 'report'>) {
  const config = configuration as NumberConfig;
  const [value, setValue] = useState(() => numericInitial(config.initial));
  const name = label(config, 'Quantity');
  const stepControls = config.stepControls;
  const stepProps = stepControls === 'stacked' || stepControls === 'horizontal'
    ? { stepControls, incrementLabel: 'Increase ' + name, decrementLabel: 'Decrease ' + name }
    : { stepControls };
  const minimum = numericInitial(config.min);
  const maximum = numericInitial(config.max);
  return <NumberField label={name}
    {...(config.controlled ? { value, onValueChange: (next: number | null) => { setValue(next); report?.('onValueChange', { hasValue: next !== null }); } }
      : { defaultValue: numericInitial(config.initial), onValueChange: (next: number | null) => report?.('onValueChange', { hasValue: next !== null }) })}
    {...(minimum === null ? {} : { min: minimum })} {...(maximum === null ? {} : { max: maximum })}
    step={config.step === 'any' ? 'any' : Number(config.step)} {...stepProps}
    variant={config.variant} labelPlacement={config.labelPlacement} textAlign={config.textAlign}
    {...(config.fieldSize === 'inherit' ? {} : { fieldSize: config.fieldSize })}
    placeholder={config.placeholder} {...(config.description ? { description: config.description } : {})}
    {...(config.error ? { error: config.error } : {})} {...(config.prefix ? { prefix: config.prefix } : {})}
    {...(config.suffix ? { suffix: config.suffix } : {})}
    fullWidth={config.fullWidth} required={config.required} disabled={config.disabled} readOnly={config.readOnly} />;
}

export const numberFieldPlayground = {
  recipeUnit: 'component:number-field',
  studio: true,
  compactPresets: true,
  measurementControls: () => ['variant','fieldSize'],
  ...resolveStudioConfiguration(numberFieldStudio.configuration),
  Preview({ config, report }: PreviewProps) {
    return <NumberFieldPreview config={config} key={JSON.stringify([config.initial, config.controlled])} report={report} />;
  },
  source(configuration: Configuration) {
    const config = configuration as NumberConfig;
    const name = label(config, 'Quantity');
    const custom = ['stacked', 'horizontal'].includes(config.stepControls);
    const numericProp = (key: string, value: string) => numericInitial(value) === null ? '' : key + '={' + numericInitial(value) + '}';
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
} satisfies StudioAdapter & { recipeUnit: string };

export const ratingPlayground = {
  recipeUnit: 'component:rating',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  ...bindStudioConfiguration(resolveStudioConfiguration(ratingStudio.configuration), {
    ...Object.fromEntries(
      ['precision','disabled','required','controlled'].map(key=>[key,{available:(c: Configuration)=>!c.readOnly,hideWhenUnavailable:true}])
    ),
    clearable: { available: (c: Configuration) => !c.readOnly && !c.required, hideWhenUnavailable: true },
    value: {
      maxFor: (c: Configuration) => Number(c.max),
      stepFor: (c: Configuration): 1 | 0.5 | 'any' => c.readOnly ? 'any' : c.precision === '0.5' ? 0.5 : 1,
      normalizeNumber: (value: number, c: Configuration) => ratingValue(value, Number(c.max), c.precision === '0.5' ? 0.5 : 1, c.readOnly === true),
    },
  }),
  Preview({ config: configuration, update, report }: PreviewProps) {
    const config = configuration as RatingConfig;
    const value = Math.min(config.max, config.value);
    const name = label(config, 'Product quality');
    return <Rating aria-label={config.readOnly ? name + ': ' + value + ' out of ' + config.max : name}
      size={config.size} max={config.max} precision={config.precision === '0.5' ? 0.5 : 1} value={value} readOnly={config.readOnly}
      disabled={!config.readOnly && config.disabled} required={!config.readOnly && config.required}
      clearable={!config.readOnly && !config.required && config.clearable}
      {...(config.artwork === 'heart' ? { icon: heartIcon } : {})}
      onValueChange={v => { update('value', v); report?.('onValueChange', { value: v }); }} />;
  },
  source(configuration: Configuration) {
    const config = configuration as RatingConfig;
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
      flag('required', !config.readOnly && config.required),
      flag('clearable', !config.readOnly && !config.required && config.clearable),
    ]), { setup: controlled ? ['const [value, setValue] = useState(' + value + ');'] : [] });
  },
} satisfies StudioAdapter & { recipeUnit: string };
