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
