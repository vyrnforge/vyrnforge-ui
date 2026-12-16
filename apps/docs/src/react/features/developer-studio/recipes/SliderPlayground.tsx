import { useId, type ComponentProps } from 'react';
import { Slider, type SliderProps } from '@vyrnforge/react/slider';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import sliderStudio from '../../../../../../../product/components/interactive-controls/slider/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, markup, snippet } from './helpers.tsx';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type TooltipOptions = Exclude<NonNullable<SliderProps['tooltip']>, boolean>;
type SliderConfig = Configuration & {
  label: string;
  min: number;
  max: number;
  value: number;
  step: string | number;
  size: NonNullable<SliderProps['size']> | 'inherit';
  orientation: NonNullable<SliderProps['orientation']>;
  marks: 'none' | 'ticks' | 'labels';
  tooltipDisplay: 'off' | NonNullable<TooltipOptions['display']>;
  tooltipPlacement: 'auto' | NonNullable<TooltipOptions['placement']>;
  tooltipSize: NonNullable<TooltipOptions['size']>;
  tooltipArrow: boolean;
  percent: boolean;
  disabled: boolean;
  invalid: boolean;
  controlled: boolean;
};

function sliderValues(config: SliderConfig) {
  const min = config.min;
  const max = Math.max(min + 1, config.max);
  const step: 'any' | number = config.step === 'any' ? 'any' : Number(config.step);
  const raw = Math.min(max, Math.max(min, config.value));
  const value = step === 'any' ? raw : Math.min(min + Math.floor((max - min) / step) * step,
    min + Math.round((raw - min) / step) * step);
  return { min, max, step, value };
}
function sliderMarks(config: SliderConfig, values: { min: number; max: number }): NonNullable<SliderProps['marks']> {
  if (config.marks === 'ticks') return true;
  if (config.marks === 'labels') return [values.min, (values.min + values.max) / 2, values.max]
    .map(value => ({ value, label: String(value) }));
  return false;
}
function sliderTooltip(config: SliderConfig): NonNullable<SliderProps['tooltip']> {
  if (config.tooltipDisplay === 'off') return false;
  return {
    display: config.tooltipDisplay,
    ...(config.tooltipPlacement === 'auto' ? {} : { placement: config.tooltipPlacement }),
    size: config.tooltipSize,
    arrow: config.tooltipArrow,
    ...(config.percent ? { format: (value: number) => value + '%' } : {}),
  };
}
function SliderPreview({ config: configuration, update, report }: PreviewProps) {
  const config = configuration as SliderConfig;
  const values = sliderValues(config);
  const name = label(config, 'Volume');
  const id = useId();
  return <Flow gap="sm" className="vf-docs-slider-preview">
    <label htmlFor={id}><Text>{name}</Text></label>
    <Slider {...values} id={id} {...(config.size === 'inherit' ? {} : { size: config.size })} orientation={config.orientation}
      disabled={config.disabled} aria-invalid={config.invalid || undefined}
      aria-describedby={config.invalid ? id + '-error' : undefined}
      marks={sliderMarks(config, values)} tooltip={sliderTooltip(config)}
      onChange={event => { const value = event.currentTarget.valueAsNumber; update('value', value); report?.('onChange', { value }); }} />
    {config.invalid ? <Text id={id + '-error'} as="p" variant="body-sm" tone="danger">Choose a permitted value.</Text> : null}
  </Flow>;
}
export const sliderPlayground = {
  recipeUnit: 'component:slider',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  ...bindStudioConfiguration(resolveStudioConfiguration(sliderStudio.configuration), Object.fromEntries(
    ['tooltipPlacement','tooltipSize','tooltipArrow','percent'].map(key=>[key,{available:(c: Configuration)=>c.tooltipDisplay!=='off',hideWhenUnavailable:true}])
  )),
  Preview: SliderPreview,
  source(configuration: Configuration) {
    const config = configuration as SliderConfig;
    const { min, max, step, value } = sliderValues(config);
    const imports = [importLine('Slider', 'slider')];
    const name = label(config, 'Volume');
    const tooltipOptions = [];
    if (config.tooltipDisplay === 'always') tooltipOptions.push("display: 'always'");
    if (config.tooltipPlacement && config.tooltipPlacement !== 'auto') tooltipOptions.push('placement: ' + JSON.stringify(config.tooltipPlacement));
    if (config.tooltipSize && config.tooltipSize !== 'sm') tooltipOptions.push('size: ' + JSON.stringify(config.tooltipSize));
    if (config.tooltipArrow) tooltipOptions.push('arrow: true');
    if (config.percent) tooltipOptions.push('format: value => value + "%"');
    const tooltipProp = !config.tooltipDisplay || config.tooltipDisplay === 'off' ? '' :
      tooltipOptions.length ? 'tooltip={{ ' + tooltipOptions.join(', ') + ' }}' : 'tooltip';
    const props = [
      attribute('aria-label', name), config.controlled ? 'value={value}' : 'defaultValue={' + value + '}',
      config.controlled ? 'onChange={event => setValue(event.currentTarget.valueAsNumber)}' : '',
      min === 0 ? '' : 'min={' + min + '}', max === 100 ? '' : 'max={' + max + '}',
      step === 1 ? '' : step === 'any' ? 'step="any"' : 'step={' + step + '}',
      attribute('size', config.size, 'inherit'), attribute('orientation', config.orientation, 'horizontal'),
      config.marks === 'ticks' ? 'marks' : config.marks === 'labels' ? 'marks={' + JSON.stringify(sliderMarks(config, { min, max })) + '}' : '',
      tooltipProp, flag('disabled', config.disabled), config.invalid ? 'aria-invalid="true"' : '',
      config.invalid ? 'aria-describedby={errorId}' : '',
    ];
    const control = markup('Slider', props);
    const setup = config.controlled ? ['const [value, setValue] = useState(' + value + ');'] : [];
    const hooks = config.controlled ? ['useState'] : [];
    if (config.invalid) {
      hooks.push('useId');
      setup.push('const errorId = useId();');
      imports.push(importLine('Flow', 'layout'), importLine('Text', 'text'));
    }
    if (hooks.length) imports.push("import { " + hooks.join(', ') + " } from 'react';");
    const specimen = config.invalid ? markup('Flow', ['gap="sm"'], control + '\n' +
      markup('Text', ['id={errorId}', 'as="p"', 'variant="body-sm"', 'tone="danger"'], 'Choose a permitted value.')) : control;
    return snippet(imports, specimen, { setup });
  },
} satisfies StudioAdapter & { recipeUnit: string };
