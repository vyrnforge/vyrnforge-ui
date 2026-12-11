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

import type { DrawerRoot as VueRoot } from '@vyrnforge/vue/drawer';
import type { DrawerRootProps as ReactRootProps } from '@vyrnforge/react/drawer';

type VueProps = InstanceType<typeof VueRoot>['$props'];
type VueModelPayload = Parameters<NonNullable<VueProps['onUpdate:modelValue']>>[0];
type VueOpenPayload = Parameters<NonNullable<VueProps['onOpenChange']>>[0];
type VueRequest = Parameters<NonNullable<VueProps['onDismissRequest']>>[0];
type ReactRequest = Parameters<NonNullable<ReactRootProps['onDismissRequest']>>[0];
type ModalReason = 'escape' | 'backdrop' | 'close-control';
const modelType: ExactUnion<VueModelPayload, boolean> = true;
const openType: ExactUnion<VueOpenPayload, boolean> = true;
const vueReason: ExactUnion<VueRequest['reason'], ModalReason> = true;
const reactReason: ExactUnion<ReactRequest['reason'], ModalReason> = true;
declare const request: VueRequest;
request.preventDefault();
const canceled: boolean = request.defaultPrevented;
// @ts-expect-error Open-state notifications carry booleans.
const invalidOpen: VueOpenPayload = 'false';
// @ts-expect-error Unsupported dismissal reasons cannot be delivered.
const invalidReason: VueRequest['reason'] = 'outside';
void [modelType, openType, vueReason, reactReason, canceled, invalidOpen, invalidReason];
