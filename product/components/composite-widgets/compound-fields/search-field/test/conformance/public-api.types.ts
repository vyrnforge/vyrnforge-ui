import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { SearchFieldRootProps } from '@vyrnforge/react/search-field';
import type { VfSearchFieldRootDirective } from '@vyrnforge/angular/search-field';
import type { SearchFieldRoot } from '@vyrnforge/vue/search-field';

// Elements uses authored HTML and DOM events; browser conformance owns those contracts.
type ElementsModule = typeof import('@vyrnforge/elements/search-field');
declare const elements: ElementsModule;
void elements;

type Value = string;
type VueProps = InstanceType<typeof SearchFieldRoot>['$props'];
type VuePayload = Parameters<NonNullable<VueProps['onUpdate:value']>>[0];
const payloads: [
  ExactUnion<Parameters<NonNullable<SearchFieldRootProps['onValueChange']>>[0], Value>,
  ExactUnion<Parameters<VfSearchFieldRootDirective['valueChange']['emit']>[0], Value>,
  ExactUnion<VuePayload, Value>,
] = [true, true, true];
const valid: VuePayload = 'query';
// @ts-expect-error the payload must match the documented semantic value
const invalid: VuePayload = 42;
void [payloads, valid, invalid];
