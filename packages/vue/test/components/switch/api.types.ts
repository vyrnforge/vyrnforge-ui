import { Switch } from '@vyrnforge/vue/switch';

const valid1: InstanceType<typeof Switch>['$props'] = { modelValue: true, shape: 'pill', variant: 'outlined', color: 'success', labelPlacement: 'start', trackLabels: { checked: 'On', unchecked: 'Off' }, 'onUpdate:modelValue': (value: boolean) => { void value; } };
// @ts-expect-error model value is boolean.
const invalid1: InstanceType<typeof Switch>['$props'] = { modelValue: 'yes' };
void [valid1, invalid1];

const valid2: InstanceType<typeof Switch>['$props'] = { loading: true, readOnly: true };
// @ts-expect-error model update carries a boolean.
const invalid2: InstanceType<typeof Switch>['$props'] = { 'onUpdate:modelValue': (value: string) => { void value; } };
void [valid2, invalid2];

void [Switch];
