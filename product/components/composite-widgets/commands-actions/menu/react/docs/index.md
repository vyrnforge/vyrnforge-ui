# React Menu

Use the public menu parts for application commands, not as a replacement for route navigation.

## React setup

```tsx
import { MenuRoot, MenuTrigger, MenuContent, MenuItem, MenuSeparator } from '@vyrnforge/react/menu';
import '@vyrnforge/react/button';

<MenuRoot>
  <MenuTrigger data-vf-button="" data-vf-variant="secondary">
    Actions
  </MenuTrigger>
  <MenuContent aria-label="Actions">
    <MenuItem onSelect={() => console.log('Edit requested')}>Edit</MenuItem>
    <MenuSeparator />
    <MenuItem disabled>Archive</MenuItem>
  </MenuContent>
</MenuRoot>;
```

The root supports defaultOpen, or controlled open and onOpenChange. Use placement for a preferred anchor position; the browser may choose a fallback. Use onSelect to dispatch a consumer-owned action. Nest a MenuRoot with its own trigger and named content for a submenu. Keep the separate Menubar and ContextMenu contracts for their respective interaction models.

The trigger is a native button. Use the public Button styling hooks on that same element and import the Button browser entrypoint for its styles; do not nest a Button inside MenuTrigger. Submenu triggers retain the menu-item presentation.
