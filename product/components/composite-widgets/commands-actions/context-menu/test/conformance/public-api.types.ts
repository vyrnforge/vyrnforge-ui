type ReactModule = typeof import('@vyrnforge/react/context-menu');
type AngularModule = typeof import('@vyrnforge/angular/context-menu');
type VueModule = typeof import('@vyrnforge/vue/context-menu');
type ElementsModule = typeof import('@vyrnforge/elements/context-menu');
type Modules = [ReactModule, AngularModule, VueModule, ElementsModule];
declare const modules: Modules;
void modules;

import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { ContextMenuRootProps, ContextMenuItemProps } from '@vyrnforge/react/context-menu';

type VueRootProps = InstanceType<VueModule['ContextMenuRoot']>['$props'];
type VueItemProps = InstanceType<VueModule['ContextMenuItem']>['$props'];
type AngularRoot = InstanceType<AngularModule['VfContextMenuRootDirective']>;
type AngularItem = InstanceType<AngularModule['VfContextMenuItemDirective']>;
type OpenPayload = Parameters<NonNullable<VueRootProps['onUpdate:open']>>[0];
type SelectionArgs = Parameters<NonNullable<VueItemProps['onSelect']>>;
const reactOpen: ExactUnion<Parameters<NonNullable<ContextMenuRootProps['onOpenChange']>>[0], boolean> = true;
const angularOpen: ExactUnion<Parameters<AngularRoot['openChange']['emit']>[0], boolean> = true;
const vueOpen: ExactUnion<OpenPayload, boolean> = true;
const reactSelection: ExactUnion<Parameters<NonNullable<ContextMenuItemProps['onSelect']>>, []> = true;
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
