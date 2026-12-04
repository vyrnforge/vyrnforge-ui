import { Radio } from '@vyrnforge/vue/radio';

const valid1: InstanceType<typeof Radio>['$props'] = { size: 'lg' };
// @ts-expect-error unsupported size.
const invalid1: InstanceType<typeof Radio>['$props'] = { size: 'xl' };
void [valid1, invalid1];

void [Radio];
