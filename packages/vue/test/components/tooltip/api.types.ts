import { TooltipRoot, TooltipTrigger, TooltipContent } from '@vyrnforge/vue/tooltip';

const valid1: InstanceType<typeof TooltipRoot>['$props'] = { modelValue: true, placement: 'top', openDelay: 0, closeDelay: 100 };
// @ts-expect-error unsupported placement.
const invalid1: InstanceType<typeof TooltipRoot>['$props'] = { placement: 'fixed' };
void [valid1, invalid1];

const valid2: InstanceType<typeof TooltipContent>['$props'] = { size: 'sm', arrow: true };
// @ts-expect-error unsupported size.
const invalid2: InstanceType<typeof TooltipContent>['$props'] = { size: 'xl' };
void [valid2, invalid2];

void [TooltipRoot, TooltipTrigger, TooltipContent];
