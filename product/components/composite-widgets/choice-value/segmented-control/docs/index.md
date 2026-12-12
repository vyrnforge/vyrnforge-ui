# SegmentedControl

A compact native radio group for choosing one value.

## When to use

Use a segmented control for mutually exclusive values such as List and Grid. Unlike ToggleGroup, the options are native radio inputs.

## Accessibility

Name the group, give items stable values and visible labels, and disable individual items using their disabled attribute. Native radio keyboard behavior applies.

## Icon-only choices

For compact, mutually exclusive visual options, apply `data-vf-icon-only` to the item label or its native radio. Both use the same density-derived square geometry and selected, hover and focus treatment as the shared choice-control foundation. Give each radio a stable accessible name; provide visible context or an equivalent discoverable text description. Do not use pressed-button semantics for an exclusive radio value.

## Vue event contract

The authored Vue root emits `update:value` with a string representing the requested radio selection. Native radio grouping and form participation remain unchanged.

## Scoped item sizing

With the foundation stylesheet, `data-vf-control-size="sm|md|lg"` on the group or an ancestor sets the nominal item default. An explicit `data-vf-size="sm|md|lg"` on an item label takes precedence; it controls painted label geometry, not the native radio's intrinsic size. The nearest applicable scope wins, omitted size preserves the density-derived fallback, and icon-only choices retain the 32px minimum square. This is a shared Web CSS contract, not a new typed framework size prop. Selection and native radio semantics are unchanged.
