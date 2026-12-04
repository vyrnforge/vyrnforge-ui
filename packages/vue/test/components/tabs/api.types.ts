import { TabsRoot, TabsTab, TabsPanel } from '@vyrnforge/vue/tabs';
import type {
  TabsActivation,
  TabsListProps,
  TabsOrientation,
  TabsPanelProps,
  TabsRootProps,
  TabsTabProps,
} from '@vyrnforge/vue/tabs';

const root: TabsRootProps = {
  defaultValue: 'overview',
  orientation: 'vertical',
  activation: 'manual',
  dir: 'rtl',
};
const list: TabsListProps = { 'aria-label': 'Sections' };
const tab: TabsTabProps = { value: 'overview', disabled: false };
const panel: TabsPanelProps = { value: 'overview' };
const orientations: TabsOrientation[] = ['horizontal', 'vertical'];
const activations: TabsActivation[] = ['automatic', 'manual'];
// @ts-expect-error Unsupported orientation.
const invalidOrientation: TabsOrientation = 'diagonal';
void [root, list, tab, panel, orientations, activations, invalidOrientation];

const valid1: InstanceType<typeof TabsRoot>['$props'] = { ...root, modelValue: 'overview' };
// @ts-expect-error unsupported orientation.
const invalid1: InstanceType<typeof TabsRoot>['$props'] = { orientation: 'diagonal' };
void [valid1, invalid1];

const valid2: InstanceType<typeof TabsTab>['$props'] = { ...tab };
// @ts-expect-error tab requires a value.
const invalid2: InstanceType<typeof TabsTab>['$props'] = { disabled: true };
void [valid2, invalid2];

const valid3: InstanceType<typeof TabsPanel>['$props'] = { ...panel };
// @ts-expect-error panel requires a value.
const invalid3: InstanceType<typeof TabsPanel>['$props'] = {};
void [valid3, invalid3];
