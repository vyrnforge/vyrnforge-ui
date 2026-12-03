# Native SideNav current-link semantics

Use native anchors with href and the `data-vf-side-nav-link` hook inside the authored navigation structure. Supply `aria-current="page"` on the actual current-page link. Other applicable ARIA values such as `step`, `location` and `false` retain their own meaning and are not automatically page-current.

The application determines the current destination and updates or removes the native attribute. Canonical Web styling follows the effective page state; do not assert a conflicting `data-vf-current="true"` styling hook when the link is not page-current. The Elements navigation container uses the same native link semantics.

Use `data-vf-side-nav-group-label` on an authored heading appropriate to the surrounding outline. The default React/Vue group-label heading remains h2; the native hook does not require a new heading API.

In Angular, an anchor using only this Web hook can bind `[attr.aria-current]` directly. An anchor carrying the Angular `vfSideNavLink` directive instead uses its `[aria-current]` input alias when supplying a dynamic authored value; see the Angular adaptation.

The logical current-page indicator reserves equal inline-start space on all links, so changes in current state do not shift the leading artwork or the start of the label. Current state changes paint and emphasis, not border width. Native direction and forced-color behavior remain supported.

## Native presentation and composition

Use `data-vf-size="sm|lg"` on the navigation root for compact or larger items (minimum item heights are 36/44/52px in the standard density). Use `data-vf-variant="subtle|outlined|minimal|filled"` to choose current-page presentation. The default is subtle. These attributes affect appearance, not semantics.

Place decorative artwork in `data-vf-side-nav-leading` (hide it from assistive technology when the label already names the destination), text in `data-vf-side-nav-label`, and supplementary information in `data-vf-side-nav-trailing`. Keep interactive actions outside anchors. Use an authored `details[data-vf-side-nav-branch]` with a native `summary` and nested list for independent expansion. A parent destination and its disclosure must be separate controls. No additional keyboard model is imposed on ordinary links.

For a flat horizontal list, put `data-vf-orientation="horizontal"` on the root and a direct `data-vf-side-nav-list` child. Links remain native tab stops and wrap. This is not an ARIA menubar. Author an explicit More disclosure for overflow, or compose the existing Drawer at the application level for narrow viewports. Automatic width-based overflow is not provided.

Theme overrides use the shared theme catalog. The admitted navigation roles are item height (minimum), radius, inline padding, gap, font size, ordinary and current font weight, icon size, nested indent, current indicator width/color and current background/foreground. Native CSS authoring uses the corresponding `--vf-navigation-*` variables. Existing React theme authoring maps them through the `navigation` token group; this is not a new React component API. Supply contrasting paint values for each appearance. The library falls back to existing system tokens when overrides are absent.

The native example demonstrates grouped destinations and disclosure. For a flat rail, the application may set `data-vf-collapsed="true"` on the SideNav root and use the existing AppShell navigation width token to size the rail. Only links with both leading artwork and a label, and no trailing content, become icon-only; their labels remain in the accessibility tree. Text-only links, nested destinations, and links carrying supplementary information remain visibly named. Use a clearly named expand/collapse control outside the navigation, and provide discoverable labels for sighted users (for example, an appropriate Tooltip on focus/hover and an always-available expand control). Do not force a 4rem rail when the authored destinations do not fit; use a wider rail or expanded navigation instead. The component does not change the app shell width or remove destinations. For controlled expansion, use the existing Disclosure semantics and the branch presentation hooks; React also offers SideNavBranch, SideNavBranchTrigger and SideNavBranchContent convenience components.

## Bottom navigation

For a small flat set of primary mobile destinations, put `data-vf-layout="bottom"` on the existing SideNav root and use a direct list of native destination anchors. Use the existing leading artwork and visible label hooks. The equal-width grid wraps as space narrows, including enlarged text; the current indicator reserves logical block-start space. Labels remain visible even if a collapsed-rail hook is present. The minimum target height is 44 CSS px, or the larger configured navigation height. All appearance variants retain their meaning, and the same navigation theme roles apply.

This layout does not change routing, focus order, destination selection or visibility. It is not a tablist or a new component. Place it in an appropriate shell region; the application owns sticky/fixed positioning if needed, content clearance, breakpoint policy and focus when switching presentations. Safe-area padding is built into the bottom layout; avoid applying it twice in the shell. Use a separate Drawer or explicit More disclosure for large destination sets rather than overcrowding the primary bar. Measured automatic overflow is not part of this layout.

Bottom rows use natural grid stretch. Artwork shares a block-start inset within each row even when individual labels wrap or current-page typography is heavier. Do not impose per-item prose margins or fixed heights on public SideNav items; use the navigation gap and minimum-height theme roles instead.

## Measured horizontal overflow composition

The executable example measures intrinsic destination and More widths, retains native hrefs, moves the suffix into an in-flow disclosure and preserves focus when a destination changes groups. Without JavaScript all authored links wrap and remain available. Native application code owns the ordered flat destination set; the primary list followed by the overflow list represents that order. Add to the logical end in the overflow list if it already contains destinations, otherwise insert before More. External list additions/removals and label/current/artwork changes are observed; consumer code owns current and focus policy for removed destinations. Inert measurement copies support plain labels, decorative SVG without internal IDs, and noninteractive supplementary text, not arbitrary interactive/stateful children. Escape returns focus to More; when More disappears, focus transfers to the last available destination. Call the returned teardown on unmount. This remains a documented composition, not a new public runtime.
