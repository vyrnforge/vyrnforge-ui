type ReactModule = typeof import('@vyrnforge/react/combobox');
type AngularModule = typeof import('@vyrnforge/angular/combobox');
type VueModule = typeof import('@vyrnforge/vue/combobox');
type ElementsModule = typeof import('@vyrnforge/elements/combobox');
type Modules = [ReactModule, AngularModule, VueModule, ElementsModule];
declare const modules: Modules;
void modules;

const reactRootProps: import('@vyrnforge/react/combobox').ComboboxRootProps = { locale: 'tr' };
void reactRootProps;

const angularRoot = new (null as unknown as typeof import('@vyrnforge/angular/combobox').VfComboboxRootDirective)();
const angularLocale: string | undefined = angularRoot.locale();
void angularLocale;

type VueRootProps = InstanceType<typeof import('@vyrnforge/vue/combobox').ComboboxRoot>['$props'];
const vueRootProps: VueRootProps = { locale: 'tr' };
void vueRootProps;

// Elements accepts an authored HTML attribute, not a typed locale prop.
// Its actual language-dependent filtering is covered by the browser scenario.

import { Autocomplete, type AutocompleteProps, type AutocompleteFreeValue } from '@vyrnforge/react/combobox';
const options = [
  { value: 'id', label: 'Indonesia' },
  { value: 'sg', label: 'Singapore' },
] as const;
type Option = (typeof options)[number];
const single: AutocompleteProps<Option> = { label: 'Country', options, defaultValue: 'id' };
const multiple: AutocompleteProps<Option> = {
  label: 'Countries',
  options,
  multiple: true,
  defaultValue: ['id'],
  removeLabel: (label) => label,
};
const custom: AutocompleteProps<Option> = {
  label: 'Country',
  options,
  freeSolo: true,
  defaultValue: { kind: 'custom', text: 'New' },
};
const tagged: AutocompleteFreeValue<'id' | 'sg'> = { kind: 'option', value: 'sg' };
// @ts-expect-error arrays belong only to multiple mode
const wrongSingle: AutocompleteProps<Option> = { label: 'Country', options, value: ['id'] };
const wrongMultiple: AutocompleteProps<Option> = {
  label: 'Countries',
  options,
  multiple: true,
  removeLabel: (label) => label,
  // @ts-expect-error multiple selection does not accept a scalar
  value: 'id',
};
// @ts-expect-error free text must use tagged identity
const wrongCustom: AutocompleteProps<Option> = { label: 'Country', options, freeSolo: true, value: 'id' };
// @ts-expect-error authored keys are inferred
const wrongKey: AutocompleteProps<Option> = { label: 'Country', options, value: 'other' };
void [Autocomplete, single, multiple, custom, tagged, wrongSingle, wrongMultiple, wrongCustom, wrongKey];

import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { ComboboxRootProps } from '@vyrnforge/react/combobox';
import type { VfComboboxRootDirective } from '@vyrnforge/angular/combobox';

// Same semantic payload; preserve each framework's existing event delivery.
type VueValuePayload = Parameters<NonNullable<VueRootProps['onUpdate:value']>>[0];
const valueContract: [
  ExactUnion<Parameters<NonNullable<ComboboxRootProps['onValueChange']>>[0], string>,
  ExactUnion<Parameters<VfComboboxRootDirective['valueChange']['emit']>[0], string>,
  ExactUnion<VueValuePayload, string>,
] = [true, true, true];
const valueValid: VueValuePayload = 'one';
// @ts-expect-error value intent rejects a number payload
const valueInvalid: VueValuePayload = 42;
void [valueContract, valueValid, valueInvalid];
type VueQueryPayload = Parameters<NonNullable<VueRootProps['onUpdate:query']>>[0];
const queryContract: [
  ExactUnion<Parameters<NonNullable<ComboboxRootProps['onQueryChange']>>[0], string>,
  ExactUnion<Parameters<VfComboboxRootDirective['queryChange']['emit']>[0], string>,
  ExactUnion<VueQueryPayload, string>,
] = [true, true, true];
const queryValid: VueQueryPayload = 'one';
// @ts-expect-error query intent rejects a number payload
const queryInvalid: VueQueryPayload = 42;
void [queryContract, queryValid, queryInvalid];
