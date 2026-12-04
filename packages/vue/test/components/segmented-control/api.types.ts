import { SegmentedControlRoot, SegmentedControlItem } from '@vyrnforge/vue/segmented-control';

const valid1: InstanceType<typeof SegmentedControlRoot>['$props'] = { value: 'first', name: 'mode' };
// @ts-expect-error root value is a string.
const invalid1: InstanceType<typeof SegmentedControlRoot>['$props'] = { value: 1 };
void [valid1, invalid1];

const valid2: InstanceType<typeof SegmentedControlItem>['$props'] = { value: 'first', disabled: true };
// @ts-expect-error item requires a value.
const invalid2: InstanceType<typeof SegmentedControlItem>['$props'] = { disabled: true };
void [valid2, invalid2];

void [SegmentedControlRoot, SegmentedControlItem];
