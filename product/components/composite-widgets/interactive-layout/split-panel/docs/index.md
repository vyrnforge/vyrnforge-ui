# SplitPanel

Two layout panes separated by a keyboard-resizable separator.

## When to use

Use SplitPanel for a bounded horizontal allocation of space between panes. This implementation exposes keyboard resizing; pointer dragging is not claimed. The existing separator geometry is retained; keyboard focus adds a visible accent cue and independent outline, with system Highlight in forced colors. Pane scrolling stays within the allocated pane.

## Accessibility

Name the separator and associate it with the controlled pane. Left/Right adjust the percentage with direction-aware behavior, Home/End set bounds, and Shift increases the step.

## Uncontrolled defaults

The default input initializes uncontrolled size once. Later consumer changes to the default input do not replace committed state; use the corresponding controlled input for external updates.

## Keyboard composition

Enhanced ports ignore composing keyboard events for component-owned keyboard navigation or resizing without canceling input-method behavior. Ordinary keyboard interaction resumes after composition.

## Shared numeric contract

Size requests carry a bounded numeric percentage. Bounds, clamping and keyboard request calculations use component-private shared source; rendering, focus and controlled ownership stay in each port. Vue's existing `update:size` event exposes the numeric payload, matching React and Angular. No new public subpath or interaction policy is introduced.
