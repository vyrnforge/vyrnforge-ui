# React Menubar

## React setup

```tsx
import { MenubarRoot, MenubarMenu, MenubarTrigger, MenubarContent, MenubarItem } from '@vyrnforge/react/menubar';
import { MenuRoot, MenuTrigger, MenuContent, MenuSeparator } from '@vyrnforge/react/menu';

<MenubarRoot aria-label="Workspace commands">
  <MenubarMenu>
    <MenubarTrigger>File</MenubarTrigger>
    <MenubarContent aria-label="File">
      <MenubarItem onSelect={() => console.log('Open requested')}>Open</MenubarItem>
      <MenuRoot>
        <MenuTrigger>Export</MenuTrigger>
        <MenuContent aria-label="Export options">
          <MenubarItem>CSV</MenubarItem>
        </MenuContent>
      </MenuRoot>
      <MenuSeparator />
      <MenubarItem disabled>Archive</MenubarItem>
    </MenubarContent>
  </MenubarMenu>
</MenubarRoot>;
```

MenubarMenu, MenubarContent and MenubarItem reuse the existing Menu parts. Give each command group a name and keep the actual command execution in onSelect. MenuRoot supports nested submenu state; Menubar does not introduce a second menu engine. MenubarTrigger accepts disabled for an unavailable top-level group. Use dir for logical arrow behavior; preserve the native button and managed roles. Keep keyboard focus distinct from an expanded group.

The component inherits direction from the nearest native `dir` scope. In Developer Studio, change the shared preview direction to exercise RTL rather than setting a duplicate component-specific direction field. Consumers may still pass native `dir` on the root when an explicit override is needed.
