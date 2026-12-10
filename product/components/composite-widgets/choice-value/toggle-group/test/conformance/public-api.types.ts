import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { ToggleGroupRootProps } from '@vyrnforge/react/toggle-group';
import type { VfToggleGroupRootDirective } from '@vyrnforge/angular/toggle-group';
import type { ToggleGroupRoot } from '@vyrnforge/vue/toggle-group';

// Elements uses authored HTML and DOM events; browser conformance owns those contracts.
type ElementsModule = typeof import('@vyrnforge/elements/toggle-group');
declare const elements: ElementsModule;
void elements;

type Value = string | string[];
type VueProps = InstanceType<typeof ToggleGroupRoot>['$props'];
type VuePayload = Parameters<NonNullable<VueProps['onUpdate:value']>>[0];
const payloads: [
  ExactUnion<Parameters<NonNullable<ToggleGroupRootProps['onValueChange']>>[0], Value>,
  ExactUnion<Parameters<VfToggleGroupRootDirective['valueChange']['emit']>[0], Value>,
  ExactUnion<VuePayload, Value>,
] = [true, true, true];
const valid: VuePayload = 'one';
// @ts-expect-error a value-change request must carry the documented selection value
const invalid: VuePayload = 42;
void [payloads, valid, invalid];
const multiple: VuePayload = ['one', 'two'];
void multiple;

type Single = Extract<ToggleGroupRootProps, { type?: 'single' }>;
type Multiple = Extract<ToggleGroupRootProps, { type: 'multiple' }>;
const reactModeContracts: [
  ExactUnion<NonNullable<Single['value']>, string>,
  ExactUnion<NonNullable<Single['defaultValue']>, string>,
  ExactUnion<Parameters<NonNullable<Single['onValueChange']>>[0], string>,
  ExactUnion<NonNullable<Multiple['value']>, string[]>,
  ExactUnion<NonNullable<Multiple['defaultValue']>, string[]>,
  ExactUnion<Parameters<NonNullable<Multiple['onValueChange']>>[0], string[]>,
] = [true, true, true, true, true, true];

const reactSingle: ToggleGroupRootProps = {
  value: '',
  onValueChange(value) {
    const witness: ExactUnion<typeof value, string> = true;
    void [witness, value];
  },
};
const reactMultiple: ToggleGroupRootProps = {
  type: 'multiple',
  defaultValue: ['one'],
  onValueChange(value) {
    const witness: ExactUnion<typeof value, string[]> = true;
    void [witness, value];
  },
};
// @ts-expect-error omitted type defaults to single selection
const implicitSingleArray: ToggleGroupRootProps = { value: ['one'] };
// @ts-expect-error single type requires a scalar default
const wrongSingle: ToggleGroupRootProps = { type: 'single', defaultValue: ['one'] };
// @ts-expect-error multiple type requires array-valued membership
const wrongMultiple: ToggleGroupRootProps = { type: 'multiple', value: 'one' };
// @ts-expect-error a multiple callback must accept an array
const wrongListener: NonNullable<Multiple['onValueChange']> = (_value: string) => {
  void _value;
};
void [reactModeContracts, reactSingle, reactMultiple, implicitSingleArray, wrongSingle, wrongMultiple, wrongListener];
