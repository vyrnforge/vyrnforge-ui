# SplitPanel

Two layout panes separated by a keyboard-resizable separator.

## When to use

Use SplitPanel for a bounded horizontal allocation of space between panes. This implementation exposes keyboard resizing; pointer dragging is not claimed.

## Accessibility

Name the separator and associate it with the controlled pane. Left/Right adjust the percentage with direction-aware behavior, Home/End set bounds, and Shift increases the step.

## Uncontrolled defaults

The default input initializes uncontrolled size once. Later consumer changes to the default input do not replace committed state; use the corresponding controlled input for external updates.

## Keyboard composition

Enhanced ports ignore composing keyboard events for component-owned keyboard navigation or resizing without canceling input-method behavior. Ordinary keyboard interaction resumes after composition.
