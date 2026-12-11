type ReactModule = typeof import('@vyrnforge/react/menubar');
type AngularModule = typeof import('@vyrnforge/angular/menubar');
type VueModule = typeof import('@vyrnforge/vue/menubar');
type ElementsModule = typeof import('@vyrnforge/elements/menubar');
type Modules = [ReactModule, AngularModule, VueModule, ElementsModule];
declare const modules: Modules;
void modules;

import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { MenubarMenuProps, MenubarItemProps } from '@vyrnforge/react/menubar';

type VueMenuProps = InstanceType<VueModule['MenubarMenu']>['$props'];
type VueItemProps = InstanceType<VueModule['MenubarItem']>['$props'];
const open: ExactUnion<Parameters<NonNullable<VueMenuProps['onUpdate:open']>>[0], boolean> = true;
const selection: ExactUnion<Parameters<NonNullable<VueItemProps['onSelect']>>, []> = true;
const reactOpen: ExactUnion<Parameters<NonNullable<MenubarMenuProps['onOpenChange']>>[0], boolean> = true;
const reactSelection: ExactUnion<Parameters<NonNullable<MenubarItemProps['onSelect']>>, []> = true;
void [open, selection, reactOpen, reactSelection];
