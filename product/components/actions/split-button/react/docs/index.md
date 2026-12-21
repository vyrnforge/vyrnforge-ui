# React SplitButton

## React setup

Import `SplitButtonRoot, SplitButtonAction, SplitButtonTrigger, SplitButtonContent, SplitButtonItem` from `@vyrnforge/react/split-button` and load `@vyrnforge/web/styles/split-button.css`.

Use `onClick` on the primary action and `onSelect` on menu items to handle application commands. The content and item parts reuse the public Menu implementation. The primary action accepts native button types, including submit and reset; leave the menu trigger and menu items as ordinary buttons. Compose named artwork in the primary action and use the existing Menu item content hooks for descriptions, shortcut labels (display only) and destructive tone. SplitButtonRoot wraps the default MenuRoot internally; it does not expose placement, controlled open, or custom focus configuration. Use a public Menu composition when the application needs those controls. No SplitButton size, variant or loading prop is implied by the automatic shared control geometry.
