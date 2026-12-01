# AppShell

AppShell composes an application header, body, optional navigation rail, main workspace and optional footer. It provides shared layout, not routing, application state, authentication or a navigation controller.

## Native Web

Load `@vyrnforge/web/styles/app-shell.css`. Use semantic HTML and the public region hooks. The main region remains a real `main` landmark.

```html
<div data-vf-app-shell>
  <header data-vf-app-shell-header>Workspace</header>
  <div data-vf-app-shell-body>
    <main data-vf-app-shell-main>
      <h1>Overview</h1>
    </main>
  </div>
</div>
```

The shell and body fill available inline space by default. The body uses one flexible column when navigation is omitted. To opt into a persistent rail, place an `aside data-vf-app-shell-navigation` directly inside the body before the main region, containing a named `nav` with authored links.

For a route or composition that does not need the rail, omit/remove that region or put the ordinary HTML `hidden` attribute on the navigation region itself. Remove `hidden` to restore the rail. The shared CSS releases the track for ordinary hidden navigation; no JavaScript layout controller is required. Hiding only a descendant, `aria-hidden`, `visibility: hidden`, arbitrary CSS `display: none` or `hidden="until-found"` is not the structural opt-out. The latter retains native find-in-page semantics. Do not override ordinary hidden navigation to display it.

## Layout and customization

The navigation region and main region are direct children of the body, in that order when both exist. Header and optional footer are shell children outside the body. At the existing 48rem viewport breakpoint the regions stack in source order; the layout retains logical direction and the existing spacing and chrome.

The public custom properties are `--vf-app-shell-max-inline-size` (default 100%; set a smaller value for a centered body), `--vf-app-shell-navigation-inline-size` (16rem), `--vf-app-shell-gap`, `--vf-app-shell-gutter` and `--vf-app-shell-block-padding`. Content measures belong inside main. Consumers own responsive navigation disclosure, focus recovery and routing; use existing Drawer or Disclosure where applicable.

## Framework mapping

The existing React and Vue AppShell region components, Angular region directives, and explicitly registered Elements `vf-app-shell-*` map the same regions to shared CSS. Conditionally render/omit the navigation region or set its ordinary native hidden attribute; no new component property or event is required. For Elements the navigation tag is `vf-app-shell-navigation`. Keep the native/link semantics of authored content.

This describes the unreleased shared layout correction tracked in #1355; verification and release acceptance are separate.

## Compact and responsive navigation

Compose SideNav inside the existing navigation region. For a compact rail, use application-owned collapsed presentation and the existing navigation inline-size token (4rem for compatible icon-only items, 15rem or the configured expanded width otherwise). Preserve visible access to an expand control and accessible labels. At narrow widths, the same destination list may move into the existing Drawer; preserve current state and focus across layout changes. The settings-navigation example includes the actual compact rail, responsive Drawer and hierarchy breadcrumb. No new AppShell state machine or routing API is introduced.

## Adaptive workspace composition

The adaptive workspace example keeps one authored destination set and a bounded scrolling workspace between persistent header and footer regions. The application chooses an expanded rail at 56rem of available shell width, a compact icon rail from 38rem, and bottom navigation below that width. These are example-owned content breakpoints, not a public AppShell breakpoint API. The mobile bottom list contains the three primary destinations; the existing Drawer exposes every destination, including Reports and Settings. A focused item that leaves the visible presentation transfers to All destinations; expanding the layout while the Drawer is open closes it and restores focus to the corresponding rail destination. Native links and the unenhanced stacked list remain available without JavaScript. The footer is an in-flow grid region, not an overlay; the shared bottom navigation supplies safe-area padding. Customize the header, body and footer independently through ordinary authored content and existing AppShell tokens. Routing, destination priority, labels, draft state and focus recovery remain application-owned.

At extreme narrow logical widths (below 14rem) or a short viewport (below 26rem), the example intentionally releases the bounded scrolling workspace into document flow so enlarged header/footer content cannot consume the working area. The narrow footer retains every primary destination as a readable icon-and-label row. These are local composition thresholds, not shared device categories or AppShell API. The normal persistent regions resume when space returns.
