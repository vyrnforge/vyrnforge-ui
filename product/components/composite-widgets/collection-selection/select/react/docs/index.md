# Select

Select chooses one value from a custom floating listbox. Use NativeSelect when browser presentation is sufficient, Combobox for editable filtering, and MultiSelect for multiple values. Use stable nonempty string values; the empty string represents no selection. Labels are separate from submitted values.

## React setup

```tsx
import { Select } from '@vyrnforge/react/select';

<Select
  label="Country"
  name="country"
  placeholder="Choose a country"
  options={[
    { value: 'id', label: 'Indonesia' },
    { value: 'sg', label: 'Singapore' },
  ]}
/>;
```

Select composes SelectRoot, SelectTrigger, SelectContent, SelectOption and SelectFormControl. Supply value/onValueChange for controlled selection, defaultValue for uncontrolled selection. Clearable selections require a localized clearLabel. Required, disabled and read-only selections omit clearing. The native form control mirrors committed keys and handles submission, constraint validation and reset. Read-only preserves form participation; disabled does not. Controlled reset retains owner state and never fabricates selection intent.

## Floating labels

Use `labelPlacement="floating"` to match TextField. The label rests inside an empty, unfocused field and raises when focused, opened, or selected. Outlined fields use a true notched border; filled and underlined fields raise the label within the field. Adornments keep the label raised to avoid overlap. Clearing or resetting to empty restores the resting label after focus leaves. The default is `labelPlacement="outside"`. The same real label and selection semantics are retained.

## Presentation and rich options

Use fieldSize, variant, fullWidth, description, error, leading and trailing. Options may supply a description, textValue, disabled state, or a group with label and options. renderOption and renderValue accept authored noninteractive content; retain the option label for accessible naming and typeahead. Use existing Icon artwork through indicator, selectedIndicator or content slots. The popup defaults to trigger width in the convenience API; use popupWidth="content" for intrinsic width. maxPopupHeight constrains scrolling. Native Popover and CSS Anchor Positioning own top-layer placement and collision fallback.

## React tokens

```tsx
import { Select } from '@vyrnforge/react/select';
import { ThemeScope } from '@vyrnforge/react';

<ThemeScope tokens={{ editor: { radius: '12px' } }}>
  <Select label="Region" options={[{ value: 'id', label: 'Indonesia' }]} />
</ThemeScope>;
```

The shared editor and collection CSS use canonical tokens. createTheme, ThemeScope and tokenStyle use the same catalog. No separate CSS import is needed in supported browser-conditioned React entrypoints.

## Advanced composition and migration

Existing SelectRoot, SelectTrigger, SelectContent, SelectOption and SelectFormControl imports remain available. Use these for authored composition; provide accessible names and matching native form options when composing manually. SelectGroup provides a named group, SelectValue can render a supplied committed value, SelectIndicator provides decorative artwork. The convenience API avoids repeating options and internal state wiring.

Arrow keys and typeahead move focus without changing selection; Enter/Space commit, Escape dismisses without selection, Tab continues traversal. Rich options must not contain independently interactive descendants. Test assistive technology, forced colors, directionality, high zoom and browser positioning before claiming acceptance.

## Popup positioning

Set placement using the shared AnchorPlacement vocabulary, offset as a CSS length, and optional minPopupWidth, maxPopupWidth and maxPopupHeight constraints. The options-based control anchors the complete field (including the clear affordance); native collision handling may choose a different placement to remain visible. Values must be unique and nonempty. The empty string is reserved for clearing. Use clearIndicator, indicator and selectedIndicator with decorative Icon or SvgIcon artwork.

## Playground composition boundaries

The custom option and selected-content scenario uses renderOption and renderValue with decorative artwork and the visible accessible label. The disabled option is independent of the root disabled state. Controlled selection demonstrates consumer-owned value/onValueChange; the popup offset uses the existing public CSS length prop. The native-form example demonstrates submission, validation and reset. Use advanced parts for custom indicator/empty-content composition, and the existing theme token scope or CSS hooks for styling; Select does not expose the Autocomplete slots API.
