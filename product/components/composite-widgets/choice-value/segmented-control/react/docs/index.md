# React SegmentedControl

## React setup

Import `SegmentedControlRoot, SegmentedControlItem` from `@vyrnforge/react/segmented-control` and load `@vyrnforge/web/styles/segmented-control.css`.

Use `defaultValue` or controlled `value` with `onValueChange`. A `name` can associate the radio inputs with a form.

For icon-only choices, pass `data-vf-icon-only` to `SegmentedControlItem` (the native radio receives the attribute). The shared Web stylesheet sizes the associated visible label. Compose a public `Icon` or `SvgIcon` and supply `aria-label`; tooltips are supplementary, not the accessible name.
