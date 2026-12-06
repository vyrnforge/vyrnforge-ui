import { SearchFieldRoot, SearchFieldInput, SearchFieldClear } from '@vyrnforge/vue/search-field';

const valid1: InstanceType<typeof SearchFieldRoot>['$props'] = { value: 'query', defaultValue: '' };
// @ts-expect-error search value is a string.
const invalid1: InstanceType<typeof SearchFieldRoot>['$props'] = { value: 42 };
void [valid1, invalid1];

void [SearchFieldRoot, SearchFieldInput, SearchFieldClear];
