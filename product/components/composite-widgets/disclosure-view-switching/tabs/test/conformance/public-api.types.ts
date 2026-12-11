import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { TabsActivation as ReactActivation, TabsOrientation as ReactOrientation } from '@vyrnforge/react/tabs';
import type {
  TabsActivation as AngularActivation,
  TabsOrientation as AngularOrientation,
} from '@vyrnforge/angular/tabs';
import type { TabsActivation as VueActivation, TabsOrientation as VueOrientation } from '@vyrnforge/vue/tabs';
import type {
  TabsActivation as ElementsActivation,
  TabsOrientation as ElementsOrientation,
} from '@vyrnforge/elements/tabs';

// Every port must expose the full closed semantic union, not just one sample.
type Orientation = 'horizontal' | 'vertical';
type Activation = 'automatic' | 'manual';
const orientations: [
  ExactUnion<ReactOrientation, Orientation>,
  ExactUnion<AngularOrientation, Orientation>,
  ExactUnion<VueOrientation, Orientation>,
  ExactUnion<ElementsOrientation, Orientation>,
] = [true, true, true, true];
const activations: [
  ExactUnion<ReactActivation, Activation>,
  ExactUnion<AngularActivation, Activation>,
  ExactUnion<VueActivation, Activation>,
  ExactUnion<ElementsActivation, Activation>,
] = [true, true, true, true];
void [orientations, activations];

import type { TabsRootProps as ReactRootProps } from '@vyrnforge/react/tabs';
import type { TabsRoot as VueRoot } from '@vyrnforge/vue/tabs';
import type { VfTabsRootDirective } from '@vyrnforge/angular/tabs';

type Value = string;
type VueProps = InstanceType<typeof VueRoot>['$props'];
type VueModel = Parameters<NonNullable<VueProps['onUpdate:modelValue']>>[0];
type VueChange = Parameters<NonNullable<VueProps['onValueChange']>>[0];
const model: ExactUnion<VueModel, Value> = true;
const change: ExactUnion<VueChange, Value> = true;
const react: ExactUnion<Parameters<NonNullable<ReactRootProps['onValueChange']>>[0], Value> = true;
const angular: ExactUnion<Parameters<VfTabsRootDirective['valueChange']['emit']>[0], Value> = true;
// @ts-expect-error Semantic state is not an arbitrary payload.
const invalid: VueModel = 1;
void [model, change, react, angular, invalid];
