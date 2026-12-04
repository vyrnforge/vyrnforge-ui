import { PreviewCardRoot, PreviewCardTrigger, PreviewCardContent } from '@vyrnforge/vue/preview-card';

const valid1: InstanceType<typeof PreviewCardRoot>['$props'] = { modelValue: true, placement: 'right-start', openDelay: 50, closeDelay: 100 };
// @ts-expect-error delay is numeric.
const invalid1: InstanceType<typeof PreviewCardRoot>['$props'] = { openDelay: '50ms' };
void [valid1, invalid1];

void [PreviewCardRoot, PreviewCardTrigger, PreviewCardContent];
