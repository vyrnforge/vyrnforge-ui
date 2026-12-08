# AppShell

AppShell is the outer structure of an application. Combine a header, optional navigation, a main workspace and an optional footer; keep routing, application state and authorization in your application.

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

## Anatomy

- Header — application identity, global actions and workspace controls.
- Body — the region that arranges optional navigation and the main workspace.
- Navigation — a named destination list or another appropriate navigation composition.
- Main — the current task or page, with a main landmark.
- Footer — optional status, supporting actions or bottom navigation.

Place navigation and main directly inside the body, in that order. Header and footer are direct shell children outside the body.

## Optional regions

Use a header and main for simple pages. Add navigation for persistent destinations and a footer only when it serves a clear purpose. Omit the navigation region or hide the region itself to release its grid track. The default shell stacks regions at a 48rem viewport breakpoint; the adaptive example adds its own available-width policy.

## Layout and customization

The public custom properties are `--vf-app-shell-max-inline-size` (default 100%; set a smaller value for a centered body), `--vf-app-shell-navigation-inline-size` (16rem), `--vf-app-shell-gap`, `--vf-app-shell-gutter` and `--vf-app-shell-block-padding`. Content measures belong inside main. Consumers own responsive navigation disclosure, focus recovery and routing; use existing Drawer or Disclosure where applicable.

## Framework mapping

The existing React and Vue AppShell region components, Angular region directives, and explicitly registered Elements `vf-app-shell-*` map the same regions to shared CSS. Conditionally render/omit the navigation region or set its ordinary native hidden attribute; no new component property or event is required. For Elements the navigation tag is `vf-app-shell-navigation`. Keep the native/link semantics of authored content.

## Compact and responsive navigation

Compose SideNav inside the existing navigation region. For a compact rail, use application-owned collapsed presentation and the existing navigation inline-size token (4rem for compatible icon-only items, 15rem or the configured expanded width otherwise). Preserve visible access to an expand control and accessible labels. At narrow widths, the same destination list may move into the existing Drawer; preserve current state and focus across layout changes. The settings-navigation example includes the actual compact rail, responsive Drawer and hierarchy breadcrumb. No new AppShell state machine or routing API is introduced.

## Adaptive workspace composition

The adaptive workspace example keeps one authored destination set and a bounded scrolling workspace between persistent header and footer regions. The application chooses an expanded rail at 56rem of available shell width, a compact icon rail from 38rem, and bottom navigation below that width. These are example-owned content breakpoints, not a public AppShell breakpoint API. The mobile bottom list contains the three primary destinations; the existing Drawer exposes every destination, including Reports and Settings. A focused item that leaves the visible presentation transfers to All destinations; expanding the layout while the Drawer is open closes it and restores focus to the corresponding rail destination. Native links and the unenhanced stacked list remain available without JavaScript. The footer is an in-flow grid region, not an overlay; the shared bottom navigation supplies safe-area padding. Customize the header, body and footer independently through ordinary authored content and existing AppShell tokens. Routing, destination priority, labels, draft state and focus recovery remain application-owned.

At extreme narrow logical widths (below 14rem) or a short viewport (below 26rem), the example intentionally releases the bounded scrolling workspace into document flow so enlarged header/footer content cannot consume the working area. The narrow footer retains every primary destination as a readable icon-and-label row. These are local composition thresholds, not shared device categories or AppShell API. The normal persistent regions resume when space returns.

## Integrated project navigation

In the React adaptive workspace, choose Projects to exercise the same record-management composition used by the standalone native table example. Destination links and the breadcrumb remain application navigation; Records and Activity are local Tabs, not routes. The composition passes the resolved workspace direction to Tabs so its explicit keyboard-direction contract and the record content agree with the inherited or overridden theme scope. The project Menubar demonstrates a nested command menu and a disabled action. Each record provides a visible Menu and a ContextMenu with equivalent selection/review actions. Search, sort, pagination, page-scoped selection and review state belong to the example, not the library. Export commands report simulated intent, not a real download. The Studio continues to supply viewport, appearance and direction controls and the exact executable source with companion CSS. This is a React composition, not sibling-framework authoring parity or a new public table runtime.

The workspace Settings destination uses the existing ThemeScope and inherited density/direction attributes; it changes presentation without resetting project state. The standalone workspace also exposes its existing adaptive navigation preference. Embedded Studio retains its existing configuration and preview-width controls, and inherits a saved Theme Studio draft unless the example user explicitly overrides appearance. Reset workspace preferences restores inheritance. These are example-local settings, not an application-wide library store.

The project table also demonstrates status selection, record Autocomplete, an ordinary details Dialog, and an explicit reset for the three filters. The Reports destination lets consumers inspect the populated, empty, loading and recoverable error presentations without a real backend. The workspace is an experience-level composition of shared public components and local application state; its routes are example-local hash destinations and its public component contracts are unchanged. Use the existing Component Studio to vary the container width and load saved Theme Studio definitions. The standalone example applies its own appearance/density/direction settings and preserves project data across navigation.

Visual composition note: the standalone React workspace fills the usable viewport while the embedded Studio retains its bounded specimen. Project records omit repeated headings and explanatory copy in the integrated context; filters, selection, actions and the scrollable native table remain distinct. A record name has a keyboard contextual command target (Shift+F10) and an equivalent visible Actions menu. Forced colors and reduced-motion preferences remain browser/platform concerns; no local component skin or additional token group is introduced.

### Design-foundation composition review

The standalone React entrypoint imports the public aggregate `@vyrnforge/web/styles.css` explicitly. The Reference shell's limited stylesheet set is not a component stylesheet dependency resolver. When copying the Studio's generated workspace source, include the public styles and the companion example CSS in the browser entrypoint. Ordinary in-flow AppShell headers use a flat surface and a separating border; floating elevation remains the responsibility of overlay components. The workspace composes page heading, summary, filter grid, semantic table, status indicators and contextual actions; these are consumer composition decisions, not new component APIs. Browser evidence must measure rendered control geometry and required boundaries, not merely visibility of a locator. The consumer workspace keeps the command bar alongside the page title, uses semantic table sorting with visible direction cues, and measures filter layout against the actual content container rather than the browser viewport (including narrow Studio previews). A named, focusable scroll region preserves native table semantics; a narrow-width hint explains the horizontal overflow. These are application composition decisions and do not alter the shared AppShell or table API.

On narrow workspaces the project filters use the existing Disclosure, closed by default, with the active-filter count in its trigger. Filter values and record selection remain in the same application state when the panel closes or the layout changes. Wider layouts show the same mounted controls without an extra disclosure trigger. Native table semantics and the named horizontal-scroll region remain available. This improves first-screen access to records without introducing a new public filter or responsive table API.

The integrated record workflow supports an application-owned Automatic/List/Table presentation preference. Automatic uses the same measured narrow workspace boundary as the filter disclosure. List uses native list and description-list semantics with explicit status and review labels, page-scope selection, sorting, pagination, and the same detail and row menu actions. Table retains native headers, aria-sort, horizontal scrolling, and contextual commands. Only the active presentation is mounted; filter, sort, selection, and review state stay in the common application owner. Automatic presentation changes hand off focused record controls to the stable view selector and defer switching while the detail dialog is open. This is a TABLE-19 task-specific alternate presentation, not a new public table/grid/card API.

Secondary views complete the same local workflow: Reports calculates real review counts and per-status completion from the shared record state, with explicit simulated ready/loading/error/empty states and durable recovery. Inbox retains its authored example notices when marked read and links to relevant destinations; no external delivery or persistence is implied. Settings groups immediate preferences with associated help text and a scoped reset that does not alter review or message state. These compose existing public primitives and follow STD-14, STD-22 and async recovery guidance without introducing a notification service, chart runtime or settings API.
