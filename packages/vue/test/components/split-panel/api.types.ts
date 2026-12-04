import { SplitPanelRoot, SplitPanelPane, SplitPanelResizeHandle } from '@vyrnforge/vue/split-panel';

const valid1: InstanceType<typeof SplitPanelRoot>['$props'] = { size: 40, defaultSize: 50, min: 10, max: 90 };
// @ts-expect-error size is numeric.
const invalid1: InstanceType<typeof SplitPanelRoot>['$props'] = { size: '40%' };
void [valid1, invalid1];

void [SplitPanelRoot, SplitPanelPane, SplitPanelResizeHandle];
