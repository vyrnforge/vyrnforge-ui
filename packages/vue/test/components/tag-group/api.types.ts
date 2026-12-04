import { TagGroupRoot, TagGroupItem, TagGroupRemove } from '@vyrnforge/vue/tag-group';

const valid1: InstanceType<typeof TagGroupRemove>['$props'] = { label: 'Remove tag' };
// @ts-expect-error remove label is a string.
const invalid1: InstanceType<typeof TagGroupRemove>['$props'] = { label: 1 };
void [valid1, invalid1];

void [TagGroupRoot, TagGroupItem, TagGroupRemove];
