import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { RatingRootProps, RatingProps } from '@vyrnforge/react/rating';
import type { VfRatingRootDirective, VfRatingComponent } from '@vyrnforge/angular/rating';
import type { RatingRoot, Rating } from '@vyrnforge/vue/rating';

// Elements uses authored HTML and DOM events; browser conformance owns those contracts.
type ElementsModule = typeof import('@vyrnforge/elements/rating');
declare const elements: ElementsModule;
void elements;

type Value = number;
type VueProps = InstanceType<typeof RatingRoot>['$props'];
type VuePayload = Parameters<NonNullable<VueProps['onUpdate:value']>>[0];
const payloads: [
  ExactUnion<Parameters<NonNullable<RatingRootProps['onValueChange']>>[0], Value>,
  ExactUnion<Parameters<VfRatingRootDirective['valueChange']['emit']>[0], Value>,
  ExactUnion<VuePayload, Value>,
] = [true, true, true];
const valid: VuePayload = 2.5;
// @ts-expect-error a value-change request must carry the documented selection value
const invalid: VuePayload = 'two';
void [payloads, valid, invalid];

type VueRatingProps = InstanceType<typeof Rating>['$props'];
type VueRatingPayload = Parameters<NonNullable<VueRatingProps['onUpdate:value']>>[0];
const rating: [
  ExactUnion<Parameters<NonNullable<RatingProps['onValueChange']>>[0], Value>,
  ExactUnion<Parameters<VfRatingComponent['valueChange']['emit']>[0], Value>,
  ExactUnion<VueRatingPayload, Value>,
  ExactUnion<NonNullable<RatingProps['precision']>, 1 | 0.5>,
  ExactUnion<ReturnType<VfRatingComponent['precision']>, 1 | 0.5>,
  ExactUnion<NonNullable<VueRatingProps['precision']>, 1 | 0.5>,
] = [true, true, true, true, true, true];
// @ts-expect-error rating precision is a closed choice, not arbitrary fractions
const wrongPrecision: NonNullable<VueRatingProps['precision']> = 0.25;
void [rating, wrongPrecision];
