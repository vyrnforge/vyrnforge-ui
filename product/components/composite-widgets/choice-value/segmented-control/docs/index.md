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
