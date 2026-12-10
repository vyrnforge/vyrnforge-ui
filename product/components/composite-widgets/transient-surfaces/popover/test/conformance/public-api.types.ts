import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { PopoverRootProps } from '@vyrnforge/react/popover';
import type { VfPopoverRootDirective } from '@vyrnforge/angular/popover';
import type { PopoverRoot } from '@vyrnforge/vue/popover';

type ElementsModule = typeof import('@vyrnforge/elements/popover');
declare const elements: ElementsModule;
void elements;

type VueProps = InstanceType<typeof PopoverRoot>['$props'];
type VueModelPayload = Parameters<NonNullable<VueProps['onUpdate:modelValue']>>[0];
type VueOpenPayload = Parameters<NonNullable<VueProps['onOpenChange']>>[0];
const payloads: [
  ExactUnion<Parameters<NonNullable<PopoverRootProps['onOpenChange']>>[0], boolean>,
  ExactUnion<Parameters<VfPopoverRootDirective['openChange']['emit']>[0], boolean>,
  ExactUnion<VueModelPayload, boolean>,
  ExactUnion<VueOpenPayload, boolean>,
] = [true, true, true, true];
const valid: VueOpenPayload = false;
// @ts-expect-error Open state is a boolean, not a string.
const invalid: VueModelPayload = 'false';
void [payloads, valid, invalid];
