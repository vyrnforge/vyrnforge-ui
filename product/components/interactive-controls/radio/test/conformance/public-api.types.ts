import type { ExactUnion } from '../../../../../_test-support/types/exact-union.js';
import type { RadioProps } from '@vyrnforge/react/radio';
import type { VfRadioDirective } from '@vyrnforge/angular/radio';
import type { Radio } from '@vyrnforge/vue/radio';

type VueProps = InstanceType<typeof Radio>['$props'];
type Size = 'sm' | 'md' | 'lg' | undefined;

// Native radio groups own selection and submission. Only the shared visual size
// is a library-specific input here; do not invent a separate selection event.
const sizes: [
  ExactUnion<RadioProps['size'], Size>,
  ExactUnion<ReturnType<VfRadioDirective['size']>, Size>,
  ExactUnion<VueProps['size'], Size>,
] = [true, true, true];

void sizes;
