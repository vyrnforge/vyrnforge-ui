import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { DialogDismissReason as ReactDismissReason } from '@vyrnforge/react/dialog';
import type { DialogDismissReason as AngularDismissReason } from '@vyrnforge/angular/dialog';
import type { DialogDismissReason as VueDismissReason } from '@vyrnforge/vue/dialog';

import type { DialogDismissReason as ElementsDismissReason } from '@vyrnforge/elements/dialog';

type DismissReason = 'escape' | 'backdrop' | 'close-control';
const reasons: [
  ExactUnion<ReactDismissReason, DismissReason>,
  ExactUnion<AngularDismissReason, DismissReason>,
  ExactUnion<VueDismissReason, DismissReason>,
  ExactUnion<ElementsDismissReason, DismissReason>,
] = [true, true, true, true];
void reasons;

import type { DialogRoot as VueRoot } from '@vyrnforge/vue/dialog';
import type { DialogRootProps as ReactRootProps } from '@vyrnforge/react/dialog';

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
