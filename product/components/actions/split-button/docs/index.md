# SplitButton

A primary action paired with a menu of related alternatives.

## When to use

Use a split button when a common action has a clear default and other related commands should remain available. Keep the primary action and disclosure trigger independent. Both use shared automatic control height and typography, with separate hover, pressed, disabled and focus states. Long primary labels can wrap without consuming the independent disclosure target.

## Accessibility

Give the menu trigger an accessible name. The menu owns keyboard navigation and dismissal; do not replace it with a second simulated action.

The React Studio edits the primary label, trigger and menu names, independent disabled states and a bounded collection of real menu commands. Each menu item supports an authored label, optional public Icon and disabled state. Adding, removing and reordering alternatives uses the shared collection editor; actual menu selection, keyboard behavior and focus restoration remain owned by SplitButton/Menu. The one-through-six item limit is a demo bound, not a public API restriction.
