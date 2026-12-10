import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { SegmentedControlRootProps } from '@vyrnforge/react/segmented-control';
import type { VfSegmentedControlRootDirective } from '@vyrnforge/angular/segmented-control';
import type { SegmentedControlRoot } from '@vyrnforge/vue/segmented-control';

// Elements uses authored HTML and DOM events; browser conformance owns those contracts.
type ElementsModule = typeof import('@vyrnforge/elements/segmented-control');
declare const elements: ElementsModule;
void elements;

type Value = string;
type VueProps = InstanceType<typeof SegmentedControlRoot>['$props'];
type VuePayload = Parameters<NonNullable<VueProps['onUpdate:value']>>[0];
const payloads: [
  ExactUnion<Parameters<NonNullable<SegmentedControlRootProps['onValueChange']>>[0], Value>,
  ExactUnion<Parameters<VfSegmentedControlRootDirective['valueChange']['emit']>[0], Value>,
  ExactUnion<VuePayload, Value>,
] = [true, true, true];
const valid: VuePayload = 'grid';
// @ts-expect-error a value-change request must carry the documented selection value
const invalid: VuePayload = ['grid'];
void [payloads, valid, invalid];
