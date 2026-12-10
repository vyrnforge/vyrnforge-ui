type ElementsModule = typeof import('@vyrnforge/elements/multi-select');
declare const elements: ElementsModule;
void elements;

// Elements uses authored HTML and DOM events; browser conformance owns those contracts.
import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { MultiSelectRootProps } from '@vyrnforge/react/multi-select';
import type { VfMultiSelectRootDirective } from '@vyrnforge/angular/multi-select';
type VueRootProps = InstanceType<typeof import('@vyrnforge/vue/multi-select').MultiSelectRoot>['$props'];

// Same semantic payload; preserve each framework's existing event delivery.
type VueValuePayload = Parameters<NonNullable<VueRootProps['onUpdate:value']>>[0];
const valueContract: [
  ExactUnion<Parameters<NonNullable<MultiSelectRootProps['onValueChange']>>[0], string[]>,
  ExactUnion<Parameters<VfMultiSelectRootDirective['valueChange']['emit']>[0], string[]>,
  ExactUnion<VueValuePayload, string[]>,
] = [true, true, true];
const valueValid: VueValuePayload = ['one', 'two'];
// @ts-expect-error value intent rejects a number payload
const valueInvalid: VueValuePayload = 42;
void [valueContract, valueValid, valueInvalid];
// @ts-expect-error multiple selection is not a scalar
const scalarSelection: VueValuePayload = 'one';
void scalarSelection;
