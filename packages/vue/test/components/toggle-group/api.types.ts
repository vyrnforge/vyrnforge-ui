import { ToggleGroupRoot, ToggleGroupItem } from '@vyrnforge/vue/toggle-group';

const valid1: InstanceType<typeof ToggleGroupRoot>['$props'] = { type: 'multiple', value: ['bold', 'italic'] };
// @ts-expect-error unsupported group type.
const invalid1: InstanceType<typeof ToggleGroupRoot>['$props'] = { type: 'range' };
void [valid1, invalid1];

const valid2: InstanceType<typeof ToggleGroupItem>['$props'] = { value: 'bold', disabled: false };
// @ts-expect-error item requires a value.
const invalid2: InstanceType<typeof ToggleGroupItem>['$props'] = { disabled: false };
void [valid2, invalid2];

void [ToggleGroupRoot, ToggleGroupItem];
