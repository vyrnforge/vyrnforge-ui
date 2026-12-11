type ReactModule = typeof import('@vyrnforge/react/number-field');
type AngularModule = typeof import('@vyrnforge/angular/number-field');
type VueModule = typeof import('@vyrnforge/vue/number-field');
type ElementsModule = typeof import('@vyrnforge/elements/number-field');
type Modules = [ReactModule, AngularModule, VueModule, ElementsModule];
declare const modules: Modules;
void modules;

type NumberFieldRootProps = import('@vyrnforge/react/number-field').NumberFieldRootProps;
const nullableRoot: NumberFieldRootProps = {
  value: null,
  defaultValue: null,
  step: 'any',
  onValueChange(value) {
    const committed: number | null = value;
    void committed;
  },
};
void nullableRoot;

type NumberFieldProps = import('@vyrnforge/react/number-field').NumberFieldProps;
const composed: NumberFieldProps = {
  label: 'Quantity',
  defaultValue: null,
  min: -10,
  step: 0.1,
  variant: 'filled',
  stepControls: 'horizontal',
  incrementLabel: 'Add',
  decrementLabel: 'Remove',
};
const native: NumberFieldProps = { label: 'Quantity', value: 0, stepControls: 'none' };
// @ts-expect-error Custom actions need authored accessible names.
const missingNames: NumberFieldProps = { label: 'Quantity', stepControls: 'stacked' };
// @ts-expect-error Numeric values are numbers or null.
const stringValue: NumberFieldProps = { label: 'Quantity', value: '3' };
void [composed, native, missingNames, stringValue];

import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { NumberFieldRootProps as ReactRootProps } from '@vyrnforge/react/number-field';

type Value = number | null;
type ReactPayload = Parameters<NonNullable<ReactRootProps['onValueChange']>>[0];
type AngularRoot = InstanceType<AngularModule['VfNumberFieldRootDirective']>;
type AngularPayload = Parameters<AngularRoot['valueChange']['emit']>[0];
type VueProps = InstanceType<VueModule['NumberFieldRoot']>['$props'];
type VuePayload = Parameters<NonNullable<VueProps['onUpdate:value']>>[0];
const reactPayload: ExactUnion<ReactPayload, Value> = true;
const angularPayload: ExactUnion<AngularPayload, Value> = true;
const vuePayload: ExactUnion<VuePayload, Value> = true;
const valid: VuePayload = null;
// @ts-expect-error The public semantic value is not a coercion of arbitrary input.
const invalid: VuePayload = '3';
void [reactPayload, angularPayload, vuePayload, valid, invalid];
