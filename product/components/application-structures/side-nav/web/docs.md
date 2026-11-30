# Native SideNav current-link semantics

Use native anchors with href and the `data-vf-side-nav-link` hook inside the authored navigation structure. Supply `aria-current="page"` on the actual current-page link. Other applicable ARIA values such as `step`, `location` and `false` retain their own meaning and are not automatically page-current.

The application determines the current destination and updates or removes the native attribute. Canonical Web styling follows the effective page state; do not assert a conflicting `data-vf-current="true"` styling hook when the link is not page-current. The Elements navigation container uses the same native link semantics.

Use `data-vf-side-nav-group-label` on an authored heading appropriate to the surrounding outline. The default React/Vue group-label heading remains h2; the native hook does not require a new heading API.

In Angular, an anchor using only this Web hook can bind `[attr.aria-current]` directly. An anchor carrying the Angular `vfSideNavLink` directive instead uses its `[aria-current]` input alias when supplying a dynamic authored value; see the Angular adaptation.

The logical current-page indicator reserves equal inline-start space on all links, so changes in current state do not shift the leading artwork or the start of the label. Current state changes paint and emphasis, not border width. Native direction and forced-color behavior remain supported.

## Native presentation and composition

Use `data-vf-size="sm|lg"` on the navigation root for compact or larger items (omitting it retains the standard control-height default). Use `data-vf-variant="subtle|outlined|minimal|filled"` to choose current-page presentation. The default is subtle. These attributes affect appearance, not semantics.

Place decorative artwork in `data-vf-side-nav-leading` (hide it from assistive technology when the label already names the destination), text in `data-vf-side-nav-label`, and supplementary information in `data-vf-side-nav-trailing`. Keep interactive actions outside anchors. Use an authored `details[data-vf-side-nav-branch]` with a native `summary` and nested list for independent expansion. A parent destination and its disclosure must be separate controls. No additional keyboard model is imposed on ordinary links.

For a flat horizontal list, put `data-vf-orientation="horizontal"` on the root and a direct `data-vf-side-nav-list` child. Links remain native tab stops and wrap. This is not an ARIA menubar. A complete responsive drawer or overflow disclosure is a separate composition.

Theme overrides use the shared theme catalog. The admitted navigation roles are item height (minimum), radius, inline padding, gap, font size, icon size, nested indent, current indicator width/color and current background/foreground. Native CSS authoring uses the corresponding `--vf-navigation-*` variables. Existing React theme authoring maps them through the `navigation` token group; this is not a new React component API. Supply contrasting paint values for each appearance. The library falls back to existing system tokens when overrides are absent.

The native example demonstrates grouped destinations and disclosure. For a flat rail, the application may set `data-vf-collapsed="true"` on the SideNav root and use the existing AppShell navigation width token to size the rail. Only links with both leading artwork and a label, and no trailing content, become icon-only; their labels remain in the accessibility tree. Text-only links, nested destinations, and links carrying supplementary information remain visibly named. Use a clearly named expand/collapse control outside the navigation, and provide discoverable labels for sighted users (for example, an appropriate Tooltip on focus/hover and an always-available expand control). Do not force a 4rem rail when the authored destinations do not fit; use a wider rail or expanded navigation instead. The component does not change the app shell width or remove destinations. Controlled branch APIs and overflow are subsequent evidence-gated work.
