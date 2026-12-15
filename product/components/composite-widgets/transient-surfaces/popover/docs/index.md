# Popover

An anchored native popup opened by an independent trigger.

## When to use

Use Popover for a local anchored surface with content. Its provider does not render a surrounding root box; the trigger and native top-layer surface are separate.

## Accessibility

Name the trigger and meaningful popup content. Preserve native positioning, dismissal and focus behavior. Scrollable anchored content contains overscroll without taking ownership of the surrounding page. Do not simulate an opened popup inside the measurement canvas.

## Uncontrolled defaults

The default input initializes uncontrolled open state once. Later consumer changes to the default input do not replace committed state; use the corresponding controlled input for external updates.

## Open-state event payload

The semantic open-state change carries a boolean. Vue's existing `update:modelValue` and `openChange` events expose this type, matching the React callback and Angular output. Owner-controlled open state remains authoritative; no event name or dismissal policy changes.
