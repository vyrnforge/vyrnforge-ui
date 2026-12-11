type ReactModule = typeof import('@vyrnforge/react/split-button');
type AngularModule = typeof import('@vyrnforge/angular/split-button');
type VueModule = typeof import('@vyrnforge/vue/split-button');
type ElementsModule = typeof import('@vyrnforge/elements/split-button');
type Modules = [ReactModule, AngularModule, VueModule, ElementsModule];
declare const modules: Modules;
void modules;

import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { SplitButtonItemProps } from '@vyrnforge/react/split-button';

type VueItemProps = InstanceType<VueModule['SplitButtonItem']>['$props'];
const vueSelection: ExactUnion<Parameters<NonNullable<VueItemProps['onSelect']>>, []> = true;
const reactSelection: ExactUnion<Parameters<NonNullable<SplitButtonItemProps['onSelect']>>, []> = true;
void [vueSelection, reactSelection];
