type ReactModule = typeof import('@vyrnforge/react/toolbar');
type AngularModule = typeof import('@vyrnforge/angular/toolbar');
type VueModule = typeof import('@vyrnforge/vue/toolbar');
type ElementsModule = typeof import('@vyrnforge/elements/toolbar');
type Modules = [ReactModule, AngularModule, VueModule, ElementsModule];
declare const modules: Modules;
void modules;

import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { ToolbarOrientation as ReactOrientation } from '@vyrnforge/react/toolbar';
import type { ToolbarOrientation as AngularOrientation } from '@vyrnforge/angular/toolbar';
import type { ToolbarOrientation as VueOrientation } from '@vyrnforge/vue/toolbar';

type Orientation = 'horizontal' | 'vertical';
type VueRootProps = InstanceType<VueModule['ToolbarRoot']>['$props'];
const reactOrientation: ExactUnion<ReactOrientation, Orientation> = true;
const angularOrientation: ExactUnion<AngularOrientation, Orientation> = true;
const vueOrientation: ExactUnion<VueOrientation, Orientation> = true;
const vueProp: ExactUnion<NonNullable<VueRootProps['orientation']>, Orientation> = true;
// @ts-expect-error Orientation is the keyboard navigation axis, not placement.
const invalid: Orientation = 'start';
void [reactOrientation, angularOrientation, vueOrientation, vueProp, invalid];
