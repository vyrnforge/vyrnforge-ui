import { Input, type InputType } from '@vyrnforge/vue/input';

const type: InputType = 'url';
const input: typeof Input = Input;
// @ts-expect-error range adjustment remains owned by Slider.
const invalid: InputType = 'range';
void [type, input, invalid];

const valid1: InstanceType<typeof Input>['$props'] = { type: 'url' };
// @ts-expect-error range adjustment is owned by Slider.
const invalid1: InstanceType<typeof Input>['$props'] = { type: 'range' };
void [valid1, invalid1];
