type ReactModule = typeof import('@vyrnforge/react/carousel');
type AngularModule = typeof import('@vyrnforge/angular/carousel');
type VueModule = typeof import('@vyrnforge/vue/carousel');
type ElementsModule = typeof import('@vyrnforge/elements/carousel');
type Modules = [ReactModule, AngularModule, VueModule, ElementsModule];
declare const modules: Modules;
void modules;

import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { CarouselRootProps } from '@vyrnforge/react/carousel';

type VueProps = InstanceType<VueModule['CarouselRoot']>['$props'];
type AngularRoot = InstanceType<AngularModule['VfCarouselRootDirective']>;
type VuePayload = Parameters<NonNullable<VueProps['onUpdate:index']>>[0];
const vue: ExactUnion<VuePayload, number> = true;
const react: ExactUnion<Parameters<NonNullable<CarouselRootProps['onIndexChange']>>[0], number> = true;
const angular: ExactUnion<Parameters<AngularRoot['indexChange']['emit']>[0], number> = true;
// @ts-expect-error The semantic value is numeric, not a string.
const invalid: VuePayload = '1';
void [vue, react, angular, invalid];
