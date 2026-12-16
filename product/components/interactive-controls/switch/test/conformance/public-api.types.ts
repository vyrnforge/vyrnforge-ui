import type { ExactUnion } from '../../../../../_test-support/types/exact-union.js';
import type { SwitchProps } from '@vyrnforge/react/switch';
import type { VfSwitchDirective } from '@vyrnforge/angular/switch';
import type { Switch } from '@vyrnforge/vue/switch';

type VueProps = InstanceType<typeof Switch>['$props'];
type Size = 'sm' | 'md' | 'lg' | undefined;
type Shape = 'pill' | 'rounded' | 'square' | undefined;
type Variant = 'filled' | 'outlined';
type Color = 'accent' | 'success' | 'warning' | 'info' | 'danger';

const sizes: [
  ExactUnion<SwitchProps['size'], Size>,
  ExactUnion<ReturnType<VfSwitchDirective['size']>, Size>,
  ExactUnion<VueProps['size'], Size>,
] = [true, true, true];
const shapes: [
  ExactUnion<SwitchProps['shape'], Shape>,
  ExactUnion<ReturnType<VfSwitchDirective['shape']>, Shape>,
  ExactUnion<VueProps['shape'], Shape>,
] = [true, true, true];
const variants: [
  ExactUnion<SwitchProps['variant'], Variant | undefined>,
  ExactUnion<ReturnType<VfSwitchDirective['variant']>, Variant>,
  ExactUnion<VueProps['variant'], Variant | undefined>,
] = [true, true, true];
const colors: [
  ExactUnion<SwitchProps['color'], Color | undefined>,
  ExactUnion<ReturnType<VfSwitchDirective['color']>, Color>,
  ExactUnion<VueProps['color'], Color | undefined>,
] = [true, true, true];
const loading: [
  ExactUnion<SwitchProps['loading'], boolean | undefined>,
  ExactUnion<ReturnType<VfSwitchDirective['loading']>, boolean>,
  ExactUnion<VueProps['loading'], boolean | undefined>,
] = [true, true, true];
const readOnly: [
  ExactUnion<SwitchProps['readOnly'], boolean | undefined>,
  ExactUnion<ReturnType<VfSwitchDirective['readOnly']>, boolean>,
  ExactUnion<VueProps['readOnly'], boolean | undefined>,
] = [true, true, true];

// Angular deliberately uses native input change and forms rather than a
// synthetic checked-change output. React and Vue expose idiomatic boolean intents.
const checked: [
  ExactUnion<SwitchProps['checked'], boolean | undefined>,
  ExactUnion<VueProps['modelValue'], boolean | undefined>,
  ExactUnion<Parameters<NonNullable<SwitchProps['onCheckedChange']>>[0], boolean>,
  ExactUnion<Parameters<NonNullable<VueProps['onUpdate:modelValue']>>[0], boolean>,
] = [true, true, true, true];

void [sizes, shapes, variants, colors, loading, readOnly, checked];
