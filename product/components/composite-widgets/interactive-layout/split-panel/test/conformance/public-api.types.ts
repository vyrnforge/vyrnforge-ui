type ReactModule = typeof import('@vyrnforge/react/split-panel');
type AngularModule = typeof import('@vyrnforge/angular/split-panel');
type VueModule = typeof import('@vyrnforge/vue/split-panel');
type ElementsModule = typeof import('@vyrnforge/elements/split-panel');
type Modules = [ReactModule, AngularModule, VueModule, ElementsModule];
declare const modules: Modules;
void modules;

import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { SplitPanelRootProps } from '@vyrnforge/react/split-panel';

type VueProps = InstanceType<VueModule['SplitPanelRoot']>['$props'];
type AngularRoot = InstanceType<AngularModule['VfSplitPanelRootDirective']>;
type VuePayload = Parameters<NonNullable<VueProps['onUpdate:size']>>[0];
const vue: ExactUnion<VuePayload, number> = true;
const react: ExactUnion<Parameters<NonNullable<SplitPanelRootProps['onSizeChange']>>[0], number> = true;
const angular: ExactUnion<Parameters<AngularRoot['sizeChange']['emit']>[0], number> = true;
// @ts-expect-error The semantic value is numeric, not a string.
const invalid: VuePayload = '1';
void [vue, react, angular, invalid];
