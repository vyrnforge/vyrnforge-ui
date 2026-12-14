# Tabs

Switch between peer panels within one view. Use named navigation links and explicit current destinations instead when moving between routes.

## Anatomy and behavior

A named tab list contains tabs with unique values and associated tab panels. Keep selection and focus distinct in manual activation. Automatic activation selects the focused tab during arrow navigation; manual activation selects with Enter or Space. Disabled tabs are skipped. Home and End move to the first and last available tabs. Horizontal arrows follow logical direction; vertical tabs use Up and Down.

## Usage and accessibility

Provide meaningful labels and corresponding panel content. Keep one selected enabled tab and stable relationships between tabs and panels. Use automatic activation for readily available content; use manual activation when panel loading would interrupt navigation. The application owns any URL-restoration policy and panel content. Do not move route-level focus for local panel changes.

## Native Web

The public Web stylesheet provides the tab presentation. Native markup requires authored interaction and relationship management for a functional ARIA tab interface; static styling alone is not a managed runtime. Provide readable alternative content when script is unavailable. Framework-managed implementations own their documented keyboard and selection behavior.

The React `TabsRoot` uses its public `dir` property for both DOM direction and the horizontal keyboard model. Set `dir="rtl"` when the application uses RTL. The Playground's shared preview-direction setting passes the effective direction to the live specimen; it is environment state, not another component property or configuration preset. Generated usage remains independent of the preview environment.

## Presentation and responsive layout

The default underline treatment and existing geometry remain unchanged. Opt into shared CSS presentation hooks on the list:

- `data-vf-tabs-overflow="wrap"` allows horizontal tabs to wrap. `data-vf-tabs-overflow="scroll"` keeps them on one scrollable row with room for focus indication. Native scrolling keeps keyboard-focused tabs reachable; the consumer is responsible for revealing an externally selected offscreen tab when focus does not move.
- `data-vf-tabs-appearance="pill"` uses a selected surface and border rather than an underline. Selection still comes from aria-selected, never from a separate visual state.
- `data-vf-tabs-size="sm|md|lg"` opts into explicit shared control minimum heights (32, 40, 48 CSS px at the default root font size). Content can grow; explicit size does not follow inherited density.
- Set `data-vf-tabs-layout="side"` on a vertical root to place the list beside its panel when space permits. The layout wraps without changing semantic orientation.
- Compose decorative artwork and a text label in a span with `data-vf-tabs-label`. Keep a meaningful accessible tab name. Do not nest interactive controls inside tabs.

The styling hooks work with the canonical DOM across ports. They do not introduce navigation, overflow menus, scroll-arrow controls, virtualization, or a new keyboard model.

## Uncontrolled defaults

The default input initializes uncontrolled selection once. Later consumer changes to the default input do not replace committed state; use the corresponding controlled input for external updates.

## Keyboard composition

Enhanced ports ignore composing keyboard events for component-owned keyboard navigation or resizing without canceling input-method behavior. Ordinary keyboard interaction resumes after composition.

## Semantic event contracts

Selection notifications carry the selected string key. Focus remains independent of selection in manual activation; requesting the committed selection remains a no-op. Vue's existing model and valueChange events expose this type, matching React and Angular semantics. Authored Elements and native Web contracts are unchanged.
