type ReactModule = typeof import('@vyrnforge/react/drawer');
type AngularModule = typeof import('@vyrnforge/angular/drawer');
type VueModule = typeof import('@vyrnforge/vue/drawer');
type ElementsModule = typeof import('@vyrnforge/elements/drawer');
type Modules = [ReactModule, AngularModule, VueModule, ElementsModule];
declare const modules: Modules;
void modules;

import type {
  VfDrawerRootDirective,
  DrawerDismissReason,
  DrawerDismissRequest,
  DrawerPlacement,
} from '@vyrnforge/angular/drawer';
import type { InputSignal, InputSignalWithTransform, OutputEmitterRef, Signal } from '@angular/core';
import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';

declare const root: VfDrawerRootDirective;
const open: InputSignal<boolean | undefined> = root.open;
const defaultOpen: InputSignalWithTransform<boolean, unknown> = root.defaultOpen;
const backdropDismiss: InputSignalWithTransform<boolean, unknown> = root.backdropDismiss;
const placement: InputSignal<DrawerPlacement> = root.placement;
const desiredOpen: Signal<boolean> = root.desiredOpen;
const openChange: OutputEmitterRef<boolean> = root.openChange;
const dismissRequest: OutputEmitterRef<DrawerDismissRequest> = root.dismissRequest;
const reasons: ExactUnion<DrawerDismissReason, 'escape' | 'backdrop' | 'close-control'> = true;
void [open, defaultOpen, backdropDismiss, placement, desiredOpen, openChange, dismissRequest, reasons];
