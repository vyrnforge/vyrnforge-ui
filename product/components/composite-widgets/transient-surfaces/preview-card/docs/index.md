# PreviewCard

A supplementary anchored preview attached to a real trigger.

## When to use

Use PreviewCard to provide optional contextual information without replacing the underlying link or action. Essential information must remain available without hover.

## Accessibility

Use a focusable named trigger and preserve keyboard focus, dismissal and pointer activity. Do not require touch users to depend on hover-only information. Scrollable anchored content contains overscroll, while the underlying trigger remains independent.

## Uncontrolled defaults

The default input initializes uncontrolled open state once. Later consumer changes to the default input do not replace committed state; use the corresponding controlled input for external updates.

## Keyboard composition

Enhanced ports ignore composing keyboard events for component-owned dismissal without canceling input-method behavior. Ordinary keyboard interaction resumes after composition.

## Open-state event payload

The semantic open-state change carries a boolean. Vue's existing `update:modelValue` and `openChange` events expose this type, matching the React callback and Angular output. Owner-controlled open state remains authoritative; no event name or dismissal policy changes.
