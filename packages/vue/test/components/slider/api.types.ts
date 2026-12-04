import { Slider } from '@vyrnforge/vue/slider';

const valid1: InstanceType<typeof Slider>['$props'] = { size: 'sm', orientation: 'vertical', marks: [{ value: 25, label: 'Quarter' }], valueLabelDisplay: 'always', formatValue: value => String(value) };
// @ts-expect-error marks require numeric values.
const invalid1: InstanceType<typeof Slider>['$props'] = { marks: [{ value: '25' }] };
void [valid1, invalid1];

const valid2: InstanceType<typeof Slider>['$props'] = { tooltip: true };
// @ts-expect-error unsupported orientation.
const invalid2: InstanceType<typeof Slider>['$props'] = { orientation: 'diagonal' };
void [valid2, invalid2];

void [Slider];
