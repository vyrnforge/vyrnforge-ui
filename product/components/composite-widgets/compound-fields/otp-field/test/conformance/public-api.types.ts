type ReactModule = typeof import('@vyrnforge/react/otp-field');
type AngularModule = typeof import('@vyrnforge/angular/otp-field');
type VueModule = typeof import('@vyrnforge/vue/otp-field');
type ElementsModule = typeof import('@vyrnforge/elements/otp-field');
type Modules = [ReactModule, AngularModule, VueModule, ElementsModule];
declare const modules: Modules;
void modules;

type ReactInput = typeof import('@vyrnforge/react/otp-field').OTPFieldInput;
type VueInput = typeof import('@vyrnforge/vue/otp-field').OTPFieldInput;
declare const inputs: [ReactInput, VueInput];
void inputs;

import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { OTPFieldRootProps as ReactRootProps } from '@vyrnforge/react/otp-field';

type Value = string;
type ReactPayload = Parameters<NonNullable<ReactRootProps['onValueChange']>>[0];
type AngularRoot = InstanceType<AngularModule['VfOtpFieldRootDirective']>;
type AngularPayload = Parameters<AngularRoot['valueChange']['emit']>[0];
type VueProps = InstanceType<VueModule['OTPFieldRoot']>['$props'];
type VuePayload = Parameters<NonNullable<VueProps['onUpdate:value']>>[0];
const reactPayload: ExactUnion<ReactPayload, Value> = true;
const angularPayload: ExactUnion<AngularPayload, Value> = true;
const vuePayload: ExactUnion<VuePayload, Value> = true;
const valid: VuePayload = '001234';
// @ts-expect-error The public semantic value is not a coercion of arbitrary input.
const invalid: VuePayload = 1234;
void [reactPayload, angularPayload, vuePayload, valid, invalid];
