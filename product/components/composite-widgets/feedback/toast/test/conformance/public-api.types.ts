import type { ToastRootProps as ReactToastRootProps } from '@vyrnforge/react/toast';
import type { VfToastRootDirective } from '@vyrnforge/angular/toast';
import type { ToastRoot as VueToastRoot, ToastClose as VueToastClose } from '@vyrnforge/vue/toast';
import type { VfToastElement, ToastOpenChangeDetail } from '@vyrnforge/elements/toast';

const reactProps: ReactToastRootProps = {
  defaultOpen: true,
  duration: 5000,
  onOpenChange(open) {
    void open;
  },
};
void reactProps;

declare const angularRoot: VfToastRootDirective;
const angularOpen: boolean | undefined = angularRoot.open();
const angularDuration: number = angularRoot.duration();
void angularOpen;
void angularDuration;

type VueToastRootProps = InstanceType<typeof VueToastRoot>['$props'];
const vueProps: VueToastRootProps = {
  open: true,
  defaultOpen: true,
  duration: 5000,
  'onUpdate:open': (open: boolean) => {
    void open;
  },
  onOpenChange: (open: boolean) => {
    void open;
  },
};
void vueProps;

declare const element: VfToastElement;
element.open = true;
element.open = false;
element.open = undefined;
element.defaultOpen = true;
element.duration = 5000;
const detail: ToastOpenChangeDetail = { open: false };
void detail;

import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';

type ModelPayload = Parameters<NonNullable<VueToastRootProps['onUpdate:open']>>[0];
type OpenPayload = Parameters<NonNullable<VueToastRootProps['onOpenChange']>>[0];
type CloseProps = InstanceType<typeof VueToastClose>['$props'];
type DismissArgs = Parameters<NonNullable<CloseProps['onDismiss']>>;
const reactPayload: ExactUnion<Parameters<NonNullable<ReactToastRootProps['onOpenChange']>>[0], boolean> = true;
const angularPayload: ExactUnion<Parameters<VfToastRootDirective['openChange']['emit']>[0], boolean> = true;
const elementPayload: ExactUnion<ToastOpenChangeDetail['open'], boolean> = true;
const model: ExactUnion<ModelPayload, boolean> = true;
const open: ExactUnion<OpenPayload, boolean> = true;
const dismiss: ExactUnion<DismissArgs, []> = true;
// @ts-expect-error Open state is not a string.
const invalid: OpenPayload = 'false';
// @ts-expect-error The Vue close notification has no payload.
const invalidDismiss: DismissArgs = [false];
void [reactPayload, angularPayload, elementPayload, model, open, dismiss, invalid, invalidDismiss];
