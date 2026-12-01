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

## Responsive workspace

The adaptive workspace executable example maps one destination data set to the public SideNav expanded rail, collapsed rail and bottom layout, and Drawer. Presentation follows available shell width, not device identity. AppShellHeader and AppShellFooter stay in-flow around the scrollable workspace; mobile bottom navigation includes the existing safe-area padding. The application owns current destination, primary/secondary destination priority, fragment history and draft state. Use controlled Drawer state and finish focus transfer after the native dialog closes. Customize regions separately via authored children, ordinary attributes and the existing appShell/navigation theme tokens. This composition adds no public runtime, router or responsive context.

At extreme narrow logical widths (below 14rem) or a short viewport (below 26rem), the example intentionally releases the bounded scrolling workspace into document flow so enlarged header/footer content cannot consume the working area. The narrow footer retains every primary destination as a readable icon-and-label row. These are local composition thresholds, not shared device categories or AppShell API. The normal persistent regions resume when space returns.
