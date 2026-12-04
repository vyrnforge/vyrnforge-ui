import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { DialogDismissReason as ReactDismissReason } from '@vyrnforge/react/dialog';
import type { DialogDismissReason as AngularDismissReason } from '@vyrnforge/angular/dialog';
import type { DialogDismissReason as VueDismissReason } from '@vyrnforge/vue/dialog';

import type { DialogDismissReason as ElementsDismissReason } from '@vyrnforge/elements/dialog';

type DismissReason = 'escape' | 'backdrop' | 'close-control';
const reasons: [
  ExactUnion<ReactDismissReason, DismissReason>,
  ExactUnion<AngularDismissReason, DismissReason>,
  ExactUnion<VueDismissReason, DismissReason>,
  ExactUnion<ElementsDismissReason, DismissReason>,
] = [true, true, true, true];
void reasons;
