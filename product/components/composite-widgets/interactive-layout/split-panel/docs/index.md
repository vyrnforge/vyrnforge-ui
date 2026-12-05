# SplitPanel

Two layout panes separated by a keyboard-resizable separator.

## When to use

Use SplitPanel for a bounded horizontal allocation of space between panes. This implementation exposes keyboard resizing; pointer dragging is not claimed.

## Accessibility

Name the separator and associate it with the controlled pane. Left/Right adjust the percentage with direction-aware behavior, Home/End set bounds, and Shift increases the step.
