import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { PasswordFieldRootProps } from '@vyrnforge/react/password-field';
import type { VfPasswordFieldRootDirective } from '@vyrnforge/angular/password-field';
import type { PasswordFieldRoot } from '@vyrnforge/vue/password-field';

// Elements uses authored HTML and DOM events; browser conformance owns those contracts.
type ElementsModule = typeof import('@vyrnforge/elements/password-field');
declare const elements: ElementsModule;
void elements;

type Value = boolean;
type VueProps = InstanceType<typeof PasswordFieldRoot>['$props'];
type VuePayload = Parameters<NonNullable<VueProps['onUpdate:visible']>>[0];
const payloads: [
  ExactUnion<Parameters<NonNullable<PasswordFieldRootProps['onVisibleChange']>>[0], Value>,
  ExactUnion<Parameters<VfPasswordFieldRootDirective['visibleChange']['emit']>[0], Value>,
  ExactUnion<VuePayload, Value>,
] = [true, true, true];
const valid: VuePayload = true;
// @ts-expect-error the payload must match the documented semantic value
const invalid: VuePayload = 'true';
void [payloads, valid, invalid];

type ReactToggleProps = import('@vyrnforge/react/password-field').PasswordFieldToggleProps;
const authoredLabels: Pick<ReactToggleProps, 'showLabel' | 'hideLabel'> = {
  showLabel: 'Show password',
  hideLabel: 'Hide password',
};
void authoredLabels;
