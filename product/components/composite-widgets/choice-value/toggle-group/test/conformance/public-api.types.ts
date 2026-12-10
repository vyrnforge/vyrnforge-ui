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
