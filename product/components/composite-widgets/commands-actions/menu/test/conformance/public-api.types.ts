type ReactModule = typeof import('@vyrnforge/react/menu');
type AngularModule = typeof import('@vyrnforge/angular/menu');
type VueModule = typeof import('@vyrnforge/vue/menu');
type ElementsModule = typeof import('@vyrnforge/elements/menu');
type Modules = [ReactModule, AngularModule, VueModule, ElementsModule];
declare const modules: Modules;
void modules;

import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { MenuRootProps, MenuItemProps } from '@vyrnforge/react/menu';

type VueRootProps = InstanceType<VueModule['MenuRoot']>['$props'];
type VueItemProps = InstanceType<VueModule['MenuItem']>['$props'];
type AngularRoot = InstanceType<AngularModule['VfMenuRootDirective']>;
type AngularItem = InstanceType<AngularModule['VfMenuItemDirective']>;
type OpenPayload = Parameters<NonNullable<VueRootProps['onUpdate:open']>>[0];
type SelectionArgs = Parameters<NonNullable<VueItemProps['onSelect']>>;
const reactOpen: ExactUnion<Parameters<NonNullable<MenuRootProps['onOpenChange']>>[0], boolean> = true;
const angularOpen: ExactUnion<Parameters<AngularRoot['openChange']['emit']>[0], boolean> = true;
const vueOpen: ExactUnion<OpenPayload, boolean> = true;
const reactSelection: ExactUnion<Parameters<NonNullable<MenuItemProps['onSelect']>>, []> = true;
const vueSelection: ExactUnion<SelectionArgs, []> = true;
declare const item: AngularItem;
item.selected.emit();
// @ts-expect-error Selection is command intent, not a value selection.
item.selected.emit('command');
// @ts-expect-error Open state must be boolean.
const invalidOpen: OpenPayload = 'true';
// @ts-expect-error The Vue command event has no payload.
const invalidSelection: SelectionArgs = ['command'];
void [reactOpen, angularOpen, vueOpen, reactSelection, vueSelection, invalidOpen, invalidSelection];
