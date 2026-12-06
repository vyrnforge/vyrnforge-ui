# React ContextMenu

## React setup

```tsx
import {
  ContextMenuRoot,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
} from '@vyrnforge/react/context-menu';

<ContextMenuRoot>
  <ContextMenuTrigger role="group" aria-label="Project file">
    Project file — right-click or press Shift+F10
  </ContextMenuTrigger>
  <ContextMenuContent aria-label="File commands">
    <ContextMenuItem onSelect={() => console.log('Open requested')}>Open</ContextMenuItem>
    <ContextMenuItem disabled>Archive</ContextMenuItem>
  </ContextMenuContent>
</ContextMenuRoot>;
```

Use defaultOpen for initial uncontrolled state, or open and onOpenChange for controlled state. The content remains mounted as a native popover. The trigger is a focusable region; preserve the context invocation and accessible name. The actual anchor is the region, not a synthetic pointer-coordinate surface.

The live example includes a visible Menu button exposing the same commands for touch and ordinary activation. Share application-owned command callbacks between both surfaces rather than duplicating business logic. No nested ContextMenu or shortcut-registration API is implied.
