type ReactModule = typeof import('@vyrnforge/react/accordion');
type AngularModule = typeof import('@vyrnforge/angular/accordion');
type VueModule = typeof import('@vyrnforge/vue/accordion');
type ElementsModule = typeof import('@vyrnforge/elements/accordion');
type Modules = [ReactModule, AngularModule, VueModule, ElementsModule];
declare const modules: Modules;
void modules;

import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { AccordionRootProps } from '@vyrnforge/react/accordion';

type Value = string | readonly string[];
type VueProps = InstanceType<VueModule['AccordionRoot']>['$props'];
type AngularRoot = InstanceType<AngularModule['VfAccordionRootDirective']>;
type VueModel = Parameters<NonNullable<VueProps['onUpdate:modelValue']>>[0];
type VueChange = Parameters<NonNullable<VueProps['onValueChange']>>[0];
const model: ExactUnion<VueModel, Value> = true;
const change: ExactUnion<VueChange, Value> = true;
const react: ExactUnion<Parameters<NonNullable<AccordionRootProps['onValueChange']>>[0], Value> = true;
const angular: ExactUnion<Parameters<AngularRoot['valueChange']['emit']>[0], Value> = true;
// @ts-expect-error Accordion values are string keys, not numeric indices.
const invalid: VueModel = 1;
void [model, change, react, angular, invalid];
