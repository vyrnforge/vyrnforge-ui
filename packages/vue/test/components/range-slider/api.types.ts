import { RangeSliderRoot } from '@vyrnforge/vue/range-slider';

const valid1: InstanceType<typeof RangeSliderRoot>['$props'] = { value: [25, 75], startLabel: 'Minimum', endLabel: 'Maximum', step: 5 };
// @ts-expect-error range value is a pair.
const invalid1: InstanceType<typeof RangeSliderRoot>['$props'] = { value: [25], startLabel: 'Minimum', endLabel: 'Maximum' };
void [valid1, invalid1];

const valid2: InstanceType<typeof RangeSliderRoot>['$props'] = { startLabel: 'Minimum', endLabel: 'Maximum' };
// @ts-expect-error both thumb labels are required.
const invalid2: InstanceType<typeof RangeSliderRoot>['$props'] = { startLabel: 'Minimum' };
void [valid2, invalid2];

void [RangeSliderRoot];
