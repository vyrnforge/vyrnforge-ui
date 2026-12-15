# TagGroup

A collection of removable tags with managed removal focus.

## When to use

Use TagGroup to arrange related tags. The application owns which items exist and how removal changes its state.

## Accessibility

Use meaningful tag text and an accessible remove name for each removable item. After committed removal of a focused item, enhanced ports recover focus to the next eligible removal control, then a preceding eligible control, then the group. Disabled, hidden and inert controls are not recovery targets. If removal is rejected or the application deliberately moves focus outside the group, preserve that focus. Native Web authors remain responsible for focus when changing their markup.

## Presentation

Authored tag items wrap in constrained layouts. Native removal buttons retain at least 24 CSS pixels in each dimension, with distinct hover, pressed, disabled and keyboard focus presentation. When a Chip is used, its existing surface and removal recipe remain authoritative.
