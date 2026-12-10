import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { TooltipRootProps } from '@vyrnforge/react/tooltip';
import type { VfTooltipRootDirective } from '@vyrnforge/angular/tooltip';
import type { TooltipRoot } from '@vyrnforge/vue/tooltip';

type ElementsModule = typeof import('@vyrnforge/elements/tooltip');
declare const elements: ElementsModule;
void elements;

type VueProps = InstanceType<typeof TooltipRoot>['$props'];
type VueModelPayload = Parameters<NonNullable<VueProps['onUpdate:modelValue']>>[0];
type VueOpenPayload = Parameters<NonNullable<VueProps['onOpenChange']>>[0];
const payloads: [
  ExactUnion<Parameters<NonNullable<TooltipRootProps['onOpenChange']>>[0], boolean>,
  ExactUnion<Parameters<VfTooltipRootDirective['openChange']['emit']>[0], boolean>,
  ExactUnion<VueModelPayload, boolean>,
  ExactUnion<VueOpenPayload, boolean>,
] = [true, true, true, true];
const valid: VueOpenPayload = false;
// @ts-expect-error Open state is a boolean, not a string.
const invalid: VueModelPayload = 'false';
void [payloads, valid, invalid];
