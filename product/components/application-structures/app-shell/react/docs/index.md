# React AppShell

Compose native regions through the public package. The application owns route state, navigation disclosure and responsive focus recovery.

## React setup

```tsx
import { AppShell, AppShellHeader, AppShellBody, AppShellNavigation, AppShellMain } from '@vyrnforge/react/app-shell';
import { SideNav, SideNavList, SideNavItem, SideNavLink } from '@vyrnforge/react/side-nav';

<AppShell>
  <AppShellHeader>Workspace</AppShellHeader>
  <AppShellBody>
    <AppShellNavigation>
      <SideNav aria-label="Workspace">
        <SideNavList><SideNavItem><SideNavLink href="/overview" current>Overview</SideNavLink></SideNavItem></SideNavList>
      </SideNav>
    </AppShellNavigation>
    <AppShellMain><h1>Overview</h1></AppShellMain>
  </AppShellBody>
</AppShell>
```

Use CSS-aware browser imports and deliver extracted client CSS for SSR. Compose Drawer at narrow widths rather than hiding required destinations. The settings-navigation example uses real public components and consumer-owned route and focus logic.

## React tokens

Use createTheme with tokens.appShell for region layout and tokens.navigation for destination presentation. Keep theme and navigation state separate.
