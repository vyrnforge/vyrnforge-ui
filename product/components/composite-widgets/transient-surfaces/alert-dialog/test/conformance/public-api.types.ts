type ReactModule = typeof import('@vyrnforge/react/alert-dialog');
type AngularModule = typeof import('@vyrnforge/angular/alert-dialog');
type VueModule = typeof import('@vyrnforge/vue/alert-dialog');
type ElementsModule = typeof import('@vyrnforge/elements/alert-dialog');
type Modules = [ReactModule, AngularModule, VueModule, ElementsModule];
declare const modules: Modules;
void modules;

import type {
  VfAlertDialogRootDirective,
  AlertDialogDismissReason,
  AlertDialogDismissRequest,
} from '@vyrnforge/angular/alert-dialog';
import type { InputSignal, InputSignalWithTransform, OutputEmitterRef, Signal } from '@angular/core';
import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';

declare const root: VfAlertDialogRootDirective;
const open: InputSignal<boolean | undefined> = root.open;
const defaultOpen: InputSignalWithTransform<boolean, unknown> = root.defaultOpen;
const desiredOpen: Signal<boolean> = root.desiredOpen;
const openChange: OutputEmitterRef<boolean> = root.openChange;
const dismissRequest: OutputEmitterRef<AlertDialogDismissRequest> = root.dismissRequest;
const reasons: ExactUnion<AlertDialogDismissReason, 'escape' | 'close-control'> = true;
// The public AlertDialog API must not expose Dialog's backdrop policy.
// @ts-expect-error AlertDialog never exposes backdrop dismissal.
void root.backdropDismiss;
// @ts-expect-error AlertDialog's reason union excludes backdrop.
root.requestDismiss('backdrop');
void [open, defaultOpen, desiredOpen, openChange, dismissRequest, reasons];
