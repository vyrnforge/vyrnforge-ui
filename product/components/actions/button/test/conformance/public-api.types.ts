import type { ExactUnion } from '../../../../../_test-support/types/exact-union.js';
import type {
  ButtonSize as ReactSize,
  ButtonVariant as ReactVariant,
  FabProps,
  FabShape as ReactShape,
  FabTone as ReactTone,
} from '@vyrnforge/react/button';
import type {
  ButtonSize as AngularSize,
  ButtonVariant as AngularVariant,
  FabShape as AngularShape,
  FabTone as AngularTone,
} from '@vyrnforge/angular/button';
import type {
  ButtonSize as VueSize,
  ButtonVariant as VueVariant,
  FabShape as VueShape,
  FabTone as VueTone,
} from '@vyrnforge/vue/button';

type Variant = 'solid' | 'soft' | 'outline' | 'text' | 'primary' | 'secondary' | 'ghost';
type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
type Shape = 'rounded' | 'round' | 'square';
type Tone = 'accent' | 'neutral' | 'success' | 'danger' | 'warning' | 'info';

const variants: [ExactUnion<ReactVariant, Variant>, ExactUnion<AngularVariant, Variant>, ExactUnion<VueVariant, Variant>] = [true, true, true];
const sizes: [ExactUnion<ReactSize, Size>, ExactUnion<AngularSize, Size>, ExactUnion<VueSize, Size>] = [true, true, true];
const fab: FabProps = { shape: 'round', tone: 'accent', extended: true, type: 'submit' };
const fabShapes: [ExactUnion<ReactShape, Shape>, ExactUnion<AngularShape, Shape>, ExactUnion<VueShape, Shape>] = [true, true, true];
const fabTones: [ExactUnion<ReactTone, Tone>, ExactUnion<AngularTone, Tone>, ExactUnion<VueTone, Tone>] = [true, true, true];
void [variants, sizes, fab, fabShapes, fabTones];
