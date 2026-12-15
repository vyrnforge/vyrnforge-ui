# SideNav

Group and present authored destinations with native links, a named navigation landmark, and explicit current-page state. Use SideNav for page or location navigation, not local selection or command menus.

## Anatomy and behavior

Compose a root, groups, group labels, lists, items and links. Supply real hrefs and a meaningful landmark name. The application owns routing, current destination, history, permission filtering and focus after a route transition. Native links preserve normal keyboard and modified-click activation. Use a separate disclosure control for expandable groups; a parent destination and its expansion action must remain independent.

## Presentation

Subtle is the default current-page appearance. Filled, outlined and minimal change paint, not semantics. Omitted size inherits density (44 CSS px comfortable, 36 CSS px compact). Explicit small, medium and large items retain nominal 36, 44 and 52 CSS px minimum heights independently of inherited density. Bottom navigation retains its 44px minimum target and may grow for content; text enlargement and consumer item-height overrides remain supported. Leading artwork is decorative when text already names the link; trailing supplementary text may be announced, but must not contain a nested interactive control. Trailing content is bounded and wraps instead of displacing the destination label; a branch containing a current destination uses a secondary hierarchy cue without claiming current-page state.

An explicitly collapsed flat icon rail preserves the label in the accessibility tree and preserves focus. Keep an available expand action and discoverable labels for sighted users; never hide destinations merely to fit a rail. Text-only, nested and supplementary-content links remain visibly named. Horizontal flat lists wrap without becoming ARIA menus. For responsive overlays, compose Drawer and keep layout/focus recovery application-owned.

## Customization

Navigation roles are admitted through the centralized theme catalog: item height, radius, inline padding, gap, font size and weight, current font weight, icon size, nested indent, current indicator width and color, current background and foreground. Use the shared theme authoring API or public CSS variables; maintain contrast in every appearance. Current indicator space remains reserved for every item. Direction uses logical CSS; reduced motion and forced colors retain semantics and visible focus.

## Usage and accessibility

Use the application-provided current state. Do not infer it from URLs inside the component. Do not use aria-selected or arrow-key roving for native links. Use native details/summary for uncontrolled branches or compose existing Disclosure for application-controlled branches. The current destination, branch expansion and keyboard focus are distinct.

## Native Web

Use the native navigation markup and canonical stylesheet; the Native Web adaptation documents exact hooks.

Bottom navigation is an opt-in flat SideNav layout with visible icon labels and equal-width wrapping destinations. The application places the navigation in its shell and retains ownership of routing, positioning and responsive focus. It does not introduce a separate runtime or turn destinations into tabs.
