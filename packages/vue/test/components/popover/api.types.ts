import { PopoverRoot, PopoverTrigger, PopoverContent } from '@vyrnforge/vue/popover';

const valid1: InstanceType<typeof PopoverRoot>['$props'] = { modelValue: true, placement: 'bottom-start', contentRole: 'region', contentId: 'panel' };
// @ts-expect-error placement is not a positioning strategy.
const invalid1: InstanceType<typeof PopoverRoot>['$props'] = { placement: 'fixed' };
void [valid1, invalid1];

const valid2: InstanceType<typeof PopoverRoot>['$props'] = { defaultOpen: true, contentRole: 'dialog' };
// @ts-expect-error unsupported content role.
const invalid2: InstanceType<typeof PopoverRoot>['$props'] = { contentRole: 'menu' };
void [valid2, invalid2];

void [PopoverRoot, PopoverTrigger, PopoverContent];
