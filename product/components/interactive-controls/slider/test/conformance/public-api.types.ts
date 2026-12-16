import type { ExactUnion } from '../../../../../_test-support/types/exact-union.js';
import type { SliderProps } from '@vyrnforge/react/slider';
import type { VfSliderDirective } from '@vyrnforge/angular/slider';
import type { Slider } from '@vyrnforge/vue/slider';
import type { SliderTooltipOptions } from '@vyrnforge/web/slider';

type VueProps = InstanceType<typeof Slider>['$props'];
type Size = 'sm' | 'md' | 'lg' | undefined;
type Orientation = 'horizontal' | 'vertical';
type Display = 'off' | 'auto' | 'always';
type Marks = boolean | readonly { value: number; label?: string }[];
type Tooltip = boolean | SliderTooltipOptions | undefined;
type Format = ((value: number) => string) | undefined;

// The input owns the numeric value. Compare the shared presentation decisions,
// keeping each adapter's omission/default semantics rather than inventing a value API.
const sizes: [
  ExactUnion<SliderProps['size'], Size>,
  ExactUnion<ReturnType<VfSliderDirective['size']>, Size>,
  ExactUnion<VueProps['size'], Size>,
] = [true, true, true];
const orientations: [
  ExactUnion<SliderProps['orientation'], Orientation | undefined>,
  ExactUnion<ReturnType<VfSliderDirective['orientation']>, Orientation>,
  ExactUnion<VueProps['orientation'], Orientation | undefined>,
] = [true, true, true];
const marks: [
  ExactUnion<SliderProps['marks'], Marks | undefined>,
  ExactUnion<ReturnType<VfSliderDirective['marks']>, Marks>,
  ExactUnion<VueProps['marks'], Marks | undefined>,
] = [true, true, true];
const tooltips: [
  ExactUnion<SliderProps['tooltip'], Tooltip>,
  ExactUnion<ReturnType<VfSliderDirective['tooltip']>, Tooltip>,
  ExactUnion<VueProps['tooltip'], Tooltip>,
] = [true, true, true];
const displays: [
  ExactUnion<SliderProps['valueLabelDisplay'], Display | undefined>,
  ExactUnion<ReturnType<VfSliderDirective['valueLabelDisplay']>, Display>,
  ExactUnion<VueProps['valueLabelDisplay'], Display | undefined>,
] = [true, true, true];
const formatters: [
  ExactUnion<SliderProps['formatValue'], Format>,
  ExactUnion<ReturnType<VfSliderDirective['formatValue']>, Format>,
  ExactUnion<VueProps['formatValue'], Format>,
] = [true, true, true];
const formatInputs: [
  ExactUnion<Parameters<NonNullable<SliderProps['formatValue']>>[0], number>,
  ExactUnion<Parameters<NonNullable<ReturnType<VfSliderDirective['formatValue']>>>[0], number>,
  ExactUnion<Parameters<NonNullable<VueProps['formatValue']>>[0], number>,
] = [true, true, true];

void [sizes, orientations, marks, tooltips, displays, formatters, formatInputs];
