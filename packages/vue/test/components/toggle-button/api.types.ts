import { ToggleButton } from '@vyrnforge/vue/toggle-button';

const valid1: InstanceType<typeof ToggleButton>['$props'] = { pressed: true, defaultPressed: false, iconOnly: true, size: 'md' };
// @ts-expect-error pressed state is boolean.
const invalid1: InstanceType<typeof ToggleButton>['$props'] = { pressed: 'true' };
void [valid1, invalid1];

void [ToggleButton];
