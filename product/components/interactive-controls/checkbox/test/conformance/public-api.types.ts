import type { ExactUnion } from '../../../../../_test-support/types/exact-union.js';
import type { CheckboxProps } from '@vyrnforge/react/checkbox';
import type { VfCheckboxDirective } from '@vyrnforge/angular/checkbox';
import type { Checkbox } from '@vyrnforge/vue/checkbox';

type VueProps = InstanceType<typeof Checkbox>['$props'];
type Size = 'sm' | 'md' | 'lg' | undefined;

// Omission inherits control sizing. Angular coercion is an adapter input detail;
// the resulting indeterminate state is boolean, distinct from native checked.
const sizes: [
  ExactUnion<CheckboxProps['size'], Size>,
  ExactUnion<ReturnType<VfCheckboxDirective['size']>, Size>,
  ExactUnion<VueProps['size'], Size>,
] = [true, true, true];
const mixedState: [
  ExactUnion<CheckboxProps['indeterminate'], boolean | undefined>,
  ExactUnion<ReturnType<VfCheckboxDirective['indeterminate']>, boolean>,
  ExactUnion<VueProps['indeterminate'], boolean | undefined>,
] = [true, true, true];

void [sizes, mixedState];
