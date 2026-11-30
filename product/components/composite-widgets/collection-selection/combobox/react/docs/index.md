# Combobox / Autocomplete

The options-based React Autocomplete composes the same editable Combobox interaction with TextField, Chip, TagGroup and native Popover. Use the authored parts when you need lower-level composition.

## React setup

```tsx
import { Autocomplete } from '@vyrnforge/react/combobox';

<Autocomplete
  label="Country"
  labelPlacement="floating"
  options={[
    { value: 'id', label: 'Indonesia' },
    { value: 'sg', label: 'Singapore' },
  ]}
/>;
```

No additional component CSS import is required in supported browser-conditioned React entrypoints. Explicit Web stylesheet entrypoints remain available for other delivery models.

## Selection and query

Single selection uses nonempty string keys; the empty string means no selection. String options use the same text as key and label. For arbitrary object options supply getOptionValue and getOptionLabel. Use value/onValueChange, query/onQueryChange and open/onOpenChange independently for controlled state, or their default counterparts. Selection and query changes are requests when controlled. A rejected selection does not replace the committed value. The convenience field restores the last committed label on outside blur; opening on focus and typing defaults to enabled. Use minSearchLength, autoHighlight and closeOnSelect to adjust policy.

```tsx
<Autocomplete
  multiple
  label="Technologies"
  options={['React', 'Angular', 'Vue']}
  defaultValue={['React', 'Vue']}
  removeLabel={(label) => 'Remove ' + label}
/>
```

The multiple listbox uses aria-multiselectable, committed selection marks and a separate active suggestion. Removals use the established Chip/TagGroup focus policy. Multiple selection keeps the popup open by default. For freeSolo, values are tagged objects: { kind: 'option', value: key } or { kind: 'custom', text: enteredText }. Empty single free selection is null; multiple free selection is an array of tagged objects. Enter with no active suggestion commits nonblank custom text; blur does not. Inline predictive completion and automatic blur commitment are not supported.

## Presentation and rich options

Use variant, fieldSize, labelPlacement, fullWidth, textAlign, description, error, status, leading, trailing, prefix and suffix. Options can include description and disabled, or grouped entries { label, options }. Custom renderOption must preserve noninteractive content and the authored accessible name. renderValue supplies decorative selected content alongside the native input text or Chip label, not a replacement for the editable text. clearable requires a localized clearLabel; multiple requires removeLabel. toggleLabel may supply a localized dropdown action name. Floating label presentation and outline geometry reuse TextField. Adornments may keep the label raised.

## Async search

```tsx
<Autocomplete
  label="Search users"
  options={results}
  query={query}
  onQueryChange={setQuery}
  minSearchLength={2}
  filterOptions={(options) => options}
  loading={loading}
  loadingText="Searching"
  emptyText="No matching users"
  loadError={error}
/>
```

The consumer owns request cancellation (AbortController), debounce, result ordering and recovery. filterOptions returns a unique subset of the supplied options. The default is locale-aware case-insensitive substring matching. Rich/grouped options retain group order. For remote selected keys not available in the current result page, supply getSelectedLabel when an accepted label is not already known. Loading and error content must be localized and noninteractive. Large-collection virtualization requires a separate accessibility-aware integration; no virtualization or data-fetching runtime is included.

## Native forms

Use name, form and required to submit committed keys, never unfinished search text. Multiple values use repeated form entries. freeSolo serializes each committed tagged value as JSON, so a custom value cannot alias an option key; adapt the form consumer to that encoding. Native constraint validation and reset synchronize the committed state. Controlled reset retains owner state. Disabled values do not participate; read-only values remain submitted. Use inputRef for the native editing element. Custom client/server form adapters remain application-owned.

## Popup and theming

Use placement, offset, popupWidth, minPopupWidth, maxPopupWidth and maxPopupHeight. The options-based field defaults to trigger width and bottom-start, anchored to the complete editor surface. Native collisions may change resolved placement. ThemeScope, createTheme and tokenStyle use the existing editor, textField, input, control, surface and space roles.

```tsx
import { ThemeScope } from '@vyrnforge/react';
import { Autocomplete } from '@vyrnforge/react/combobox';

<ThemeScope tokens={{ editor: { radius: '12px' } }}>
  <Autocomplete label="Country" options={['Indonesia', 'Singapore']} />
</ThemeScope>;
```

## Advanced composition

ComboboxRoot, ComboboxInput, ComboboxContent and ComboboxOption remain available at the same entrypoint. Existing root value/query and deterministic ID semantics are retained. For authored options disable built-in matching with filter={false} only when supplying matching/filter visibility yourself. The authored API defaults to single selection; the convenience API owns multiple/custom presentation. Do not use Select's roving DOM-focus interaction for editable suggestions.

Cross-engine, assistive-technology, SSR, forms, controlled rejection and package support are evidence-gated. React convenience support does not establish equivalent Angular, Vue or Elements convenience APIs.
