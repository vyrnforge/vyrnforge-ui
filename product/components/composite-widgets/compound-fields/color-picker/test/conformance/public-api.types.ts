type ReactModule = typeof import('@vyrnforge/react/color-picker');
type AngularModule = typeof import('@vyrnforge/angular/color-picker');
type VueModule = typeof import('@vyrnforge/vue/color-picker');
type ElementsModule = typeof import('@vyrnforge/elements/color-picker');
type Modules = [ReactModule, AngularModule, VueModule, ElementsModule];
declare const modules: Modules;
void modules;

import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { ColorPickerRootProps as ReactRootProps } from '@vyrnforge/react/color-picker';

type Value = string;
type ReactPayload = Parameters<NonNullable<ReactRootProps['onValueChange']>>[0];
type AngularRoot = InstanceType<AngularModule['VfColorPickerRootDirective']>;
type AngularPayload = Parameters<AngularRoot['valueChange']['emit']>[0];
type VueProps = InstanceType<VueModule['ColorPickerRoot']>['$props'];
type VuePayload = Parameters<NonNullable<VueProps['onUpdate:value']>>[0];
const reactPayload: ExactUnion<ReactPayload, Value> = true;
const angularPayload: ExactUnion<AngularPayload, Value> = true;
const vuePayload: ExactUnion<VuePayload, Value> = true;
const valid: VuePayload = '#123456';
// @ts-expect-error The public semantic value is not a coercion of arbitrary input.
const invalid: VuePayload = 123456;
void [reactPayload, angularPayload, vuePayload, valid, invalid];
