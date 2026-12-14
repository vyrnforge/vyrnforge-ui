import { createElement as h, useId, useState } from 'react';
import { Slider } from '@vyrnforge/react/slider';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import sliderStudio from '../../../../../../../product/components/interactive-controls/slider/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, markup, snippet } from './helpers.mjs';

function sliderValues(config) {
  const min = config.min;
  const max = Math.max(min + 1, config.max);
  const step = config.step === 'any' ? 'any' : Number(config.step);
  const raw = Math.min(max, Math.max(min, config.value));
  const value = step === 'any' ? raw : Math.min(min + Math.floor((max - min) / step) * step,
    min + Math.round((raw - min) / step) * step);
  return { min, max, step, value };
}
function sliderMarks(config, values) {
  if (config.marks === 'ticks') return true;
  if (config.marks === 'labels') return [values.min, (values.min + values.max) / 2, values.max]
    .map(value => ({ value, label: String(value) }));
  return false;
}
function sliderTooltip(config) {
  if (config.tooltipDisplay === 'off') return false;
  return {
    display: config.tooltipDisplay,
    placement: config.tooltipPlacement === 'auto' ? undefined : config.tooltipPlacement,
    size: config.tooltipSize,
    arrow: config.tooltipArrow,
    format: config.percent ? value => value + '%' : undefined,
  };
}
function SliderPreview({ config, update, report }) {
  const values = sliderValues(config);
  const name = label(config, 'Volume');
  const id = useId();
  const control = h(Slider, { ...values, id, size: config.size === 'inherit' ? undefined : config.size, orientation: config.orientation,
    disabled: config.disabled, 'aria-invalid': config.invalid || undefined,
    'aria-describedby': config.invalid ? id + '-error' : undefined,
    marks: sliderMarks(config, values), tooltip: sliderTooltip(config),
    onChange: event => { const value = event.currentTarget.valueAsNumber; update('value', value); report?.('onChange', { value }); } });
  return h(Flow, { gap: 'sm', className: 'vf-docs-slider-preview' },
    h('label', { htmlFor: id }, h(Text, null, name)),
    control,
    config.invalid ? h(Text, { id: id + '-error', as: 'p', variant: 'body-sm', tone: 'danger' }, 'Choose a permitted value.') : null);
}
export const sliderPlayground = {
  recipeUnit: 'component:slider',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  ...bindStudioConfiguration(resolveStudioConfiguration(sliderStudio.configuration), Object.fromEntries(
    ['tooltipPlacement','tooltipSize','tooltipArrow','percent'].map(key=>[key,{available:c=>c.tooltipDisplay!=='off',hideWhenUnavailable:true}])
  )),
  Preview: SliderPreview,
  source(config) {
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
    ];
    const control = markup('Slider', props);
    const setup = config.controlled ? ['const [value, setValue] = useState(' + value + ');'] : [];
    if (config.controlled) imports.push("import { useState } from 'react';");
    return snippet(imports, control, { setup });
  },
};
