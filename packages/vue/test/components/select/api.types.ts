import { SelectRoot, SelectTrigger, SelectContent, SelectOption, SelectFormControl } from '@vyrnforge/vue/select';

const valid1: InstanceType<typeof SelectRoot>['$props'] = { value: 'one', open: true };
// @ts-expect-error selection value is a string.
const invalid1: InstanceType<typeof SelectRoot>['$props'] = { value: 1 };
void [valid1, invalid1];

const valid2: InstanceType<typeof SelectOption>['$props'] = { value: 'one', disabled: true };
// @ts-expect-error option requires a value.
const invalid2: InstanceType<typeof SelectOption>['$props'] = { disabled: true };
void [valid2, invalid2];

const valid3: InstanceType<typeof SelectFormControl>['$props'] = { name: 'choice', options: [{ value: 'one', label: 'One' }] };
// @ts-expect-error form option requires an authored label.
const invalid3: InstanceType<typeof SelectFormControl>['$props'] = { options: [{ value: 'one' }] };
void [valid3, invalid3];

void [SelectRoot, SelectTrigger, SelectContent, SelectOption, SelectFormControl];
