import { ThemeScope } from '@vyrnforge/react';
import { Select, type SelectProps, type SelectOptionData } from '@vyrnforge/react/select';
import { Autocomplete, type AutocompleteProps, type AutocompleteFreeValue, type AutocompleteOptionData, type AutocompleteOptionState, type AutocompleteResultState, type AutocompleteSelectionProps } from '@vyrnforge/react/combobox';
import { NativeSelect, type NativeSelectProps } from '@vyrnforge/react/native-select';
import { TextField } from '@vyrnforge/react/text-field';
import { useId, useState, type ComponentProps } from 'react';
import { Button } from '@vyrnforge/react/button';
import { checkIcon } from '@vyrnforge/icons/check';
import { Avatar } from '@vyrnforge/react/avatar';
import { DialogHeader, DialogBody, DialogFooter, DialogRoot, DialogTitle } from '@vyrnforge/react/dialog';
import { Icon } from '@vyrnforge/react/icon';
import { userIcon } from '@vyrnforge/icons/user';
import { Flow } from '@vyrnforge/react/layout';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { studioField, resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import nativeSelectStudio from '../../../../../../../product/components/interactive-controls/native-select/docs/studio.json' with { type: 'json' };
import selectStudio from '../../../../../../../product/components/composite-widgets/collection-selection/select/docs/studio.json' with { type: 'json' };
import autocompleteStudio from '../../../../../../../product/components/composite-widgets/collection-selection/combobox/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, content, indent, markup, snippet, iconImports } from './helpers.tsx';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type SelectionConfig = Configuration & {
  label: string; fieldSize: NonNullable<NativeSelectProps['fieldSize']> | 'inherit'; variant: NonNullable<NativeSelectProps['variant']>;
  fullWidth: boolean; required: boolean; disabled: boolean; invalid: boolean; initial: string; placeholder: string;
};
type SelectConfig = SelectionConfig & {
  popupMinWidth: string; maxPopupWidth: string; maxPopupHeight: string; popupWidth: NonNullable<SelectProps['popupWidth']>;
  placement: NonNullable<SelectProps['placement']>; readOnly: boolean; clearable: boolean; rich: boolean; grouped: boolean;
  labelPlacement: NonNullable<SelectProps['labelPlacement']>; description: string; error: string; leadingIcon: boolean;
  controlled: boolean; customRow: boolean; selectedArtwork: boolean; disabledOption: boolean; offset: string;
};
type AutoConfig = SelectConfig & {
  freeSolo: boolean; multiple: boolean; valueFont: string | number; labelFont: string | number; popupRadius: string; optionPadding: string; listGap: string;
  textAlign: 'start' | 'center' | 'end'; prefix: string; suffix: string; selectedArtwork: boolean; disabledOption: boolean;
  results: 'empty' | 'loading' | 'error' | 'ready'; paginate: boolean; creatable: boolean; autoHighlight: boolean; minSearchLength: string;
  openOnFocus: boolean; closeOnSelect: 'default' | 'close' | 'keep-open'; filter: string; sort: string; customRow: boolean;
  limit: string; hideSelectedOptions: boolean; showCount: boolean;
};
type SelectionState =
  | { mode: 'single'; value: string }
  | { mode: 'multiple'; value: readonly string[] }
  | { mode: 'free-single'; value: AutocompleteFreeValue | null }
  | { mode: 'free-multiple'; value: readonly AutocompleteFreeValue[] };

const collectionOptions: readonly SelectOptionData[] = studioField('collection-initial').options.filter((option: SelectOptionData) => option.value !== '');
const selectionAppearance = (config: SelectionConfig) => ({
  ...(config.fieldSize === 'inherit' ? {} : { fieldSize: config.fieldSize }),
  ...(config.variant === 'outlined' ? {} : { variant: config.variant }),
  fullWidth: config.fullWidth, required: config.required, disabled: config.disabled,
  ...(config.invalid ? { 'aria-invalid': true as const } : {}),
});
const selectionAttributes = (config: SelectionConfig) => [
  attribute('fieldSize', config.fieldSize, 'inherit'), attribute('variant', config.variant, 'outlined'),
  flag('fullWidth', config.fullWidth), flag('required', config.required), flag('disabled', config.disabled),
  config.invalid ? 'aria-invalid={true}' : '',
  attribute('defaultValue', config.initial, ''),
];
export const nativeSelectPlayground = {
  recipeUnit: 'component:native-select',
  studio: true,
  compactPresets: true,
  measurementControls: () => ['variant','fieldSize'],
  ...resolveStudioConfiguration(nativeSelectStudio.configuration),
  Preview({ config: configuration, report }: PreviewProps) {
    const config = configuration as SelectionConfig;
    const id = useId();
    return <Flow gap="xs">
      <label htmlFor={id}>{label(config, 'Country')}</label>
      <NativeSelect {...selectionAppearance(config)} id={id} key={config.initial} defaultValue={config.initial} onChange={event => report?.('onChange', { value: event.currentTarget.value })}>
        <option value="">{config.placeholder}</option>
        {collectionOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </NativeSelect>
    </Flow>;
  },
  source(configuration: Configuration) {
    const config = configuration as SelectionConfig;
    const children = [markup('option', ['value=""'], content(config.placeholder)),
      ...collectionOptions.map(option => markup('option', [attribute('value', option.value, '')], option.label))].join('\n');
    return snippet([importLine('NativeSelect', 'native-select')], '<>\n  <label htmlFor="country">' +
      content(label(config, 'Country')) + '</label>\n' + indent(markup('NativeSelect',
      ['id="country"', ...selectionAttributes(config), config.initial ? '' : 'defaultValue=""'], children), 2) + '\n</>');
  },
} satisfies StudioAdapter & { recipeUnit: string };
// Convenience APIs share the same CSS-bound vocabulary; omission retains
// their respective positioning and collision policy.
const collectionBounds = (config: SelectConfig) => ({
  ...(config.popupMinWidth === 'inherit' ? {} : { minPopupWidth: config.popupMinWidth }),
  ...(config.maxPopupWidth === 'inherit' ? {} : { maxPopupWidth: config.maxPopupWidth }),
  ...(config.maxPopupHeight === 'inherit' ? {} : { maxPopupHeight: config.maxPopupHeight }),
});
const collectionBoundAttributes = (config: SelectConfig) => [
  attribute('minPopupWidth', config.popupMinWidth, 'inherit'),
  attribute('maxPopupWidth', config.maxPopupWidth, 'inherit'),
  attribute('maxPopupHeight', config.maxPopupHeight, 'inherit'),
];
const canClearSelect = (c: Configuration) => !c.required && !c.readOnly && !c.disabled;
const canClearAutocomplete = (c: Configuration) => !c.readOnly && !c.disabled;
const closeOnSelect = (c: AutoConfig) => c.closeOnSelect === 'default' ? undefined : c.closeOnSelect === 'close';
function selectExampleOptions(config: SelectConfig) {
  const rows = collectionOptions.map(option => ({...option,
    ...(config.rich ? {description:'Region: ' + option.value.toUpperCase()} : {}),
    ...(config.disabledOption && option.value === 'sg' ? {disabled:true} : {}),
  }));
  return config.grouped ? [{label:'Southeast Asia',options:rows}] : rows;
}
function SelectPreview({config: configuration, report}: Pick<PreviewProps,'config'|'report'>) {
  const config = configuration as SelectConfig;
  const [value,setValue] = useState(config.initial);
  return <Select<SelectOptionData> {...selectionAppearance(config)}
    {...(config.controlled ? {value} : {defaultValue:config.initial})}
    onValueChange={next => {setValue(next);report?.('onValueChange',{value:next});}} onOpenChange={open => report?.('onOpenChange',{open})}
    label={label(config,'Country')} placeholder={config.placeholder} options={selectExampleOptions(config)} labelPlacement={config.labelPlacement}
    {...(config.description ? {description:config.description} : {})} {...(config.error ? {error:config.error} : {})}
    popupWidth={config.popupWidth} placement={config.placement} readOnly={config.readOnly} {...collectionBounds(config)}
    {...(config.offset !== 'inherit' ? {offset:config.offset} : {})}
    {...(config.clearable && canClearSelect(config) ? {clearable:true as const,clearLabel:'Clear country'} : {})}
    {...(config.leadingIcon ? {leading:<Icon icon={userIcon} />} : {})}
    {...(config.customRow ? {renderOption:(option:SelectOptionData)=><Flow direction="inline" gap="sm" align="center"><Avatar name={option.label} decorative size="sm"/><span>{option.label}<small style={{display:'block'}}>{option.value.toUpperCase()}</small></span></Flow>} : {})}
    {...(config.selectedArtwork ? {renderValue:(option:SelectOptionData)=><Flow direction="inline" gap="xs" align="center"><Avatar name={option.label} decorative size="sm"/><span>{option.label}</span></Flow>} : {})} />;
}
export const selectPlayground = {
  recipeUnit: 'component:select',
  studio: true,
  compactPresets: true,
  measurementControls: () => ['variant','fieldSize'],
  ...bindStudioConfiguration(resolveStudioConfiguration(selectStudio.configuration), {
    clearable: {available:canClearSelect,hideWhenUnavailable:true},
  }),
  Preview({config,report}: PreviewProps) {
    return <SelectPreview key={JSON.stringify([config.initial,config.controlled])} config={config} report={report}/>;
  },
  source(configuration: Configuration) {
    const config = configuration as SelectConfig;
    const options = selectExampleOptions(config);
    const imports = [importLine('Select, type SelectOptionData','select'), ...(config.leadingIcon ? iconImports('userIcon','user') : [])];
    const setup = config.controlled ? ['const [value, setValue] = useState(' + JSON.stringify(config.initial) + ');'] : [];
    if (config.controlled) imports.push("import { useState } from 'react';");
    if (config.customRow || config.selectedArtwork) imports.push(importLine('Flow','layout'),importLine('Avatar','avatar'));
    return snippet(imports,
      markup('Select<SelectOptionData>', [attribute('label', label(config, 'Country'), ''), attribute('placeholder', config.placeholder, ''),
        'options={' + JSON.stringify(options, null, 2) + '}', ...selectionAttributes(config).filter(prop=>!config.controlled || !prop.startsWith('defaultValue=')),
        config.controlled ? 'value={value} onValueChange={setValue}' : '',
        config.customRow ? 'renderOption={option => <Flow direction="inline" gap="sm" align="center"><Avatar name={option.label} decorative size="sm"/><span>{option.label}<small style={{display:"block"}}>{option.value.toUpperCase()}</small></span></Flow>}' : '',
        config.selectedArtwork ? 'renderValue={option => <Flow direction="inline" gap="xs" align="center"><Avatar name={option.label} decorative size="sm"/><span>{option.label}</span></Flow>}' : '',
        attribute('labelPlacement', config.labelPlacement, 'outside'), flag('readOnly', config.readOnly), flag('clearable', config.clearable && canClearSelect(config)),
        config.clearable && canClearSelect(config) ? 'clearLabel="Clear country"' : '', attribute('description', config.description, ''),
        attribute('error', config.error, ''), attribute('popupWidth', config.popupWidth, 'trigger'), attribute('placement', config.placement, 'bottom-start'),
        ...collectionBoundAttributes(config), attribute('offset',config.offset,'inherit'),
        config.leadingIcon ? 'leading={<Icon icon={userIcon} />}' : '']), {setup});
  },
} satisfies StudioAdapter & { recipeUnit: string };

const extraAutocompleteOptions = [{ value: 'th', label: 'Thailand' }, { value: 'vn', label: 'Vietnam' }, { value: 'ph', label: 'Philippines' }];
function autocompleteOptions(config: AutoConfig): AutocompleteOptionData[] {
  return collectionOptions.map(option => ({ ...option,
    ...(config.rich ? { description: 'Region: ' + option.value.toUpperCase() } : {}),
    ...(config.disabledOption && option.value === 'sg' ? { disabled: true } : {}),
  }));
}
function initialSelection(config: AutoConfig): SelectionState {
  if (config.freeSolo) {
    const selected: AutocompleteFreeValue | null = config.initial ? { kind: 'option', value: config.initial } : null;
    return config.multiple ? { mode: 'free-multiple', value: selected ? [selected] : [] } : { mode: 'free-single', value: selected };
  }
  return config.multiple ? { mode: 'multiple', value: config.initial ? [config.initial] : [] } : { mode: 'single', value: config.initial };
}
function autocompleteInitial(config: AutoConfig) { return initialSelection(config).value; }
function autocompleteTokens(config: AutoConfig) {
  return {
    ...(config.valueFont !== 'inherit' ? { editor: { valueFont: config.valueFont + 'px/1.5 sans-serif' } } : {}),
    ...(config.labelFont !== 'inherit' ? { textField: { labelFont: '500 ' + config.labelFont + 'px/1.4 sans-serif' } } : {}),
  };
}
function autocompleteSlots(config: AutoConfig) {
  return {
    ...(config.popupRadius !== 'inherit' ? { popup: { style: { borderRadius: config.popupRadius } } } : {}),
    ...(config.optionPadding !== 'inherit' ? { option: { style: { paddingBlock: config.optionPadding } } } : {}),
    ...(config.listGap !== 'inherit' ? { listbox: { style: { gap: config.listGap } } } : {}),
  };
}
function AutocompletePreview({ config: configuration, report }: Pick<PreviewProps, 'config' | 'report'>) {
  const config = configuration as AutoConfig;
  const [selection, setSelection] = useState(() => initialSelection(config));
  const [added, setAdded] = useState<AutocompleteOptionData[]>([]);
  const [more, setMore] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const options = [...(config.results === 'empty' ? [] : autocompleteOptions(config)), ...(more && config.paginate ? extraAutocompleteOptions : []), ...added];
  const approve = () => {
    const name = draft?.trim();
    if (!name || options.some(option => option.label.toLowerCase() === name.toLowerCase())) return;
    const value = 'custom:' + name;
    setAdded(old => [...old, { value, label: name }]);
    const selected: AutocompleteFreeValue = { kind: 'option', value };
    setSelection(old => {
      switch (old.mode) {
        case 'free-multiple': return { mode: old.mode, value: [...old.value, selected] };
        case 'free-single': return { mode: old.mode, value: selected };
        case 'multiple': return { mode: old.mode, value: [...old.value, value] };
        case 'single': return { mode: old.mode, value };
      }
    });
    setDraft(null);
    report?.('Create approved', { optionCount: options.length + 1 });
  };
  const change = (next: SelectionState) => {
    setSelection(next);
    report?.('onValueChange', { selectedCount: Array.isArray(next.value) ? next.value.length : next.value ? 1 : 0 });
  };
  const removeLabel = (name: string) => 'Remove ' + name;
  let selectionProps: AutocompleteSelectionProps;
  switch (selection.mode) {
    case 'free-multiple': selectionProps = { multiple: true, freeSolo: true, value: selection.value, removeLabel, onValueChange: value => change({ mode: 'free-multiple', value }) }; break;
    case 'free-single': selectionProps = { freeSolo: true, value: selection.value, onValueChange: value => change({ mode: 'free-single', value }) }; break;
    case 'multiple': selectionProps = { multiple: true, value: selection.value, removeLabel, onValueChange: value => change({ mode: 'multiple', value }) }; break;
    case 'single': selectionProps = { value: selection.value, onValueChange: value => change({ mode: 'single', value }) }; break;
  }
  const close = closeOnSelect(config);
  const fieldProps: AutocompleteProps<AutocompleteOptionData> = {
    ...selectionAppearance(config), ...selectionProps, options,
    onOpenChange: open => report?.('onOpenChange', { open }), onQueryChange: query => report?.('onQueryChange', { length: query.length }),
    label: label(config, 'Country'), placeholder: config.placeholder, labelPlacement: config.labelPlacement,
    ...(config.description ? { description: config.description } : {}), ...(config.error ? { error: config.error } : {}),
    ...(config.textAlign !== 'start' ? { textAlign: config.textAlign } : {}),
    ...(config.prefix ? { prefix: config.prefix } : {}), ...(config.suffix ? { suffix: config.suffix } : {}),
    ...(config.selectedArtwork ? { renderValue: (option: AutocompleteOptionData) => <Avatar name={option.label} decorative size="sm" /> } : {}),
    readOnly: config.readOnly, autoHighlight: config.autoHighlight, minSearchLength: Number(config.minSearchLength),
    openOnFocus: config.openOnFocus, ...(close === undefined ? {} : { closeOnSelect: close }),
    ...(config.clearable && canClearAutocomplete(config) ? { clearable: true as const, clearLabel: 'Clear selection' } : {}),
    ...(config.leadingIcon ? { leading: <Icon icon={userIcon} /> } : {}),
    ...(config.filter === 'all' ? { filterOptions: (rows: readonly AutocompleteOptionData[]) => rows } : {}),
    ...(config.sort === 'ascending' ? { sortOptions: (a: AutocompleteOptionData,b: AutocompleteOptionData) => a.label.localeCompare(b.label) } : {}),
    ...(config.sort === 'descending' ? { sortOptions: (a: AutocompleteOptionData,b: AutocompleteOptionData) => b.label.localeCompare(a.label) } : {}),
    ...(config.grouped ? { groupBy: (option: AutocompleteOptionData) => option.label[0] ?? '', renderGroupLabel: (group: string) => <strong>{group}</strong> } : {}),
    ...(config.customRow ? { renderOption: (option: AutocompleteOptionData, state: AutocompleteOptionState) => <Flow direction="inline" gap="sm" align="center">
      <Avatar name={option.label} decorative size="sm" /><span>{option.label}<small style={{ display: 'block' }}>{option.value.toUpperCase()}</small></span>
      {state.selected ? <Icon icon={checkIcon} /> : null}
    </Flow> } : {}),
    ...(config.limit !== 'all' ? { limit: Number(config.limit) } : {}),
    hideSelectedOptions: config.hideSelectedOptions, slotStyles: autocompleteSlots(config),
    ...(config.showCount ? { renderFooter: (state: AutocompleteResultState) => 'Showing ' + state.shown + ' of ' + state.matched } : {}),
    ...(config.paginate ? { hasMore: !more, loadMoreLabel: 'Load more countries', onLoadMore: () => { setMore(true); report?.('onLoadMore'); } } : {}),
    ...(config.creatable ? { creatable: true, createLabel: (query: string) => 'Create "' + query + '"', onCreateRequest: (query: string) => { setDraft(query); report?.('onCreateRequest', { length: query.length }); } } : {}),
    loading: config.results === 'loading', loadingText: 'Loading suggestions', emptyText: 'No matching countries',
    ...(config.results === 'error' ? { loadError: 'Unable to load suggestions' } : {}),
    popupWidth: config.popupWidth, placement: config.placement, ...collectionBounds(config),
  };
  const field = <Autocomplete {...fieldProps} />;
  const overrides = autocompleteTokens(config);
  const preview = Object.keys(overrides).length ? <ThemeScope tokens={overrides}>{field}</ThemeScope> : field;
  return <Flow gap="sm" style={{ inlineSize: '100%' }}>
    {preview}
    {config.creatable ? <DialogRoot open={draft !== null} onOpenChange={open => { if (!open) setDraft(null); }}>
      <DialogHeader><DialogTitle>Create country</DialogTitle></DialogHeader>
      <DialogBody><TextField label="New country name" value={draft ?? ''} onChange={e => setDraft(e.currentTarget.value)} /></DialogBody>
      <DialogFooter><Button type="button" variant="secondary" onClick={() => setDraft(null)}>Cancel</Button>
        <Button type="button" onClick={approve} disabled={!draft?.trim() || options.some(option => option.label.toLowerCase() === draft?.trim().toLowerCase())}>Approve and create</Button>
      </DialogFooter>
    </DialogRoot> : null}
  </Flow>;
}
export const autocompletePlayground = {
  recipeUnit: 'component:combobox',
  studio: true,
  compactPresets: true,
  measurementControls: () => ['variant','fieldSize'],
  ...bindStudioConfiguration(resolveStudioConfiguration(autocompleteStudio.configuration), {
    clearable: {available:canClearAutocomplete,hideWhenUnavailable:true},
  }),
  Preview({ config, report }: PreviewProps) {
    return <AutocompletePreview key={JSON.stringify([config.initial, config.multiple, config.freeSolo])} config={config} report={report} />;
  },
  source(configuration: Configuration) {
    const config = configuration as AutoConfig;
    const options = config.results === 'empty' ? [] : autocompleteOptions(config);
    const initial = autocompleteInitial(config);
    const managed = config.creatable || config.paginate;
    const valueType = config.freeSolo ? (config.multiple ? 'readonly AutocompleteFreeValue[]' : 'AutocompleteFreeValue | null') : (config.multiple ? 'readonly string[]' : 'string');
    const props = [attribute('label', label(config, 'Country'), ''), attribute('placeholder', config.placeholder, ''),
      managed ? 'options={options}' : 'options={' + JSON.stringify(options, null, 2) + '}',
      ...(selectionAttributes(config).filter(prop => !prop.startsWith('defaultValue') && !prop.startsWith('aria-invalid'))),
      attribute('labelPlacement', config.labelPlacement, 'outside'), flag('multiple', config.multiple), flag('freeSolo', config.freeSolo),
      attribute('textAlign', config.textAlign, 'start'), attribute('prefix', config.prefix, ''), attribute('suffix', config.suffix, ''),
      config.selectedArtwork ? 'renderValue={option => <Avatar name={option.label} decorative size="sm" />}' : '',
      config.multiple ? "removeLabel={label => 'Remove ' + label}" : '',
      managed ? 'value={value} onValueChange={setValue}' : config.initial ? 'defaultValue={' + JSON.stringify(initial) + '}' : '',
      flag('readOnly', config.readOnly), flag('clearable', config.clearable && canClearAutocomplete(config)), config.clearable && canClearAutocomplete(config) ? 'clearLabel="Clear selection"' : '',
      config.openOnFocus ? '' : 'openOnFocus={false}', closeOnSelect(config) === undefined ? '' : 'closeOnSelect={' + closeOnSelect(config) + '}',
      flag('autoHighlight', config.autoHighlight), config.minSearchLength !== '0' ? 'minSearchLength={' + config.minSearchLength + '}' : '',
      config.filter === 'all' ? 'filterOptions={options => options}' : '',
      config.sort === 'ascending' ? 'sortOptions={(a, b) => a.label.localeCompare(b.label)}' : config.sort === 'descending' ? 'sortOptions={(a, b) => b.label.localeCompare(a.label)}' : '',
      config.grouped ? 'groupBy={option => option.label[0] ?? ""} renderGroupLabel={group => <strong>{group}</strong>}' : '',
      config.customRow ? 'renderOption={(option, state) => <Flow direction="inline" gap="sm" align="center"><Avatar name={option.label} decorative size="sm" /><span>{option.label}<small style={{ display: "block" }}>{option.value.toUpperCase()}</small></span>{state.selected && <Icon icon={checkIcon} />}</Flow>}' : '',
      config.limit !== 'all' ? 'limit={' + config.limit + '}' : '', flag('hideSelectedOptions', config.hideSelectedOptions),
      Object.keys(autocompleteSlots(config)).length ? 'slotStyles={' + JSON.stringify(autocompleteSlots(config), null, 2) + '}' : '',
      config.showCount ? 'renderFooter={state => "Showing " + state.shown + " of " + state.matched}' : '',
      config.paginate ? 'hasMore={!more} loadMoreLabel="Load more countries" onLoadMore={() => setMore(true)}' : '',
      config.creatable ? 'creatable createLabel={query => \'Create "\' + query + \'"\'} onCreateRequest={setDraft}' : '',
      config.results === 'loading' ? 'loading' : '', config.results === 'loading' ? 'loadingText="Loading suggestions"' : '',
      'emptyText="No matching countries"', config.results === 'error' ? 'loadError="Unable to load suggestions"' : '',
      attribute('description', config.description, ''), attribute('error', config.error, ''),
      attribute('popupWidth', config.popupWidth, 'trigger'), attribute('placement', config.placement, 'bottom-start'),
      ...collectionBoundAttributes(config), config.leadingIcon ? 'leading={<Icon icon={userIcon} />}' : ''];
    const overrides = autocompleteTokens(config);
    const themed = Object.keys(overrides).length > 0;
    const jsx = markup('Autocomplete<AutocompleteOptionData>', props);
    const imports = [importLine('Autocomplete, type AutocompleteOptionData' + (managed && config.freeSolo ? ', type AutocompleteFreeValue' : ''), 'combobox'),
      ...(config.leadingIcon ? iconImports('userIcon', 'user') : []),
      ...(config.customRow ? [importLine('Flow', 'layout'), ...iconImports('checkIcon', 'check')] : []),
      ...(config.customRow || config.selectedArtwork ? [importLine('Avatar', 'avatar')] : []),
      ...(themed ? ["import { ThemeScope } from '@vyrnforge/react';"] : [])];
    const field = themed ? markup('ThemeScope', ['tokens={' + JSON.stringify(overrides, null, 2) + '}'], jsx) : jsx;
    if (!managed) return snippet(imports, field);
    imports.push("import { useState } from 'react';");
    const setup = [
      'const [value, setValue] = useState<' + valueType + '>(' + JSON.stringify(initial) + ');',
      ...(config.paginate ? ['const [more, setMore] = useState(false);'] : []),
      ...(config.creatable ? ['const [added, setAdded] = useState<{ value: string; label: string }[]>([]);', 'const [draft, setDraft] = useState<string | null>(null);'] : []),
      'const options = [...' + JSON.stringify(options) + (config.paginate ? ', ...(more ? ' + JSON.stringify(extraAutocompleteOptions) + ' : [])' : '') + (config.creatable ? ', ...added' : '') + '];',
    ];
    if (!config.creatable) return snippet(imports, field, { setup });
    imports.push(importLine('DialogRoot, DialogHeader, DialogTitle, DialogBody, DialogFooter', 'dialog'), importLine('TextField', 'text-field'), importLine('Button', 'button'));
    setup.push('function approve() {', '  const name = draft?.trim();', '  if (!name || options.some(option => option.label.toLowerCase() === name.toLowerCase())) return;',
      '  const value = "custom:" + name;', '  setAdded(old => [...old, { value, label: name }]);',
      '  const selected = ' + (config.freeSolo ? '{ kind: "option" as const, value }' : 'value') + ';',
      '  setValue(' + (config.multiple ? 'old => [...old, selected]' : 'selected') + ');', '  setDraft(null);', '}');
    const dialog = '<DialogRoot open={draft !== null} onOpenChange={open => { if (!open) setDraft(null); }}>\n' +
      '  <DialogHeader><DialogTitle>Create country</DialogTitle></DialogHeader>\n' +
      '  <DialogBody><TextField label="New country name" value={draft ?? ""} onChange={e => setDraft(e.currentTarget.value)} /></DialogBody>\n' +
      '  <DialogFooter><Button type="button" variant="secondary" onClick={() => setDraft(null)}>Cancel</Button><Button type="button" onClick={approve} disabled={!draft?.trim() || options.some(option => option.label.toLowerCase() === draft?.trim().toLowerCase())}>Approve and create</Button></DialogFooter>\n</DialogRoot>';
    return snippet(imports, '<>\n' + indent(field, 2) + '\n' + indent(dialog, 2) + '\n</>', { setup });
  },
} satisfies StudioAdapter & { recipeUnit: string };
