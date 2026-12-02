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

## Command row composition

Compose existing Icon and native spans inside MenuItem. Use the documented data-vf-menu-leading, data-vf-menu-label, data-vf-menu-description and data-vf-menu-trailing presentation hooks; set data-vf-text-value and an accessible name to keep typeahead and naming focused on the command label. Use data-vf-menu-tone="danger" for an explicitly destructive command; the application owns confirmation and execution. A submenu trigger gains a logical directional indicator from shared CSS. The Studio includes named icon-only row actions and rich command scenarios, and generates the corresponding public composition.
