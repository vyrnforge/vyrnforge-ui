type ReactControl = typeof import('@vyrnforge/react/toggle-button').ToggleButton;
type AngularControl = typeof import('@vyrnforge/angular/toggle-button').VfToggleButtonDirective;
type VueControl = typeof import('@vyrnforge/vue/toggle-button').ToggleButton;
type WebConnector = typeof import('@vyrnforge/web/toggle-button').connectToggleButton;
const values: [ReactControl | undefined, AngularControl | undefined, VueControl | undefined, WebConnector | undefined] = [undefined, undefined, undefined, undefined];
void values;

import type { ExactUnion } from '../../../../../_test-support/types/exact-union.js';
import type { ToggleButtonProps } from '@vyrnforge/react/toggle-button';
import type { ToggleButtonConnectOptions } from '@vyrnforge/web/toggle-button';
import type { MouseEvent as ReactMouseEvent } from 'react';

type VueProps = InstanceType<VueControl>['$props'];
type AngularRoot = InstanceType<AngularControl>;
type AngularPayload = Parameters<Parameters<AngularRoot['pressed']['subscribe']>[0]>[0];
type VueModel = Parameters<NonNullable<VueProps['onUpdate:pressed']>>;
type VueChange = Parameters<NonNullable<VueProps['onPressedChange']>>;
type ReactChange = Parameters<NonNullable<ToggleButtonProps['onPressedChange']>>;
type WebChange = Parameters<NonNullable<ToggleButtonConnectOptions['onPressedChange']>>;
const model: ExactUnion<VueModel, [boolean]> = true;
const vue: ExactUnion<VueChange, [boolean, MouseEvent]> = true;
const react: ExactUnion<ReactChange, [boolean, ReactMouseEvent<HTMLButtonElement>]> = true;
const web: ExactUnion<WebChange, [boolean, MouseEvent]> = true;
const angular: ExactUnion<AngularPayload, boolean> = true;
type Size = 'sm' | 'md' | 'lg';
const reactSize: ExactUnion<NonNullable<ToggleButtonProps['size']>, Size> = true;
const vueSize: ExactUnion<NonNullable<VueProps['size']>, Size> = true;
const angularSize: ExactUnion<NonNullable<ReturnType<AngularRoot['size']>>, Size> = true;
// @ts-expect-error Pressed state is not a string.
const invalid: VueModel = ['true'];
// @ts-expect-error The existing change event carries the original native event.
const missingEvent: VueChange = [true];
void [model, vue, react, web, angular, reactSize, vueSize, angularSize, invalid, missingEvent];
