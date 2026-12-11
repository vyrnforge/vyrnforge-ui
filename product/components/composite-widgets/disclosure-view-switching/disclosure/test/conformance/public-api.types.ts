type ReactModule = typeof import('@vyrnforge/react/disclosure');
type AngularModule = typeof import('@vyrnforge/angular/disclosure');
type VueModule = typeof import('@vyrnforge/vue/disclosure');
type ElementsModule = typeof import('@vyrnforge/elements/disclosure');
type Modules = [ReactModule, AngularModule, VueModule, ElementsModule];
declare const modules: Modules;
void modules;

import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { DisclosureRootProps as ReactRootProps } from '@vyrnforge/react/disclosure';
import type { DisclosureRoot as VueRoot } from '@vyrnforge/vue/disclosure';
import type { VfDisclosureRootDirective } from '@vyrnforge/angular/disclosure';

type Value = boolean;
type VueProps = InstanceType<typeof VueRoot>['$props'];
type VueModel = Parameters<NonNullable<VueProps['onUpdate:modelValue']>>[0];
type VueChange = Parameters<NonNullable<VueProps['onOpenChange']>>[0];
const model: ExactUnion<VueModel, Value> = true;
const change: ExactUnion<VueChange, Value> = true;
const react: ExactUnion<Parameters<NonNullable<ReactRootProps['onOpenChange']>>[0], Value> = true;
const angular: ExactUnion<Parameters<VfDisclosureRootDirective['openChange']['emit']>[0], Value> = true;
// @ts-expect-error Semantic state is not an arbitrary payload.
const invalid: VueModel = 'true';
void [model, change, react, angular, invalid];
