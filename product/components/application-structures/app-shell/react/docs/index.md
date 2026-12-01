# React AppShell

Compose native regions through the public package. The application owns route state, navigation disclosure and responsive focus recovery.

## React setup

```tsx
import { AppShell, AppShellHeader, AppShellBody, AppShellNavigation, AppShellMain, AppShellFooter } from '@vyrnforge/react/app-shell';
import { SideNav, SideNavList, SideNavItem, SideNavLink } from '@vyrnforge/react/side-nav';
import { Text } from '@vyrnforge/react/text';

<AppShell>
  <AppShellHeader>Workspace</AppShellHeader>
  <AppShellBody>
    <AppShellNavigation>
      <SideNav aria-label="Workspace">
        <SideNavList><SideNavItem><SideNavLink href="/overview" current>Overview</SideNavLink></SideNavItem></SideNavList>
      </SideNav>
    </AppShellNavigation>
    <AppShellMain><Text as="h1" variant="heading-lg">Overview</Text></AppShellMain>
  </AppShellBody>
  <AppShellFooter>Workspace status</AppShellFooter>
</AppShell>
```

Use CSS-aware browser imports and deliver extracted client CSS for SSR. Compose Drawer at narrow widths rather than hiding required destinations. The settings-navigation example uses real public components and consumer-owned route and focus logic.

## React tokens

Use typed `tokenStyle` for a local layout or `createTheme` with `tokens.appShell` for a reusable theme. `tokens.navigation` controls destination presentation. Keep theme and navigation state separate.

```tsx
import { tokenStyle } from '@vyrnforge/react';

<AppShellBody style={tokenStyle({ appShell: { navigationInlineSize: '14rem' } })}>
  {/* optional navigation and main */}
</AppShellBody>
```

The width token sets the rail track; it does not choose a responsive mode. For adaptive behavior, keep the example's width and focus policy in your application.

## Responsive workspace

The adaptive workspace executable example maps one destination data set to the public SideNav expanded rail, collapsed rail and bottom layout, and Drawer. Presentation follows available shell width, not device identity. AppShellHeader and AppShellFooter stay in-flow around the scrollable workspace; mobile bottom navigation includes the existing safe-area padding. The application owns current destination, primary/secondary destination priority, fragment history and draft state. Use controlled Drawer state and finish focus transfer after the native dialog closes. Customize regions separately via authored children, ordinary attributes and the existing appShell/navigation theme tokens. This composition adds no public runtime, router or responsive context.

At extreme narrow logical widths (below 14rem) or a short viewport (below 26rem), the example intentionally releases the bounded scrolling workspace into document flow so enlarged header/footer content cannot consume the working area. The narrow footer retains every primary destination as a readable icon-and-label row. These are local composition thresholds, not shared device categories or AppShell API. The normal persistent regions resume when space returns.

## AppShell Playground

Use the shared Component Studio to configure the same adaptive workspace shown in the standalone example. Scenarios and inspector fields describe consumer-owned layout choices, not new AppShell props. Header and footer status are optional; bottom navigation stays reachable independently of status. The navigation preference adapts when available width cannot support a rail. Logical start/end follows the preview direction. Width, appearance, direction, and saved Theme Studio drafts use the shared Studio controls. Copy the generated `AdaptiveWorkspace` component and companion `example.css`, import the CSS in your application and render `<AdaptiveWorkspace />`. The generated default options reflect the inspector, while preview-only environment controls are not application code.

The embedded Studio specimen uses the public main-region styling hook on a named region rather than creating a second document main landmark. The standalone application and generated default component use `AppShellMain`.
