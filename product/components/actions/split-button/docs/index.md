# SplitButton

A primary action paired with a menu of related alternatives.

## When to use

Use a split button when a common action has a clear default and other related commands should remain available. Keep the primary action and disclosure trigger independent. Both use shared automatic control height and typography, with separate hover, pressed, disabled and focus states. Long primary labels can wrap without consuming the independent disclosure target.

## React composition

Inside `SplitButtonRoot`, handle the primary command with `onClick` on `SplitButtonAction`. Use `SplitButtonTrigger` to open `SplitButtonContent` and handle each alternative with `onSelect` on its `SplitButtonItem`. Only the primary action should submit or reset a form.

The menu supports descriptions, display-only shortcuts and destructive items. Compose Menu directly if you need controlled open state, custom placement or focus settings. SplitButton shares control geometry automatically and exposes no size, variant or loading props.

## Accessibility

Give the menu trigger an accessible name. Menu handles keyboard navigation, dismissal and focus restoration.

In React, disable each half independently. Native `disabled` removes a button
from the tab order. Use `aria-disabled="true"` when the unavailable button
should remain focusable. Both forms block activation, including a native form
submission. On an unavailable trigger the activation keys cannot open the
menu or invoke the corresponding handler. Other keys, including Tab, remain
available. An enabled trigger respects `preventDefault()` before opening.

The React Studio edits the primary label, trigger and menu names, independent disabled states and a bounded collection of real menu commands. Each menu item supports an authored label, optional public Icon and disabled state. Adding, removing and reordering alternatives uses the shared collection editor; actual menu selection, keyboard behavior and focus restoration remain owned by SplitButton/Menu. The one-through-six item limit is a demo bound, not a public API restriction.
