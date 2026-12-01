# Settings navigation

Compose persistent destinations and local settings controls using AppShell, SideNav, Drawer, Tabs, Button and Input. This is task guidance, not a new runtime or public API. The existing React example demonstrates local application state; the Native Web guide does not claim an executable Native Web example.

## Compose the shell and destinations

Use a meaningful main heading, native destination links with real hrefs, and one current page per navigation set. A persistent rail may become a labelled narrow-screen Drawer. Local Tabs switch sections without pretending to be route navigation. Use shared component semantics and CSS instead of duplicating them.

## Responsive and keyboard behavior

Keep focus on surviving controls. When a focused rail disappears, transfer to the visible navigation trigger. When an open Drawer crosses to wide layout, dismiss it and return focus to the current destination, first available link, or main. Escape dismisses the Drawer and restores focus to a visible trigger. Preserve native modifier and middle-click navigation. Do not trap focus in a hidden region.

## Application-owned route and state

The consumer owns route parsing, history, document title, deep links and route-change focus. Update the title and meaningful main focus after a destination change. Local Tabs retain their local selection; invalid destinations offer a recovery link. Preserve unsaved draft values across navigation when policy permits. Save and cancel must have explicit outcomes; the example saves only local demo state.

## Accessibility and recovery

Use labels and native links, visible focus, meaningful status announcements, and an accessible Drawer with Escape and return focus. Preserve the same settings task at narrow widths, zoom and long labels. Authorization, validation policy, persistence and real account changes belong to the consuming application. The React fixture is the existing evidence target; additional responsive and human evidence is required before claiming full task parity.

## Hierarchy and compact rail

Use the existing SideNav and AppShell composition rather than creating a new route runtime. For a compact desktop rail, set the application-owned collapsed presentation and the AppShell navigation width token together. Keep the expand control visible, preserve accessible destination names and use Tooltip to expose labels on keyboard focus or hover. Narrow-screen Drawer always contains the expanded destination list. Moving from a focused compact rail or toggle to a narrow viewport transfers focus to the Drawer trigger; returning to desktop restores a surviving destination.

Breadcrumb is a native hierarchy pattern under NAV-08, not a standalone runtime: use a named nav with an ordered list, ancestor links, decorative separators and a non-link current item with aria-current="page". Derive the hierarchy from route data, not visit history. The nested Edit profile route in the representative example demonstrates this on direct entry. The flat horizontal variant is a SideNav composition; no parallel Navigation component or router package is required.

### Breadcrumb anatomy and narrow layouts

Use a named navigation landmark and one ordered list item per hierarchy level. Place a decorative separator inside a hierarchy item, rather than creating an additional list item that does not represent a location. The separator may be text or authored artwork with `aria-hidden="true"`; it must not supply the item's accessible name. Use actual ancestor hrefs and expose the current location once. For example:

```html
<nav aria-label="Breadcrumb">
  <ol>
    <li><a href="/settings">Settings</a></li>
    <li><span aria-hidden="true">/</span> <a href="/settings/profile">Profile</a></li>
    <li><span aria-hidden="true">/</span> <span aria-current="page">Edit profile</span></li>
  </ol>
</nav>
```

Native links retain normal Tab and browser activation without JavaScript. In a horizontal presentation, use existing layout/Link foundations and wrapping with logical spacing; keep the separator with its associated item. Permit long labels to wrap and preserve the ordered hierarchy in RTL. If the product must truncate or collapse a very deep hierarchy, retain the current location and offer an accessible route to every omitted ancestor; do not introduce a fake link or an unexplained ellipsis. Measured destination overflow is a separate bounded composition and is not a universal Breadcrumb runtime.
