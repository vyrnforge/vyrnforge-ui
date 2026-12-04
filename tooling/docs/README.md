# Documentation Compilation

This directory owns repository-internal documentation compilation for VyrnForge.

It sits between the Product Graph and presentation applications. Documentation tooling combines product-unit guidance, public package metadata, executable examples, accessibility evidence, framework adaptations, and other repository-derived facts into normalized documentation models. It does not own public page styling, framework runtime rendering, or component semantics.

## Rules

- Discover component availability through the Product Graph boundary in `tooling/product/`; do not maintain a second component inventory.
- Scope a component catalog to the active framework surface and its real public package projection. Documentation-file presence is not component availability truth.
- Treat shared product-owned documentation as semantic guidance, framework-adjacent documentation as narrow adaptation guidance, and public package exports as consumer-facing implementation truth.
- Keep shared documentation compilation free of React, Angular, Vue, Elements, or other framework runtimes. Framework runtime rendering belongs in `apps/docs`.
- Do not fabricate unsupported framework surfaces or package entrypoints.
- Prefer portable authored content. Presentation-specific markup and styling belong to the docs application.
- Executable examples must come from checked-in product-owned examples and use supported public surfaces for the active framework.
- Repository accessibility metadata is evidence input, not an automatic compliance claim.
- Component showcase readiness and API/reference availability are different states. A public framework surface may have generated reference before complete authored showcase guidance.
- Foundations such as styling and tokens are separate documentation surfaces and should be linked from component pages instead of duplicated into every component.
- Public component browsing uses a consumer-facing documentation taxonomy (for example Forms & Inputs, Actions, Navigation, Layout, and Content & Media). Product Graph layers remain repository ownership metadata and must not define public navigation.
- The documentation taxonomy classifies already-discovered Product Graph components for presentation only. It must never become a second source of component availability or package truth.
- This tooling is repository-only and must never become a runtime dependency of published VyrnForge packages.

## Model

`framework-documentation.mjs` is the framework-neutral compiler boundary. It maps an active documentation framework to its Product Graph surface, discovers the framework-scoped component catalog, composes shared semantic content with optional framework-owned adaptation content, selects executable examples for that framework, and exposes separate showcase and API page models.

`native-documentation.mjs` adapts that shared model for the current Native Web renderer. It resolves public `@vyrnforge/web` CSS assets and Native foundation pages without redefining the component inventory.

Framework-specific authored adaptations may live with the corresponding product-unit framework surface as `docs/index.md` or `docs.md`. They supplement shared component guidance; they do not copy or fork it.

## Product-owned example placement

An executable example's `example.json` may declare an optional `documentationSection` matching an exact shared `##` heading in that product unit's `docs/index.md`. This is a framework-neutral **content association**, not a second component inventory, a framework runtime contract or a new API surface. The documentation compiler exposes the association with the existing verified framework-specific example and rejects targets that are missing from the shared authored guidance.

The Native renderer uses a first unassigned example as a quick-start usage preview, places examples with an associated section alongside that section's explanation, and keeps any additional unassigned examples in the remaining examples gallery. Each example is rendered once, from its checked-in framework-specific source. Product units without placement metadata keep their existing behavior. Do not infer or hardcode a section from a component name or filename, and do not fabricate a preview when the selected port has no executable source.

This metadata describes **where** a verified example is shown, not the example's behavior or which framework ports are supported. Those remain owned by product-unit guidance, framework adapters and public package evidence.

## Metadata-driven accessibility standards

Product units own their existing `accessibility.json` beside their implementation and shared guide. No Button-specific documentation markup, per-route standards list, or separate visual metadata file is required. `framework-documentation.mjs` compiles the product evidence into `standardReferences` via the pure, framework-neutral `standard-references.mjs` projection.

Native Web and React render **one compact accessibility standards disclosure immediately below the title** on every product-backed showcase, guide-only pattern, and individual API page when that page carries accessibility metadata. It starts collapsed, opens authoritative W3C/WHATWG standards, and uses native `details/summary` to reveal mapped criterion links. Standalone Accessibility article sections and TOC entries are retired; authored accessibility guidance and metadata remain in the compiler model for a future centralized foundation page. Keep task-specific accessible examples and contextual usage guidance. These remain operable without JavaScript and are styled with VyrnForge Web tokens/CSS. Catalogs, gateway pages, and foundations have no product-unit accessibility evidence by default, so they do not fabricate an equivalent component claim.

The projection recognizes the HTML/native baselines and WCAG 2.2 criterion IDs currently present in repository metadata. Known references open precise official standards or informative WCAG Understanding pages. Unrecognized references remain readable metadata with no invented deep link; the shared reference catalog can be extended independently of individual pages. A `review-required` metadata status appears explicitly as review pending. Metadata represents an **intent/evidence mapping**, never a certification, maturity promotion, or proof that the user-facing product passes WCAG. Both renderers reuse the shared documentation presentation copy: official criterion identifiers and titles remain intact, with short plain-language learning notes. Internal mapping status remains in the source model, not consumer-facing copy. Show only a necessary review caveat and a brief reminder to test the consuming application. Unknown criteria receive no invented explanation. Adding a new product unit's metadata automatically participates in this layout wherever an actual public documentation page exists.

The React Button documentation pilot consumes the same shared component and adaptation source model through a real React renderer. Its guide and API headers render the same `standardReferences` evidence projection as Native, including standards, WCAG criteria, baseline/review status and native disclosure, without claiming compliance. Angular/Vue/Elements renderers must consume the same model if implemented and must not copy Native HTML as their runtime.

## Current Phase

The rollout remains Native HTML-first. Native Web is the primary renderer and consumes semantic HTML plus public `@vyrnforge/web` AppShell, SideNav, control hooks, and canonical CSS. The framework-neutral compiler also supplies a **bounded React Button and Layout guides** at `/next/react/`, `/next/react/components/button/` and `/next/react/api/components/button/`. This pilot uses public React AppShell/SideNav/Button/SearchField/NativeSelect, server rendering plus hydration, checked-in React TSX example execution, and a shared public Web CSS export resolver. It does not claim the entire React component catalog, a framework-neutral gateway or Angular/Vue/Elements documentation application. Only real Product Graph/export-backed routes are shown.

The Native documentation application exposes distinct Foundations, Component Showcase, and API Reference route families. The Component Showcase catalog is discovered from public Native Web Product Graph surfaces; complete showcase pages require shared authored guidance plus executable Native examples. API Reference remains available for every public Native Web component surface even when its showcase guidance is not yet complete.

## React pilot verification boundary

The React renderer and product-owned example compilation live in `apps/docs/react-build.mjs` and `apps/docs/react-reference.mjs`, not in the framework-neutral compiler or published packages. The same `@vyrnforge/web` shell CSS specifiers are checked through `public-shell-styles.mjs` for Native and React. The docs app owns search-result filtering/routes, mobile navigation coordination, theme persistence and scoped React build assets; the public React components retain their own contracts.

The `apps/docs/test/browser/react-docs.spec.mjs` lane covers source/export provenance, SSR, hydration/activation, framework-scoped search/theme, deep links, the checked-in React example, responsive/RTL/forced-colors and no-JavaScript reading. A successful automated run does not authorize independent visual/assistive-technology acceptance or protected GitHub Pages deployment. See #1403, #1401 and #774 for those decisions.

## Optional Component Atlas pilot (Button)

The Button unit owns `docs/atlas.json` (schema version 1). The existing framework-neutral compiler validates its product identity, root hook shape, unique visual-part/style-property identities and typed semantic references to real Product Graph units. It exposes the same metadata in Native and React page models. These annotations are optional, not a mandatory document template or second catalog. Token candidates are authored references, not a claim that the browser chose a particular token for every state.

The React Button Studio adds a documentation-only inspector of the actual rendered preview. It reads computed CSS and geometry after hydration and overlays measurement annotations on the actual React specimen; it does not add public slots, a second preview runtime or a CSS engine. The current renderer is Button-specific. The existing Studio remains the authority for configuration and copyable public API examples. Semantic relationships are not import dependencies.

The React documentation build also emits `components/button/atlas.json` beneath its channel/framework output, with schema version, channel, package version and the same normalized annotations. It contains no client measurements or input data. This bounded portable export is not a repository-wide revisioned knowledge bundle. The site manifest advertises the route. Applications can load the JSON without a React runtime, but rendering and live measurement belong to the consumer.

Validation: compiler model serialization and cross-framework equality, browser comparisons against computed CSS, state/configuration/theme updates, portable JSON retrieval and desktop/mobile screenshots. Actual rendered review and independent acceptance remain required before rollout; this pilot does not change library contracts or approve the schema for other product units.

The Button Atlas visual-reference pilot places the actual full-width specimen canvas before Studio configuration. Compact Atlas variant/size/icon actions update the same Studio state. Styling tabs reveal Surface, Spacing, Text and Focus values; the focus tab includes a narrowly extracted canonical CSS rule alongside observed values. The actual Button is interactive; the pointer-transparent SVG measures its DOM box, padding, border, visible icon and text ranges. The loading pseudo-element is reported as computed CSS rather than a measured DOM part. The annotation palette identifies layers, not product colors. The diagram is not a new slot contract. Page colors follow VyrnForge theme tokens and the measured specimen rather than hard-coded mockup colors.

The same single Studio specimen is moved into the Atlas (not duplicated). All four physical padding/border sides, measured icon/text separation where observable, icon and text-range bounds, width/height, and optional declared/observed focus boundary are inspectable. Logical spacing and other CSS values remain in the portable model. Measurements are runtime data, not portable authored facts. At narrow widths the legend/table remains available even when callout labels do not fit.

The live geometry table is the default compact view; complete spacing CSS values are available in a disclosure. The Atlas documentation configuration gives its native segmented-radio inputs the full label hit area. This is a docs-local interaction adjustment, not a public stylesheet change. Overlay toggle handlers capture checked state synchronously before scheduling React updates.

Atlas magnification is a documentation-owned CSS transform on an intrinsic specimen wrapper, with layout space reserved from its measured original bounds. The requested 1×/1.5×/2×/3× or Fit (up to 3×) scale is capped by the real preview viewport; never shrink below 1×, including browser text enlargement. The default request is 2×. Computed CSS lengths remain unchanged; DOM and text-range bounds are normalized by the actual transform for reported metrics, while annotation geometry uses transformed coordinates. Labels and controls are not magnified. No public size/density/token contracts, source examples or portable metadata are changed. Positioned FAB remains in its existing placement composition; use 1× for actual-size placement verification.

## Shared Atlas representative rollout
The existing Atlas renderer consumes the same compiled model for Button, Input, Switch, Tabs and Combobox. A shared `box` profile defines ordinary CSS property groups once; explicit style definitions remain supported for curated Button token references. Product-owned optional `parts[].target` selects an existing `data-vf-*` hook within the specimen root or its scoped preview, with optional repeated visible nodes. Missing parts remain selectable and are reported unavailable rather than measured as the root. Native pseudo-elements are documented unless a specific observable CSS size is supported; no fake DOM bounds. Native top-layer popovers are measured at actual size but not painted into the canvas or magnified. Full-width fields and responsive collections retain their native layout. Intrinsic previews can reuse the magnifier; configuration controls derive from existing Studio adapter fields. The compiler validates profile and target shape, not semantic parity or guaranteed hook availability in every framework. Runtime observations remain renderer-local. Portable Atlas JSON and semantic links are discovered from the compiled catalog, not a Button-only export. This is a representative React rollout, not all-component or sibling-renderer acceptance.

For flex layouts with a nonzero authored gap, the inspector can also annotate observed adjacent in-flow child separation. This is not an assertion that all distributed space equals the CSS gap; wrapping, overlapping and unsupported geometry are omitted. Margin overlays show positive computed margin strips, not a claim about collapsed margin space.

Nested parts retain highlighted geometry and the measured CSS table, without external leader labels that could obscure neighboring live controls. Button activation feedback reserves separate space below measurement labels. This conservative annotation rule is shared, not a per-component drawing.

## Atlas visual refinement
Compact intrinsic specimens default to automatic fit (target visual height, up to 6x, bounded by available width and never below 1x). Native collections and popup layouts remain untransformed and use a compact canvas. The common anatomy toolbar offers named part buttons, or the native select fallback for large repeated collections; an explicit pointer pick mode temporarily intercepts canvas clicks and has an equivalent keyboard-accessible part selection. Geometry annotations use a bounded free lane for nested parts when available; selected part readout remains visible when annotations cannot fit. Open native top-layer surfaces reserve measured space below the preview where applicable, but retain native positioning and are not re-created or drawn over. Optional part token candidates must be referenced by the owner stylesheet; the compiler validates names and source references, not which declaration wins the cascade. The live inspector resolves the selected part's values. This is docs-local presentation with no new public hooks or component semantics.

The shared overlay clips padding/border paint to the real corner radii, including percentage and elliptical corners. Explicit neighboring label/status boxes prevent top/bottom annotations from covering those elements. The direct picker favors a concrete named part over a coincident root, and Escape cancels pointer inspection.

## Default semantic anatomy overview
An optional product-owned `overview` array references validated anatomy part IDs, a shared measurement kind, a lane, and optionally the selected repeated part or a related part. It does not contain drawing coordinates or CSS values. The React Atlas renders simultaneous semantic callouts using external annotation lanes, with a numbered accessible readout for narrow canvases or unavailable parts. Actual component previews remain the same Studio specimens; detail selection retains the previous inspector. Shared kinds are measured boxes, content boxes (not native editor glyphs), padding, observed layout gap, focus state, geometric travel range, and bounded absolute `::after` geometry. Selection indicators with unsupported CSS geometry are described, not fabricated. Native top-layer surfaces keep native paint and positioning; their measured facts remain readable without a fake in-canvas popup. Button retains its established single-box anatomy. This is a documentation presentation refinement, not a public contract change.

Root padding reuses the existing box overlay rather than painting a second layer. The indicator position is computed relative to the actual selected tab padding box. The travel range is a geometric potential movement, not an animation timing or observed displacement claim. Labels use separate lane slots and the readout is always available.
