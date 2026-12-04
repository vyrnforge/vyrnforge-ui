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
