# Popover

An anchored native popup opened by an independent trigger.

## When to use

Use Popover for a local anchored surface with content. Its provider does not render a surrounding root box; the trigger and native top-layer surface are separate.

## Accessibility

Name the trigger and meaningful popup content. Preserve native positioning, dismissal and focus behavior. Do not simulate an opened popup inside the measurement canvas.

## Uncontrolled defaults

The default input initializes uncontrolled open state once. Later consumer changes to the default input do not replace committed state; use the corresponding controlled input for external updates.
