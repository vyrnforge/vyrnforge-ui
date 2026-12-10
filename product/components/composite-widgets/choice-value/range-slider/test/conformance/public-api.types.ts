import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { RangeSliderRootProps } from '@vyrnforge/react/range-slider';
import type { VfRangeSliderRootDirective } from '@vyrnforge/angular/range-slider';
import type { RangeSliderRoot } from '@vyrnforge/vue/range-slider';

// Elements uses authored HTML and DOM events; browser conformance owns those contracts.
type ElementsModule = typeof import('@vyrnforge/elements/range-slider');
declare const elements: ElementsModule;
void elements;

type Value = [number, number];
type VueProps = InstanceType<typeof RangeSliderRoot>['$props'];
type VuePayload = Parameters<NonNullable<VueProps['onUpdate:value']>>[0];
const payloads: [
  ExactUnion<Parameters<NonNullable<RangeSliderRootProps['onValueChange']>>[0], Value>,
  ExactUnion<Parameters<VfRangeSliderRootDirective['valueChange']['emit']>[0], Value>,
  ExactUnion<VuePayload, Value>,
] = [true, true, true];
const valid: VuePayload = [10, 20];
// @ts-expect-error a value-change request must carry the documented selection value
const invalid: VuePayload = [10, 20, 30];
void [payloads, valid, invalid];

const inputPairs: [
  ExactUnion<NonNullable<RangeSliderRootProps['value']>, readonly [number, number]>,
  ExactUnion<ReturnType<VfRangeSliderRootDirective['value']>, readonly [number, number] | undefined>,
  ExactUnion<NonNullable<VueProps['value']>, readonly [number, number]>,
] = [true, true, true];
void inputPairs;
