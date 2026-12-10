type ElementsModule = typeof import('@vyrnforge/elements/select');
declare const elements: ElementsModule;
void elements;

// Elements uses authored HTML and DOM events; browser conformance owns those contracts.
import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { SelectRootProps } from '@vyrnforge/react/select';
import type { VfSelectRootDirective } from '@vyrnforge/angular/select';
type VueRootProps = InstanceType<typeof import('@vyrnforge/vue/select').SelectRoot>['$props'];

// Same semantic payload; preserve each framework's existing event delivery.
type VueValuePayload = Parameters<NonNullable<VueRootProps['onUpdate:value']>>[0];
const valueContract: [
  ExactUnion<Parameters<NonNullable<SelectRootProps['onValueChange']>>[0], string>,
  ExactUnion<Parameters<VfSelectRootDirective['valueChange']['emit']>[0], string>,
  ExactUnion<VueValuePayload, string>,
] = [true, true, true];
const valueValid: VueValuePayload = 'one';
// @ts-expect-error value intent rejects a number payload
const valueInvalid: VueValuePayload = 42;
void [valueContract, valueValid, valueInvalid];
type VueOpenPayload = Parameters<NonNullable<VueRootProps['onUpdate:open']>>[0];
const openContract: [
  ExactUnion<Parameters<NonNullable<SelectRootProps['onOpenChange']>>[0], boolean>,
  ExactUnion<Parameters<VfSelectRootDirective['openChange']['emit']>[0], boolean>,
  ExactUnion<VueOpenPayload, boolean>,
] = [true, true, true];
const openValid: VueOpenPayload = true;
// @ts-expect-error open intent rejects a number payload
const openInvalid: VueOpenPayload = 42;
void [openContract, openValid, openInvalid];

const readOnlyContract: [
  ExactUnion<NonNullable<SelectRootProps['readOnly']>, boolean>,
  ExactUnion<ReturnType<VfSelectRootDirective['readOnly']>, boolean>,
  ExactUnion<NonNullable<VueRootProps['readOnly']>, boolean>,
] = [true, true, true];
void readOnlyContract;
