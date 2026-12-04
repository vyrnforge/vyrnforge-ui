import { ToolbarRoot, ToolbarButton, ToolbarLink, ToolbarSeparator } from '@vyrnforge/vue/toolbar';

const valid1: InstanceType<typeof ToolbarRoot>['$props'] = { orientation: 'vertical' };
// @ts-expect-error unsupported orientation.
const invalid1: InstanceType<typeof ToolbarRoot>['$props'] = { orientation: 'diagonal' };
void [valid1, invalid1];

void [ToolbarRoot, ToolbarButton, ToolbarLink, ToolbarSeparator];
