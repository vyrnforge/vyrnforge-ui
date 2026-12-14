# Developer Studio

Internal typed React documentation feature. The compiled Studio model and
product-owned recipe metadata remain authoritative. No second recipe registry.

- DocumentationStudio: route admission and family capability selection.
- DeveloperStudio: composition root for one active recipe.
- StudioLayout: panel slots, independent of component configuration.
- PreviewCanvas: actual public component, theme scope and measured specimen.
- StudioToolbar: scenarios and preview environment.
- PropertyInspector/PropertyField: metadata-driven editing.
- SourcePanel/EventInspector/ComponentRelationships: separate readouts.
- state: configuration reducer, scoped actions/events, environment and workspace selection.

Configuration and environment are separate. Source is derived, not stored.
Preview reports use a stable subscription distinct from event history. Search
and clipboard feedback remain local. Reset increments specimen revision and
clears events; switching capability retains the established reset behavior.
The old Playground, family and measurement rendering modules are removed.
MeasurementInspector composes typed canvas, controls, computed-style and token
readouts with local inspection state. The live DOM observation and SVG annotation algorithms have typed inputs,
outputs and internal geometry. SVG annotations deliberately use React's native
SVG element factory, not a synthetic component specimen. The recipe
registry remains a migration boundary rather than a duplicate implementation.
Static SSR and hydration use the same TSX source.

The review layout is not visual acceptance. The remaining recipe
internals and shared Theme Studio experiences require separate migration and
evidence. Keep ordinary guide route and accessibility contracts intact.

Field editors are independent typed components. Theme Studio and Developer Studio
now share the same internal DraftPreviewScope instead of importing one Studio
from the other. Recipe constraints still normalize through the existing field model.

The opt-in review layout places live canvas and generated TSX in the same
column, with an adjacent property inspector. Narrow and wide-canvas layouts
reflow; measurement mode expands to the full width without replacing the
specimen. Preview status is separate from recipe state. The current visual
candidate requires rendered evidence and owner acceptance before rollout.

The dedicated review routes are `/next/react/studio/<component>/` for the six
admitted review components. Both the routes and guide opt-in use the same
compiled model and executable recipes. Recipe families now own their modules
under `recipes/`; the compatibility barrel exports the existing adapter names.
The remaining JavaScript recipe implementations are explicit migration debt.

Visual refinement: stronger neutral hierarchy, actual selected presentation state,
independently themed dark code editor with lossless display-only token styling,
and clearer property/interaction readouts. Specimen styling remains unchanged.
The dark code scope is intentional and independent of preview appearance.

## Compact Button page pilot

The ordinary React Button route is the first compact component page: title,
intro, accessibility evidence, and one Studio workspace (Customize, Examples,
Usage, API, Styling). The old Button-specific article and TOC renderer is
removed. Examples use the existing compiled content and executable assets;
shared Markdown, bindings, measurement and API metadata are still consumed by
other surfaces and must not be deleted. Native disclosures retain knowledge
access without JS; hydrated tabs retain state and resolve old topic anchors.
Only Button is admitted; focused family guides and other components remain.

### Visual editor pilot

Button field metadata opts into bounded semantic visual choice hints. Public segmented controls and Tooltip provide behavior, schematic SVGs are decorative, compact choices expose selected text and named radios. Field help remains expandable on touch/keyboard. Quick preview width/theme controls share environment state with the existing detailed settings. These are docs-only presentation choices; the specimen and generated source still use the normalized public configuration. Other recipes retain their existing editors.

### Canonical control reuse

The visual editor composes the public SegmentedControl, existing Icon assets or SvgIcon for editor-specific diagrams, and Tooltip. The shared Web choice-control CSS owns square density geometry, selection, hover and focus. Documentation CSS owns only layout and diagram paint; independent measurement toggles use ToggleButton. Do not recreate control styling in Studio.

### Editor symbol clarity

Do not use action symbols for passive inherited settings. The size Default and preview Page appearance choices use visible text; Reset is a labeled action restoring component configuration, not Undo or a page-theme reset. FAB shape diagrams represent equal-sided rounded, circular and ordinary-control-radius shapes with a common centered plus. They are schematic artwork, not live specimens. Keep the named native radios and supplementary tooltips.

### Button family rollout — first slice

ToggleButton and ToggleGroup use the same compact knowledge workspace, with existing compiled guide sections and all seven/four authored examples. The dedicated API routes remain. ToggleButton exposes inherited size, text, leading icon and icon-only presentations. Formatting actions and size comparisons are independently interactive. Preserve native pressed semantics rather than replacing them with radio behavior. Further recipe modernization, Button Group, SegmentedControl and Toolbar are separate bounded slices; do not migrate the catalog by analogy.

### Button family completion candidate

The compiled Button family contains Button/FAB, ToggleButton, ToggleGroup, Button Group and SplitButton. Button Group uses the compact workspace without a fictional API tab; SplitButton uses the actual menu and public Icon, with executable feedback and source. ToggleGroup selection uses a bounded single choice or independent multiple membership checkboxes, never editable comma-delimited values; inactive mode-specific fields reset according to the existing normalization contract. Enabled ToggleButton paint is owned by the shared Web component CSS even if Button CSS is imported again. SegmentedControl and Toolbar are related distinct concepts, not additional Button family members.

### V4.2 family workspace candidate

The compact family workspace presents the compiled capability inventory as a
single descriptive rail on wide containers, and wrapping choices on narrow
containers. It reuses the existing selection state, public Button, Flow and
Text, and the existing recipe/pattern adapter. Purpose descriptions come from
the compiled model; no new catalog or runtime is introduced. The focused guide
link remains. The change is scoped to already admitted compact family pages;
other guides remain unchanged pending visual review. Reference-derived layout
is not acceptance. Actual rendered desktop, mobile, theme, RTL and keyboard
review and protected delivery remain required.

### V4.2 visual reconstruction candidate

Compact guide chrome now uses a quieter token-based workspace, optional full-width focus navigation using the existing shell state, visible native-radio visual choice cards, and an integrated source surface. The cards compose the public Radio and existing schematic glyph renderer; they do not change the field schema or specimen. Default documentation navigation remains discoverable. Existing keyboard, generated-source, measurement and responsive contracts remain acceptance criteria. Review the actual full-page captures rather than using a green build as visual approval.

The compact preview now owns the existing size and loading/disabled fields where present for measured, non-wide adapters. These fields render once, via the same PropertyField/normalized configuration, with inspector search linking to their location. Size illustrations use shared control-height tokens; the observed specimen readout is the actual measurement. The inspector's Essentials view combines the first two authored groups, while all remaining properties retain their original group and search behavior. Complex wide canvases keep their existing layout.

The accepted technical checkpoint ed62c47 passed all 43 selected browser cases but rendered review still showed too much chrome, particularly at the top and mobile navigation. The next candidate compacts heading/intro and toolbar, keeps the Playground anchor and accessible heading, moves narrow family choices to a locally scrollable row with accessible descriptions retained, gives size cards meaningful schematic text, and combines the generated-source title and copy affordance in one dark editor bar. No product token values or public component contracts changed.

Responsive regression repair: CI 48204134131 reported six narrow/enlarged RTL overflow failures. Replayed five distinct captured failing DOM/CSS states at 320, 375 and 768 CSS px locally; positioning each scrolling capability button contains its visually hidden description, restoring document scrollWidth to clientWidth in all five. Exact candidate browser and visual acceptance remain required.

The repaired checkpoint 60381ca passed 43/43 Chromium documentation scenarios (48214409887). The final compact polish candidate retains the responsive rail repair, uses one-column property cards to avoid broken labels, removes inherited Theme Studio editor padding, applies existing contrast-safe token colors to syntax, and compacts narrow shell controls/presentation and preview tools. Immediate preview states reuse the public Switch contract (existing styles); ordinary Boolean fields keep Checkbox. Tests exercise state switches with keyboard, real specimen synchronization, and full-page reference-size screenshots. Local static snapshot replay verified the CSS arrangement at the original failing widths; exact new React execution and visual approval remain required.

Actual 1440×900 and 390×844 captures from green 55b915a showed the specimen still below the fold on mobile. The next bounded layout places only the visual preview controls before the specimen, keeps presets/scenarios/full environment in one native disclosure after it, and compacts global search/framework/version/theme into a native disclosure on the already-admitted compact guide routes. Same controls, state, source and SSR fallback; no second registry, no replacement public API. Keyboard/no-JS header access and first-viewport specimen geometry are exercised by the existing browser scenarios.

### Integrated reference workspace

Owner direction supersedes the older separate Customize/Examples/Usage/Styling
article tabs for the compact Button family. The live specimen stays mounted
above Playground, Events, API, CSS and Standards. Real events are collected
by the existing bounded interaction provider; API and stylesheet references
are bound from existing product/compiler facts, and CSS uses the same live
measurement observer. The Standards tab uses the actual selected capability's
mapping, without expanding the component title. Composition patterns expose
only applicable sections; no invented API or event feed. Existing standalone
examples, source files and public API routes are retained, but their old
embedded article panels are removed. Capability artwork is decorative, with
short visible names and the compiled purpose retained for assistive technology.

### V4.2 reference fidelity refinement
Owner directed a visual reconstruction against the supplied actual HTML, not another generic CSS polish pass. Documentation-only palette roles follow the reference's lavender selection, cool neutral surfaces, compact 184px/284px rail and inspector proportions (relative units), continuous preview, quiet property filtering and miniature control artwork. The specimen retains its cobalt theme, real state and public Web CSS. Native type uses the Button's existing public type semantics in an actual form; no new component API. The reference also reveals reusable opportunities in visual hierarchy, control-label typography, quiet selection and form composition. Those require separate canonical visual-standard evaluation across action, field, selection, layout and overlay compositions before changing public defaults.

### Capability-owned direct inspector
The compact Button family uses its actual authored groups and availability rules, displaying each applicable editor once. The rail owns Button versus FAB presentation; the FAB preset supplies the reset baseline and cannot appear as a second property or scenario. Simple family members do not display a search/filter catalogue or redundant presets. The normal Studio retains scenario and search tools for larger workflows. Preview settings expose only environment controls not already on the quick toolbar. Pattern examples retain their genuine authored selector rather than inventing editable component props.

### Specialized compact family workspaces

ToggleGroup's actual specimen owns selection; the compact inspector retains
selection mode and disabled-choice configuration, while generated source
retains the selected value. The underlying authored configuration remains
available to other presentations. ToggleButton and ToggleGroup report their
public callbacks rather than recording duplicate internal field updates.
SplitButton's idle status is empty and announces actual actions. Button Group
reuses the same source editor with the real checked-in example, and has no
single-tab navigation or invented component props. The normal canvas shows
the measured dimensions; detailed readouts remain in inspection mode and CSS.
Focused-guide links are omitted on their own route. These are documentation
presentation changes, not public component API changes.

Artwork samples derive their short visible text from the authored label, and ToggleButton samples follow its actual pressed-state token roles, rather than illustrating every control as a primary Button.

### Compact capability navigation cleanup

The integrated compact capability rail does not render a focused-guide link. The workspace is the primary exploration surface; retain focused routes and public API destinations in the compiled navigation/search inventory. Non-compact family explorers retain their existing focused-guide navigation until their content is consolidated. This is a documentation presentation change, not a route removal or public API change.

Bounded item collections are portable configuration fields, normalized by the existing configuration reducer. The reusable CollectionField edits scalar item fields with stable identities and accessible add/remove/reorder controls; product-owned metadata supplies the item bounds and defaults. The Button Group recipe uses actual Flow, Button and ToggleButton controls and derives source from the same ordered collection. Collection constraints limit the demo, not the public library composition.

ToggleGroup and SplitButton also use the collection editor. Recipe-local collection reconciliation retains at most one selected identity in single mode; selection is edited by the real specimen rather than duplicate inspector checkboxes. Preview and source share resolved unique public choice values. SplitButton uses actual MenuItem selection and disabled behavior with independent trigger/action settings. Collection metadata and normalized configuration remain framework-neutral; no public component API or CSS is extended by these examples.

### Shared preview template consolidation
All compact editable capabilities use one preview header and responsive workspace grid, regardless of measurement availability or visual-field metadata. Preview width and appearance controls are environment capabilities; optional measurement actions add to the same header. Applicable quick size fields follow one placement rule, including composition patterns. Root and collection item fields share the same scalar editor dispatch and contextual help. Measurement inspection remains a full-width optional experience and patterns do not acquire fabricated component geometry or API references. Legacy noncompact workspaces and checked-in examples retain their existing behavior.

Compact preview environment controls are workspace-owned, persist across family capability changes, and are separate from component reset. Direction is a direct Page/LTR/RTL choice; density and saved theme remain in secondary settings, with explicit environment reset. Do not render duplicate native selectors for quick controls. The shared interaction inspector uses a semantic event table, real observed callback names and payloads, bounded recent history, a callback filter and clear; it does not invent event schemas or record raw text inputs.

V4.2 owner-reviewed presentation refinement: compact direct preview controls remain one wrapping toolbar (no clipped offscreen direction control), with a single direct environment reset. The event history uses the public Code primitive and semantic table markup, captures real UTC observation time, newest-first bounded 30 entries, callback filtering and a focus-preview empty state. No synthetic keyboard event classification or fabricated API metadata. The supplied prototype is visual guidance, not implementation source.

V4.2 reference panels share a native semantic table shell with local scrolling and public Code/Text/Link controls. API declarations are projected at build time from the existing public-source projection with TypeScript syntax nodes; inherited contracts and aliases remain explicit, no inferred defaults or fabricated props. The full source reference remains accessible. CSS shows observed computed values and source-backed token candidates using the same table. Standards reuse existing compiler references and learning notes in the compact table with recorded mapping/review status, not a conformance claim. Preview reset is a compact named icon action; all other environment behavior stays shared.

### Integrated inspector track ownership

The integrated Studio grid owns the preview and inspector tracks. The inspector renders its property section and settings directly, never the legacy workbench intended to arrange a preview beside configuration. At wide container sizes that nested workbench previously allocated an empty second track in unmeasured workspaces, reducing Button Group's 284px inspector to 137.8px of field content after padding. Compact direct groups use semantic fieldsets and Flow, not an AutoGrid forcibly overridden to one column. Segmented controls stretch and distribute their intrinsic choices inside inspector fields; visual cards continue to use the shared intrinsic choice grid. Layout depends on available space, not capability identity or measurement metadata. Noncompact workbench behavior and public APIs are unchanged. Validate the integrated grid at and above the legacy breakpoint, at narrow widths and in expanded RTL/dark mode; retain behavioral and source tests.

### Unified environment and composition references

The integrated workspace renders component properties only in PropertyInspector, including Size and immediate Loading/Pressed/Disabled fields where authored. The specimen may own live value interactions; no duplicate editor. The single preview header owns width, appearance, direction, settings popover (density and saved theme), and explicit environment reset; no bottom inspector settings or separate quick-property strip. Component reset remains independent. The compiled reference model projects real public source and direct component relationships, including direct imports in checked-in pattern examples; a guide-only composition exposes authored contract/styling/accessibility guidance and related public API, CSS and standards without implying a standalone API or conformance. No duplicate component registry, stylesheet or runtime contract. Legacy noncompact layouts remain separate.

### Compact property editor density

Direct integrated inspectors use shared icon-style SegmentedControl selection for visual property choices (including size, artwork, variant and shape). Visible S/M/L and inherited default, selected-value labels, full accessible names and option tooltips preserve meaning; tone retains text alongside color. Single selection remains a native radio contract rather than a multi-select ToggleGroup. Actual component size is independent of editor size. Field help uses the shared Tooltip on an explicitly focusable info button with the authored description ID, preserving control aria-describedby. Hover/focus/Escape and tap focus reveal help without expanding the inspector. Legacy noncompact card/disclosure presentations remain unchanged where still used. Group and field spacing use shared tokens.

### Reusable field definitions

Reuse the existing portable field profiles in tooling/docs/studio-configuration.mjs before declaring a field locally. A shared editor is not sufficient: property values, defaults and labels should resolve from the same profile when semantics agree. A profile reference may select a validated visual presentation or add contextual help, but may not override its key, default or options. Explicit and inherited size share the same size catalog; inherited size is available only where the component contract supports it. Reuse semantic tone catalogs with deliberate supported subsets, and reuse shared collection-member fields. Product-specific choices remain local when their public semantics differ. No new runtime token, API, framework or second inspector registry.

### Modal family compact migration candidate

Dialog, AlertDialog, Drawer and Backdrop reuse the shared integrated workspace.
Fully admitted showcase families inherit the compiler's canonical member model
on every focused route; the active specimen stays the focused unit. Existing
public API and runnable example destinations remain available. Generic compact
guides project authored setup and usage guidance rather than dropping it.
Modal recipes retain the native top layer, measured open and historical closed
geometry, authored scenarios, and actual dismissal-request and open-change
callbacks. Backdrop remains a decorative, pointer-transparent scrim and has
no synthetic event feed. No public runtime or property-catalog change.

### Anchored overlay compact migration candidate

Popover, Tooltip and PreviewCard reuse the fully admitted family projection and integrated workspace. Their different trigger, native top-layer and content semantics remain with the existing public components. Existing scenarios remain available; the event panel observes real open-change callbacks without duplicating internal field changes. Measurement remains optional and retains actual anchored geometry. No public runtime, token or property-catalog change.

### Command family compact migration candidate

Menu, Menubar, ContextMenu and Toolbar use the existing integrated family workspace, independent public recipes and measurement profiles. Retain nested commands, disabled policy, context-menu visible fallback, managed toolbar navigation and real observed callbacks. The common environment toolbar owns preview direction; Menubar inherits the native direction rather than overriding it with a duplicate default-LTR property. Public native dir overrides remain valid. No public runtime, CSS API, token or property-catalog change.

### Input family compact migration candidate

Input, Textarea, TextField, PasswordField, SearchField, NumberField and OTPField reuse the integrated workspace and their existing owner configurations. Preserve authored scenarios and native field semantics. Conditional textarea rows appear only in their applicable mode; NumberField inherits shared preview direction rather than an independent RTL flag. The event inspector records only value length, presence or visibility metadata for text/password/search/OTP/numeric editing, without duplicating configuration updates or recording raw user text. No public runtime, CSS token or property-catalog change.

### Collection selection compact migration candidate

NativeSelect, Select, Combobox (Autocomplete convenience API), MultiSelect and Listbox share the integrated family workspace without changing their distinct semantics. Keep existing real advanced option rendering, filtering, sorting, result limit, managed creation, pagination and styling configuration. Use the shared direction scope rather than a duplicate Combobox preview direction. Relationships remain accessible in the integrated API reference, using the existing compiler-owned links. Native selection and custom single selection report real callbacks; multi-selection adapters avoid duplicate synthetic updates. No public runtime or token-contract change.

### Choice controls compact migration candidate

Checkbox, Radio, Switch and SegmentedControl retain their native input/selection semantics, authored scenarios and source-backed callbacks in the integrated family workspace. CheckboxGroup and RadioGroup remain composition patterns with their existing checked-in form examples, referenced public component APIs and composition styling/standards; no fictitious pattern runtime, property inspector, measurement profile or event stream. Specialized selection guides project authored guidance and runnable example destinations through the existing reference system. Existing property catalog and Switch theme contracts remain authoritative.

### Range and rating compact migration candidate

Slider, RangeSlider and Rating share the compiler-owned family workspace while retaining distinct native single range, coordinated interval and ordered choice/read-only score semantics. Existing configuration, tooltip, marks, precision and custom artwork are retained. Events report actual native change or public value-change callbacks, not synthetic internal field writes. Existing theme contracts and public APIs are unchanged.

### File selection compact migration candidate

FileInput and FileUploader share the compiler-owned family workspace and existing acquisition configuration. Retain native chooser semantics, the uploader's keyboard-operable dropzone and local selected-file list. The event inspector observes FileInput's native onChange or FileUploader's public onFilesChange, recording only file count; no filename, content, path, transport or validation authority. The application owns any validation and transfer. No runtime, package, token or property-catalog change.

### Uniform composition sizing

Owner direction (14 December 2026): one nominal Size editor owns the entire uniform Button Group, ToggleGroup, SegmentedControl, AvatarGroup and TagGroup specimen. Do not expose per-member nominal Size controls or override toggles; preview and generated source use the group value consistently, including edited and newly added members. Preserve standalone component size APIs, native/CSS inheritance and separately meaningful geometry. This is a Playground presentation and composition policy, not a removal of existing public runtime overrides.

### Tabs compact workspace and direction ownership

Tabs adopts the existing integrated workspace rather than displaying duplicate orientation, appearance and Size controls in the legacy measurement toolbar and configuration inspector. Retain authored scenarios, actual selection and activation behavior, measured geometry and the CSS hooks used by the public recipe. The shared environment owns direction; pass its effective direction to the actual TabsRoot dir property so RTL keyboard navigation agrees with the rendered layout. Record only the observed onValueChange callback, not the internal configuration write. Generated source remains environment-independent. No new runtime API, editor, token, or second workspace registry.

### Disclosure compact migration candidate

Disclosure and Accordion share the compiler-owned family workspace while retaining distinct independent expansion and coordinated section-selection semantics. Preserve authored trigger labels, panel content, single/multiple mode, collapsible policy, disabled states and heading structure. Collapsible applies only in single-open mode; hide the inapplicable inspector control and omit it from multiple-mode source. Real public onOpenChange and onValueChange callbacks are recorded without duplicate synthetic configuration events. No public runtime, package, token or property-catalog change.

### Destination navigation compact migration candidate

SideNav, Link and Pagination share the existing compiler-owned family workspace, retaining their distinct grouped destination, native anchor and result-page navigation semantics. Preserve authored current-page state, conditional SideNav controls, branch and collapsed presentation, real link destinations in the checked-in examples, and the existing executable Pagination demo with bounded page window and jump entry. SideNav's preview selection and Pagination's page requests are application/example-owned observations, not invented component callbacks or a router. Link reports actual onClick; avoid duplicate synthetic configuration events. No public runtime, token or property-catalog change.

### Application shell standalone compact migration candidate

AppShell uses the shared integrated workspace with its existing wide canvas and checked-in adaptive workspace recipe, generated React and companion CSS, real application-owned observations and responsive drawer/rail/bottom navigation. Preserve focused API, example and legacy article destinations. The compiler currently does not admit Settings navigation as a separate React guide: it is a guide-only pattern with referenced AppShell React evidence and no independent runtime. Do not invent a React family member or runtime; this candidate is explicitly the standalone AppShell slice, not full application-shell family completion. No public runtime or token contract changes.

### Feedback compact migration candidate

Alert, Toast and StatusIndicator share the compiler-owned family workspace with Banner, Inline Feedback, Empty State and Feedback Composition. Distinguish durable contextual messages, supplemental transient status, passive named state, and application-owned composition. Keep announcement urgency independent of severity; do not invent a live region for passive indicators. Observe actual Alert dismissal and Toast close callbacks. Hide inapplicable timed duration in persistent Toast mode. Reuse existing checked-in pattern examples and their real component references without synthetic API, measurement, property or event claims. Inline Feedback uses the existing scoped form-enabled example sandbox. No package, runtime or token changes.

### Loading and progress compact migration candidate

Loading retains Pattern ownership and its existing explicit React presentation adapter. Progress is the native determinate/indeterminate progress element; Skeleton is a decorative placeholder. All three are passive specimens: no fake callbacks, operation controller or automatic busy state. Hide built-in indicator size/variant for fixed authored custom artwork and omit inactive size from its source. Hide progress value when indeterminate and omit its native value attribute. For circle skeletons, width determines both axes; hide height/radius and ignore stale radius overrides so the circle remains circular. Preserve the existing measurement profiles and real CSS, reduced-motion behavior and application-owned status semantics.

### Layout compact migration candidate

Flow/AutoGrid, Divider and SplitPanel use the existing integrated workspace. Flow and AutoGrid have distinct public props: grid mode renders the actual AutoGrid directly, exposing gap and minimum item size rather than inactive Flow controls. The existing measurement profile targets a Flow root, so grid mode suppresses that profile instead of measuring the surrounding documentation wrapper; independent AutoGrid measurement admission remains outstanding. Divider is a visual line, not an interactive separator; hide label controls when inapplicable. SplitPanel retains the real named keyboard-resizable separator, bounded percentage and observed onSizeChange callback; do not claim pointer dragging. No runtime, package or token changes.

### Settings navigation referenced-guide admission candidate

Project the existing Product Graph reference to app-shell/settings-navigation for the framework with actual referenced source and evidence. Keep its original example owner and canonical example route; Settings navigation remains a guide-only pattern with no independent package, runtime, props or synthetic events. History, query parameters, document title and route focus require a standalone document. The shared PatternExample workspace therefore links to the actual standalone example and presents its checked-in source, rather than changing iframe sandbox permissions. Preserve Native guidance without pretending a Native executable exists. AppShell and Settings navigation can now be represented as one conceptual family. This is documentation admission only, not cross-framework parity or manual accessibility acceptance.

### Context-aware documentation loading

Route transport still belongs to the documentation app. The permanent external status region announces real pending navigation; after 150 ms show indeterminate native Progress, after 400 ms use a destination-family Skeleton when main is near its start and does not contain focus. Timings are local UX defaults, not measured budgets. No forced delay, fabricated value or global loading state. Previous route DOM/state remains mounted; focused/scrolled content is retained. AppShell and Pagination lazy previews use the same geometry-only placeholder composition, with separate errors and their existing full example fallback. Component loading controls retain their existing public semantics. This is a bounded first migration, not evidence for all library components.

Embedded example frames share a documentation-owned `ExampleFrame`: the native sandbox, URL, authored height, lazy/eager policy and existing selection-theme callback stay intact. A non-sensitive readiness query accounts for a document loaded before parent hydration. Only observed, delayed frames display public Skeleton/Text feedback; native load removes it without claiming example success. A 15-second unresolved wait exposes the standalone Link and removes the mask. No-JS SSR retains the original frame and no permanent placeholder. The iframe is native browser infrastructure, not a new product component.
