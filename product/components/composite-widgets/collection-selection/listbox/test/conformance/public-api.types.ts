import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type {
  ListboxRootProps,
  ListboxOptionProps,
  ListboxSelectionMode as ReactMode,
  ListboxValue as ReactValue,
} from '@vyrnforge/react/listbox';
import type {
  ListboxSelectionMode as AngularMode,
  ListboxValue as AngularValue,
  VfListboxRootDirective,
  VfListboxOptionDirective,
} from '@vyrnforge/angular/listbox';
import type { ListboxRoot, ListboxOption, ListboxSelectionMode as VueMode } from '@vyrnforge/vue/listbox';

// Elements uses authored HTML attributes and CustomEvent detail, not framework
// props. Its selection/focus semantics are covered by actual browser fixtures.
type ElementsModule = typeof import('@vyrnforge/elements/listbox');
declare const elements: ElementsModule;
void elements;

type Mode = 'single' | 'multiple';
type Value = string | string[];
type VueRootProps = InstanceType<typeof ListboxRoot>['$props'];
type VueOptionProps = InstanceType<typeof ListboxOption>['$props'];
type ReactChange = NonNullable<ListboxRootProps['onValueChange']>;
type AngularChange = VfListboxRootDirective['valueChange']['emit'];
type VueChange = NonNullable<VueRootProps['onUpdate:value']>;

// Compare closed semantic unions and emitted payloads, not framework syntax.
const modes: [
  ExactUnion<ReactMode, Mode>,
  ExactUnion<AngularMode, Mode>,
  ExactUnion<VueMode, Mode>,
  ExactUnion<NonNullable<ListboxRootProps['selectionMode']>, Mode>,
  ExactUnion<ReturnType<VfListboxRootDirective['selectionMode']>, Mode>,
  ExactUnion<NonNullable<VueRootProps['selectionMode']>, Mode>,
] = [true, true, true, true, true, true];
const values: [
  ExactUnion<ReactValue, Value>,
  ExactUnion<AngularValue, Value>,
  ExactUnion<NonNullable<ListboxRootProps['value']>, Value>,
  ExactUnion<ReturnType<VfListboxRootDirective['value']>, Value | undefined>,
  ExactUnion<NonNullable<VueRootProps['value']>, Value>,
  ExactUnion<NonNullable<ListboxRootProps['defaultValue']>, Value>,
  ExactUnion<ReturnType<VfListboxRootDirective['defaultValue']>, Value | undefined>,
  ExactUnion<NonNullable<VueRootProps['defaultValue']>, Value>,
] = [true, true, true, true, true, true, true, true];
const payloads: [
  ExactUnion<Parameters<ReactChange>[0], Value>,
  ExactUnion<Parameters<AngularChange>[0], Value>,
  ExactUnion<Parameters<VueChange>[0], Value>,
] = [true, true, true];
const identities: [
  ExactUnion<ListboxOptionProps['value'], string>,
  ExactUnion<ReturnType<VfListboxOptionDirective['value']>, string>,
  ExactUnion<VueOptionProps['value'], string>,
] = [true, true, true];

const vueSingle: VueRootProps = { selectionMode: 'single', value: 'one' };
const vueMultiple: VueRootProps = { selectionMode: 'multiple', defaultValue: ['one', 'three'] };
const single: Parameters<VueChange>[0] = 'one';
const multiple: Parameters<VueChange>[0] = ['one', 'three'];
// @ts-expect-error a selection-change payload cannot be a number
const wrong: Parameters<VueChange>[0] = 1;
// @ts-expect-error selection-change arrays contain string identities
const wrongArray: Parameters<VueChange>[0] = [1];
void [modes, values, payloads, identities, vueSingle, vueMultiple, single, multiple, wrong, wrongArray];
