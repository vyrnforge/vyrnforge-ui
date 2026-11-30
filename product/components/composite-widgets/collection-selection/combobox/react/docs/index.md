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

The consumer owns request cancellation (AbortController), debounce, result ordering and recovery. filterOptions returns a unique subset of the supplied options. The default is locale-aware case-insensitive substring matching. Results are filtered, selected items optionally excluded, sorted, limited, then grouped in first-result order. Authored groups and dynamic groupBy use the group label as group identity; ungrouped results appear first. For remote selected keys not available in the current result page, supply getSelectedLabel when an accepted label is not already known. Loading and error content must be localized and noninteractive. Large-collection virtualization requires a separate accessibility-aware integration; no virtualization or data-fetching runtime is included.

## Advanced option rendering and large collections

```tsx
<Autocomplete
  label="User"
  options={users}
  getOptionValue={(user) => user.id}
  getOptionLabel={(user) => user.name}
  renderOption={(user, state) => (
    <UserSummary user={user} selected={state.selected} />
  )}
  sortOptions={(a, b) => a.name.localeCompare(b.name)}
  groupBy={(user) => user.department}
  renderGroupLabel={(label) => <strong>{label}</strong>}
  limit={20}
  hideSelectedOptions
  renderFooter={(state) => `Showing ${state.shown} of ${state.matched}`}
/>
```

renderOption receives committed selected, highlighted, disabled, query and pre-group result index. Custom visual content must not contain independent buttons, links, focus targets or nested interactive controls. The library owns option identity, role, accessible name, keyboard and commitment. Limit bounds mounted data options after filtering and ordering, not merely the number visible by scrolling; the creation suggestion is additional. maxPopupHeight bounds the independently scrollable listbox. Unbounded lists remain supported for existing callers. Grouping retains first-seen group order; ungrouped results appear first. Use stable labels for group identity. Duplicate option keys are rejected. For very large data use consumer-owned remote search/paging; virtualization is not included.

slotStyles accepts typed className/style entries for popup, listbox, option, group, groupLabel, empty, loading, footer and createAction. Global defaults remain shared editor, control, surface and space tokens. Slot styling is instance-local; do not remove focus or selection cues. Footer renderer is informational/noninteractive. For pagination supply hasMore, loadMoreLabel, onLoadMore and loadingMore; the library renders a separate real button outside the listbox. Tab from an open input reaches the load-more action when available, Escape returns to the input, and ordinary Tab exits otherwise. The callback requests another page for the current query; the application merges/deduplicates results, tracks request races and supplies loading/error state. Set or increase limit if newly loaded rows should become visible.

## Create with application approval

```tsx
<Autocomplete
  label="Customer"
  options={customers}
  value={customerId}
  onValueChange={setCustomerId}
  getOptionValue={(customer) => customer.id}
  getOptionLabel={(customer) => customer.name}
  creatable
  canCreate={(query) => canCreateCustomer && query.trim().length > 0}
  createLabel={(query) => `Create "${query}"`}
  onCreateRequest={(query) => {
    setDraftCustomerName(query);
    setCreateDialogOpen(true);
  }}
/>
```

The localized create suggestion appears only for eligible nonblank input, not an exact existing label (case-insensitive in the configured locale), and not during loading/error, disabled or read-only. The suggestion participates in Arrow/Enter navigation and explicit pointer activation, requests popup closure, and calls onCreateRequest with the trimmed draft. It is never inserted into options or committed as selection. With freeSolo enabled, Enter without an active suggestion can still commit free text; choose the create suggestion to request an actual record. Render your own controlled Dialog using the existing dialog parts; validate, check permissions, reject duplicates and save in the application. Add the returned record and update the controlled value only after approval and successful persistence. Cancellation does not create a record. The library has no database, permission or approval workflow runtime. The playground uses local sample data to demonstrate the real Dialog and explicit approval; it does not persist records.

## Native forms

Use name, form and required to submit committed keys, never unfinished search text. Multiple values use repeated form entries. freeSolo serializes each committed tagged value as JSON, so a custom value cannot alias an option key; adapt the form consumer to that encoding. Native constraint validation and reset synchronize the committed state. Controlled reset retains owner state. Disabled values do not participate; read-only values remain submitted. Use inputRef for the native editing element. Custom client/server form adapters remain application-owned.

## Popup and theming

Use placement, offset, popupWidth, minPopupWidth, maxPopupWidth and maxPopupHeight. The options-based field defaults to trigger width and bottom-start, anchored to the complete editor surface. Start/end align logical leading/trailing edges, including RTL. For top/bottom the offset is block-axis only; for left/right it is inline-axis only. Native collisions may change resolved placement. ThemeScope, createTheme and tokenStyle use the existing editor, textField, input, control, surface and space roles.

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
