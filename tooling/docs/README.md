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

The React application shell and browser route transport live in typed components and hooks under `apps/docs/src/react/app/`; legacy guide presentation remains in `apps/docs/react-reference.mjs`. The static build and product-owned example compilation remain in `apps/docs/react-build.mjs`, not in the framework-neutral compiler or published packages. The same `@vyrnforge/web` shell CSS specifiers are checked through `public-shell-styles.mjs` for Native and React. The docs app owns search-result filtering/routes, mobile navigation coordination, theme persistence and scoped React build assets; the public React components retain their own contracts.

The `apps/docs/test/browser/react-docs.spec.mjs` lane covers source/export provenance, SSR, hydration/activation, framework-scoped search/theme, deep links, the checked-in React example, responsive/RTL/forced-colors and no-JavaScript reading. A successful automated run does not authorize independent visual/assistive-technology acceptance or protected GitHub Pages deployment. See #1403, #1401 and #774 for those decisions.

## Component relationships

The former anatomy section, part picker, authored relationship suggestions, and `atlas.json` export remain retired by owner direction. The separate Live measurements panel preserves real specimen sizing, margin, padding, border, gap, radius, optional magnification, and computed style/token references. Product-owned `measurements.json` selects existing DOM targets for the shared renderer; it does not describe component composition. The ordinary interactive Studio remains the authority for configuration, scenarios, preview, theme, and copyable public API usage.

Component relationships are direct resolved source references from the Product Graph's existing projection/import traversal, scoped to the active framework. Public reusable pattern references (e.g. Loading) retain their canonical pattern identity. Exclude self references, transitive references, unrelated alternatives and consumer-authored suggestions from the implementation relationship panel. No second component registry is maintained. Components without direct references report that fact rather than inventing a dependency.

The React guide links each reused owner to its framework-specific component or pattern guide, falling back to an available public API reference when appropriate. The compiler emits a framework-scoped relationship list; the documentation build exposes `relationships.json` and advertises it in the site manifest. Actual rendered previews, native popup behavior, component contracts and generated usage remain unchanged by the relationship data. Browser tests verify no anatomy controls remain, correct links, their destinations, keyboard usability, responsive layout, live configuration, and actual CSS geometry independent of magnification. The five restored measurement profiles are Button, Input, Switch, Tabs, and Combobox; other guides retain the ordinary Studio.


### Bounded preview-first guide presentation

The React Button family pilot opts into the shared preview-first Studio presentation. The compiled family model remains the source of available owners; a presentation is not an extra product unit or API. Existing product-owned Studio presets may carry the optional validated `kind: "presentation"` hint. The hint groups those preset actions for the opted-in renderer; their `values` still pass the existing field validation and recipe-local normalization. Choosing a preset replaces configuration, and generated source still comes from the actual recipe. The preview starts from ordinary defaults when presentation presets are present. Measurement inspection retains the same specimen and state, exposes existing geometry and styling tools, and does not change generated usage.

Secondary environment settings use a native disclosure. Ordinary preview and configuration share space only when the container permits it; measurements remain full-width. The guide retains existing routes and example anchors; single-example topics use the authored topic heading instead of repeating the example title and description. These are pilot presentation decisions, not new public APIs or a catalog-wide migration. Browser evidence and visual acceptance are separate gates.

## Developer Studio — review proposal (2026-12-08, not accepted)

This isolated candidate extends the preview-first Button work in #1830. It does not supersede the approved Documentation Product Architecture until the owner accepts rendered evidence. No production deployment, catalog migration, public API or new package is authorized.

### Experience contract proposed for review

- Identity and capability discovery: compiled family members, purpose, focused guide/API links; preserve deep links and use visible selected states. Keep capability identity separate from presentation presets and usage scenarios.
- Environment: viewport (bounded by actual canvas width), theme, direction and density are preview context, not generated component props. A recipe can explicitly expose a component-level direction property separately. Load saved themes using Theme Studio's existing infrastructure. Show unavailable context truthfully rather than simulating a device.
- Canvas: intrinsic specimens at natural size, typography with enough readable content, fields and continuous controls in a contextual width, overlays in actual native positioning, application layouts full width. Measurement is opt-in and must retain the same live specimen and configuration. Reuse the existing measurement/readout implementation, including native top-layer handling and source-backed token provenance.
- Inspector: product-owned groups and shared field profiles; short mutually exclusive choices use SegmentedControl, longer options use native select or radios, booleans use Checkbox, text and numbers use Input. Search across fields and respect recipe-local constraints; expose descriptions and inactive state. Presets explicitly replace configuration. Reset restores defaults and preview interaction state without changing environment.
- Integration: generated React usage and companion CSS from the same normalized configuration; copy via existing clipboard fallback and status. Public source only; no arbitrary user code execution. Relationships and bounded interaction history are supporting information. Export/share configuration and additional editor kinds are deferred until there is a concrete workflow and schema/compatibility review.
- Responsive: when container space permits, canvas occupies the larger left region and inspector the right (logical direction). Wide compositions and inspection get full width. Narrow, zoomed or enlarged text layouts reflow rather than hiding controls. Preserve natural document focus order and avoid a trapped or vertically scrolling nested inspector. No new arbitrary styling of specimen components.
- Visual direction: restrained neutral surfaces, token-backed geometry and spacing, semantic emphasis, typography hierarchy; use actual VyrnForge controls, icons and tooltip behavior. Do not introduce a parallel design system.

### Prototype admission and state boundaries

The explicit `?studio=developer` review mode on the Button, Text, Combobox (Autocomplete), Dialog, Slider and AppShell React guides is a temporary client-side review switch. It remounts the initial Studio when enabled after hydration; it is not the proposed final route model. Family member selection starts on the requested owner, and still uses the compiled family model and recipe resolver. Normal routes retain the #1830 candidate presentation. The existing adapter contract (Preview/source plus compiled configuration and recipe-local rules), configuration normalization, Product Graph discovery, shared CSS, theme scope and measurement implementation remain authoritative. No second inventory except the temporary six-owner admission list; no separate React-specific semantic schema. Consider a stable dedicated workspace route and persistent per-member drafts only after UX acceptance. Do not make the review switch a public contract.

### Review and delivery gates

| Work | Responsibility | Observable acceptance |
|---|---|---|
| UX review | UI/UX, product owner | Compare actual rendered desktop/tablet/mobile images and interact with six real recipes; approve hierarchy, discoverability, density and reflow |
| Architecture review | Solution architecture | One model and recipe resolver; no duplicate graph, framework-neutral metadata, bounded preview/overlay policies; document any changes to canonical architecture |
| Representative behavior | Frontend, QA | Button family variant and activation, Text semantics, Autocomplete keyboard/list/creation, Dialog focus/Escape/restore, Slider keyboard/range, AppShell responsive navigation; source matches config |
| Accessibility | QA, UI/UX | Keyboard/focus, zoom/enlarged text, dark/light, RTL, forced colors/reduced motion, automated axe and separate human AT review |
| Authoring | Frontend, architecture | Add one new owner using metadata and recipe alone; validate generated source and discoverable field groups; no workspace-specific implementation |
| Rollout | Technical delivery lead | Reconcile #1830 into one accepted candidate, review routes/anchors, staged family migration and regression validation; no merge before owner visual acceptance |

Candidate browser tests capture the six admitted routes at desktop, tablet and mobile widths, exercise preview environment without source changes and test Button interaction/source/measurement continuity. These are test intentions, not claims of passing evidence. Full representative interaction testing, rendered visual review, layout refinement, remaining accessibility/AT evidence and owner approval are required before rollout.

## Shared property contract projection

The shared property catalog (`property-contracts.mjs`) indexes semantic responsibilities; it is not another token source, component inventory, public prop generator or runtime. Tokens remain owned by `tooling/tokens/source.mjs`; the existing Studio profiles remain the single inspector-value definition. A component's existing `docs/studio.json` may reference a reviewed contract using `{ "contract": "geometry.control-size" }` instead of repeating a field or referring to an unqualified profile. The compiler resolves the existing profile and validates its normal field rules. Contextual description and visual presentation are the only supported field overrides; unknown contracts, token-only references, duplicate keys and mixed profile/contract references fail closed. Token-only responsibilities describe actual documented roles, not automatically exposed props.

The normalized Studio model carries `propertyContracts` derived from authored fields: shared semantic references, legacy profile references and local/unreviewed fields (including collection members). Local does not mean unique or a public API. This projection does not infer component support or introduce extra controls; the Product Graph and public surfaces still govern availability. It is a migration aid for the next catalog and inspector work. The initial Button/Input/TextField/Checkbox/Radio/Combobox pilot preserves field order, sections, presets, defaults and generated usage. Existing profile-only definitions remain valid until deliberately reviewed. Broader role admission, native/framework bindings, actual token editing, shared type projection and complete property inventory remain separate evidence gates.

### Theme property projection

Owner Studio metadata can declare `themeContracts` as an array of reviewed token-role IDs. Each role resolves through the shared semantic index to canonical token identities; the compiler rejects unknown, duplicate and non-theme roles and deduplicates overlapping token identities. The Theme Studio Components editor consumes this Product Graph-backed projection, not a separately authored per-component token list. It reuses the existing validated theme draft, token types, per-appearance history and export paths. Button, Input, TextField, Checkbox and Radio are the initial reviewed styling scopes. Native choice indicators use the existing spacing inputs, not generic control heights/radii. Other previews retain explicitly labeled legacy group filtering during audit; the complete token editor remains accessible in Advanced mode. Theme changes affect shared tokens (not a newly invented instance prop), and the exact effect depends on the active recipe and state.

### Source-backed property inventory evidence

Run `node tooling/docs/property-inventory.mjs > property-inventory.json` from the repository root to inspect every current Product Graph unit and declared surface. The report derives owner identity, source/evidence file paths, actual public subpath declaration reports (using the existing Studio API index), lexical CSS token references and existing reviewed Studio field/theme projections. Missing reports and unreviewed owners remain visible. This is an evidence index for #1939, not semantic classification, a public API generator, or a support/maturity claim; the inventory-only mode also indexes authored alias branches (preserving branch paths and optionality), public typed instance class members and declared export signatures without changing the Studio API reference. Native inheritance, generic expansion, overloads, behavior, defaults, token applicability and conformance require source review. Do not commit generated snapshots or infer semantic identity from equal names.

For the Playground audit, each inventory owner also has `studio.resolvedFields`: root/member path, authored reference kind and ID, resolved key/label/default/options, section, presentation hint and preview-owned member flag. It reuses the compiler's configuration resolver; it is not a new field registry. A visual hint identifies the authored presentation, not browser proof that an editor rendered or a supported API binding. Every binding remains explicitly unreviewed until source, generated usage and actual behavior are verified.

### Persistent React documentation navigation candidate

Each static SSR guide also publishes a version-identified `page-data.json` with its compiler-owned model, document metadata and ordered CSS asset references. Same-channel React guide links can commit a new content boundary without replacing the document or shell; real anchors, direct loads, external/other-port links, standalone examples and failed/version-mismatched requests retain native navigation. Abort superseded loads, mark the content busy while loading, restore browser history and route focus, stage required CSS before commit and preserve static no-JavaScript rendering. A bounded eight-route per-document cache avoids redundant payload requests for recent visits, including back/forward. Theme ownership persists above compact/noncompact header layout changes. Search/theme and responsive shell state are localized; Studio static layout/reference sections do not subscribe to every property change, normalized no-op writes preserve identity, generated source is memoized. Explicit preset restoration and capability changes still intentionally remount the appropriate specimen. This is not a router or state package API and does not claim zero React renders or measured performance improvement. The remaining legacy content renderers and preview-environment subscription refinement are follow-up work. Recipe-local configuration uses the existing normalization reducer and React's built-in external-store subscriptions; field editors select only value, availability, dynamic numeric bounds, artwork label or collection reset revision. Group/toolbar selectors select applicability and scenario state. A test-only React Profiler fixture verifies unrelated field commit counts and dependent bound updates.

React client navigation exposes a persistent, non-blocking live status with the public Loading indicator and destination name, outside the busy content boundary. A route-local subscription keeps loading updates out of the shell and specimen render paths. Superseded requests cannot clear newer status or commit stale routes; failed/15-second timed-out transports use the existing native navigation fallback with visible opening feedback. Cached navigation does not artificially wait for an animation. The page styles explicitly include the public Loading stylesheet. Browser tests hold payload responses to verify visible feedback, preserved current content, cancellation, mobile/reduced motion and completion.
