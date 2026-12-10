import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { PreviewCardRootProps } from '@vyrnforge/react/preview-card';
import type { VfPreviewCardRootDirective } from '@vyrnforge/angular/preview-card';
import type { PreviewCardRoot } from '@vyrnforge/vue/preview-card';

type ElementsModule = typeof import('@vyrnforge/elements/preview-card');
declare const elements: ElementsModule;
void elements;

type VueProps = InstanceType<typeof PreviewCardRoot>['$props'];
type VueModelPayload = Parameters<NonNullable<VueProps['onUpdate:modelValue']>>[0];
type VueOpenPayload = Parameters<NonNullable<VueProps['onOpenChange']>>[0];
const payloads: [
  ExactUnion<Parameters<NonNullable<PreviewCardRootProps['onOpenChange']>>[0], boolean>,
  ExactUnion<Parameters<VfPreviewCardRootDirective['openChange']['emit']>[0], boolean>,
  ExactUnion<VueModelPayload, boolean>,
  ExactUnion<VueOpenPayload, boolean>,
] = [true, true, true, true];
const valid: VueOpenPayload = false;
// @ts-expect-error Open state is a boolean, not a string.
const invalid: VueModelPayload = 'false';
void [payloads, valid, invalid];
