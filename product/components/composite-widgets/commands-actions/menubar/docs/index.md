# Menubar

Use a persistent bar of application command groups, such as File and Edit. Use SideNav and native destination links for routes, Tabs for local view switching, and Menu for a single command trigger.

## Anatomy and behavior

A named menubar contains menu triggers. Managed adapters expose one tab stop for the bar, logical horizontal arrows, Home and End, and skip disabled top-level triggers. Arrow Down opens a command group; a nested MenuRoot supplies a submenu. Arrow navigation between open groups, Escape, Tab and focus recovery are handled by the existing managed Menu behavior. Disabled menu commands remain focusable without activation.

## Command presentation

An open top-level command group has an accent inset boundary distinct from keyboard focus. Reuse the Menu row hooks for leading artwork, label, description, trailing text, and danger tone. Shortcut labels are illustrative unless the application independently implements the shortcut; they do not register keyboard bindings. A selected/checked menu command requires a separately supported semantic contract; do not simulate it with decorative styling.

## Native Web

Public Menubar CSS provides the bar and shared menu presentation. Authored native popovers alone do not implement the managed menubar keyboard contract. Prefer ordinary visible buttons or disclosures for a script-free command group; use a managed adapter for the full menubar model. The application owns actual commands, permissions, shortcut conflicts, and routing.

## Keyboard composition

Enhanced ports ignore composing keyboard events for component-owned commands, without canceling the input method or changing the native keyboard baseline. Ordinary keyboard interaction resumes when composition ends.
