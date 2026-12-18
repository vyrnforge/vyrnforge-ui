# VyrnForge UI Library — Project & Product Architecture Standard

**Version:** 1.0 — canonical architectural baseline

**Scope:** New design for the VyrnForge multi-framework UI library and its repository tooling.

**Authority:** This standard replaces prior implementation-driven repository conventions. Existing code is not an architectural precedent.

## 1. Principles

- One product, multiple idiomatic framework integrations.
- A product owner is not a distribution package. Author product features once at their logical owner; project implementations into public npm packages.
- Native Web is the foundation for browser behavior and visual styling, not a universal component runtime.
- Core is framework-neutral and DOM-free. It is not a mandatory mirror of every UI component.
- An optional icon catalog is independent of UI framework integrations.
- Discover what can be derived from filesystem ownership, manifests, and source imports. Explicitly declare only identity, public intent, and genuine non-inferable product relationships.
- Use standard tools for package management, scheduling, building, linting, testing and release. Custom tooling owns only VyrnForge-specific discovery, policy, projection and validation planning.
- Public API stability, accessibility, semantic HTML, performance and consumer compatibility are product requirements, not optional documentation tasks.

Normative words MUST, MUST NOT and SHOULD distinguish requirements from preferences.

## 2. Repository structure

```text
vyrnforge/
├── product/                # Canonical authoring and product ownership
│   ├── components/
│   ├── capabilities/
│   ├── foundations/
│   ├── patterns/
│   └── catalogs/
├── packages/               # Public npm distributions
│   ├── core/
│   ├── web/
│   ├── icons/
│   ├── elements/
│   ├── react/
│   ├── angular/
│   └── vue/
├── apps/
│   └── docs/               # Documentation, playground, visual catalog
├── documentation/          # Canonical project standards and decisions
├── tooling/                # Private engineering automation
├── .github/                # Optional GitHub workflow orchestration
├── package.json
├── pnpm-workspace.yaml
└── nx.json                 # Project task configuration
```

The five product kinds are semantic responsibilities, not architecture layers. Optional grouping directories may be introduced where they help navigation, but MUST NOT affect logical IDs, imports, package exports, or CI ownership. Do not create empty directories or require a fixed component taxonomy. Nested product owners are prohibited: group containers cannot simultaneously be owners.

Public package directories own package metadata, distribution entrypoints, package-level configuration, package-specific build adaptation and installed-consumer tests. They MUST NOT contain a second hand-maintained copy of product implementation source. The package name and folder identity are fixed by the distribution policy. Generated build staging/output stays ignored and separate from authored sources.

Application code and application-specific tooling belong in the relevant application, not in generic repository tooling. The documentation app is a consumer of the library, never a runtime dependency.

## 3. Distribution and dependency policy

Arrows in the following diagram point from consumers to dependencies.

```mermaid
graph TD
  E["@vyrnforge/elements"] --> W["@vyrnforge/web"]
  R["@vyrnforge/react"] --> W
  A["@vyrnforge/angular"] --> W
  V["@vyrnforge/vue"] --> W
  W --> C["@vyrnforge/core"]
  E --> C
  R --> C
  A --> C
  V --> C
  I["@vyrnforge/icons"] --> C
```

| Distribution | Responsibility                                                                | Allowed internal package dependencies |
| ------------ | ----------------------------------------------------------------------------- | ------------------------------------- |
| core         | Pure data, contracts, state, algorithms and reusable capabilities             | None                                  |
| web          | Native semantic HTML behavior, DOM services, canonical CSS, themes and tokens | core                                  |
| icons        | Optional renderer-neutral icon data and catalog                               | core                                  |
| elements     | Native custom element integration using browser platform APIs                 | core, web                             |
| react        | Idiomatic React integration                                                   | core, web                             |
| angular      | Idiomatic Angular integration                                                 | core, web                             |
| vue          | Idiomatic Vue integration                                                     | core, web                             |

Allowed is not required: declare dependencies only when used. Framework runtimes are external peers of their own port where appropriate; package metadata MUST declare what consumers need.

Production imports, dependency declarations and public exports MUST satisfy policy independently of discovered files. Sibling framework dependencies, framework-specific imports in Core/Web/Icons, mandatory catalog dependencies from components/ports, reverse dependencies into apps/tooling, and runtime package cycles are prohibited. A test or build-time dependency MUST NOT grant permission for a production import. Tooling may depend on native build utilities, never vice versa.

Core MUST NOT reference the DOM, browser globals, framework types or CSS. Web can expose a native controller/render helper when useful, but MUST NOT depend on Elements or a framework adapter. A native custom element is one consuming port, not the base implementation for all other ports. All framework ports implement an equivalent public behavior contract while retaining appropriate idiomatic props, events, refs, composition, forms and lifecycle integrations.

A port is not required to wrap a generic Web component instance. Shared code should live at the lowest justified owner: data/state in Core, DOM-specific behavior and CSS in Web, framework lifecycle/rendering in the appropriate port. Equivalent public behavior is required; identical implementation is not.

## 4. Product ownership model

| Kind       | Use when                                                                                              | Canonical ID    |
| ---------- | ----------------------------------------------------------------------------------------------------- | --------------- |
| component  | A reusable user-facing UI primitive, control, or composite widget                                     | component:<id>  |
| capability | Reusable logic, behavior or services consumed by other owners                                         | capability:<id> |
| foundation | Fundamental reusable design or runtime infrastructure, e.g. tokens, theme, layout conventions         | foundation:<id> |
| pattern    | Composed usage or application-level UI recipe; may optionally be a distributable reusable composition | pattern:<id>    |
| catalog    | A collection of reusable assets or data, e.g. icons                                                   | catalog:<id>    |

ID is lowercase kebab-case and MUST match the final directory. IDs are unique within each kind. Distinct kinds may share the same logical ID only if their distribution and documentation paths cannot collide. A duplicate public export is an error, never resolved by order.

Components use component.json; patterns use pattern.json; other kinds use unit.json. Manifests share one schema:

```json
{
  "id": "date-picker",
  "publish": ["web", "elements", "react"],
  "dependsOn": ["component:calendar", "capability:date-navigation"]
}
```

- id: required stable logical identifier.
- publish: optional, defaults to an empty list. Lists implemented surfaces deliberately admitted into a public distribution. Absence of publish means draft/unpublished, not an instruction to blindly export every directory.
- dependsOn: optional supplemental product relationships that cannot be derived reliably from code, e.g. usage/behavior composition. It is not a list of package npm dependencies or a duplicate of inferred import edges.
- Optional title or description may aid the docs presentation but cannot change identity. Documentation body belongs in the owner's docs, not the manifest.
- The standard's tooling MUST reject unknown fields, unsupported surface names, duplicate values, missing declared publication surfaces, or unknown referenced owners. Add schema fields only through a documented recurring requirement.
- An owner can be a valid unpublished pattern, guideline or native concept with no runtime surface. That does not automatically give it npm exports.

Publication is per surface. Directory presence means implemented source is present, not that the API has passed public acceptance. An existing published surface cannot be silently removed from publish without explicit breaking-change review. Releasing a new surface requires its appropriate conformance evidence.

### 4.0 Allowed implementation surfaces

| Product kind | Allowed surfaces                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| Component    | web, elements, react, angular, vue                                                                                 |
| Capability   | core, web; port-local integrations only where a genuine framework lifecycle or API requires them                   |
| Foundation   | core, web; optional port-local integration when justified, not copied values or contracts                          |
| Pattern      | web, elements, react, angular, vue; documentation-only is valid                                                    |
| Catalog      | icons for the renderer-neutral icon collection; additional asset distribution requires an explicit policy decision |

The tooling MUST validate kind-to-surface eligibility independently of the directory names it discovers. A component does not receive an automatic Core surface; extract genuinely reusable pure behavior into a named capability. A published surface must have the expected conventional entrypoint, and its distribution must exist in the approved package policy.

### 4.1 Example: Date Picker

```text
product/components/inputs/date-picker/
├── component.json
├── contract/               # Behavior, API intent, semantics, states
├── web/
│   ├── index.ts           # Optional native DOM API
│   └── style.css          # Canonical style when required
├── elements/
│   └── index.ts
├── react/
│   └── index.ts
├── angular/                # Only when implemented
│   └── index.ts
├── vue/                    # Only when implemented
│   └── index.ts
├── docs/
│   └── index.md
├── examples/
│   └── basic/
│       ├── example.json
│       ├── react.tsx
│       └── native.html
└── test/
    ├── contract/
    ├── react/
    └── browser/
```

The structure shows optional directories, not a scaffold requirement. Only include surfaces and evidence appropriate to an actual feature. An implemented Angular/Vue directory may remain unpublished while being developed. Web may be CSS-only: its style.css is sufficient for the CSS public surface, while index.ts introduces an intentional JS surface. Framework ports require an index.ts entrypoint (it may re-export local .tsx or .vue sources). Core capabilities use index.ts. Contracts must not import framework-specific types or runtime code.

### 4.2 Example: reusable behavior

```text
product/capabilities/collection-navigation/
├── unit.json               # id and publish: ["core"] when accepted
├── core/
│   ├── index.ts
│   ├── navigation.ts
│   └── types.ts
└── test/
    └── navigation.test.ts
```

Combobox, Menu, Select and Listbox can consume this capability. Do not require a component-shaped Core surface. A reusable pure model or utility belongs to a justified Core capability or foundation, not a mandatory duplicated implementation.

### 4.3 Example: shared icon catalog

```text
product/catalogs/system-icons/
├── unit.json               # id: system-icons, publish: ["icons"]
├── icons/
│   ├── close.ts
│   ├── calendar.ts
│   └── search.ts
└── test/
```

An icon is renderer-neutral data (e.g. viewBox, SVG path geometry and optional rendering attributes), not JSX, Angular templates, Vue SFCs, DOM nodes or custom elements. The IconDefinition contract belongs in Core only when multiple consumers need it. Web owns native SVG rendering/accessibility behavior; each port exposes its idiomatic Icon component. Catalog identity and individual asset names derive from source names; tooling produces deterministic catalog barrel and granular public subpaths. Do not force all consumers to import the entire catalog.

Icons are optional. Applications can pass a catalog icon, custom icon definition or supported renderer slot. An IconButton/Select must not import the optional system icon catalog. Built-in affordances necessary to correct basic component operation may be small owner-local implementation details, not a mandatory icon library. Decorative icons must not create accessible names; meaningful icons require the appropriate accessible naming behavior.

### 4.4 Example: tokens and themes

```text
product/foundations/design-tokens/
├── unit.json               # publish: ["web"] if exposed
├── tokens.json             # canonical semantic values and themes
├── web/                    # authored Web integration if needed
└── test/
```

Web owns the generated CSS custom properties and theme selectors. Type-safe token references are generated from the same source for all consuming ports; ports do not duplicate token values or generate private competing token catalogs. Use semantic token names, and add component-level tokens only when a genuine public customization need exists. Generated CSS and TypeScript are derived outputs, with drift checked deterministically. The tooling must explicitly support the chosen token format; the first draft uses a flat token map and named themes.

## 5. Source, projection and public API

Source paths are not public API. Consumers import stable package subpaths, never product/ directories, tooling/, internal files or build staging.

| Owner surface                      | Example published import              |
| ---------------------------------- | ------------------------------------- |
| Date Picker CSS                    | @vyrnforge/web/styles/date-picker.css |
| Date Picker native JS (if present) | @vyrnforge/web/date-picker            |
| Date Picker React                  | @vyrnforge/react/date-picker          |
| Date Picker Angular                | @vyrnforge/angular/date-picker        |
| Date Picker Vue                    | @vyrnforge/vue/date-picker            |
| Date Picker Elements               | @vyrnforge/elements/date-picker       |
| Collection Navigation Core         | @vyrnforge/core/collection-navigation |
| Icon catalog                       | @vyrnforge/icons/system-icons         |
| Individual icon                    | @vyrnforge/icons/system-icons/close   |

Package root exports may be generated for intentionally supported aggregate imports. Granular exports MUST remain available and side effects accurately declared.

Projection maps each published or locally built surface into its target package's staging layout. Use a common default (src/<kind-plural>/<id>) with a local package build mapping only when a native build tool requires another layout (e.g. Angular secondary entrypoints). No central per-component projection list. Copying/projecting MUST NOT change original product files, include unrelated private source or silently overwrite shell paths.

Every public subpath must originate from an intentionally published surface and a conventional entrypoint. Tooling generates or verifies export declarations and barrels deterministically; package metadata is the effective consumer-facing source of truth after generation, not another hand-maintained component list. Versioning, peers, conditions, license, side effects, package root exports and native packaging differences remain package-level responsibility. Verify actual built and packed exports, types, assets and clean-consumer behavior before release. Export collisions, missing targets and accidental product-source imports fail.

Canonical Web styles are loaded by documented package imports or an intentional build-generated integration, not copied into four implementations. Loading a component or framework port must not implicitly activate a global reset or import the entire icon catalog. Consumer-side tree shaking and theme behavior must be verified against real bundle/package outputs.

A source implementation imports other owners through approved package subpaths, including approved same-package subpaths, or uses relative imports inside its own implementation facet. During development, native build configuration resolves public package subpaths to the appropriate projected source. Do not traverse into sibling product owner directories via relative imports. Runtime package cycles and runtime product-import cycles fail policy; documentation/usage relationships may be cyclic but traversals must terminate.

## 6. Canonical graph and automated registration

Three distinct facts must remain distinct:

1. **Repository inventory:** actually discovered owner IDs, paths, manifests, package metadata, implemented surface directories, examples and tests.
2. **Architectural policy:** independently declared package identities, permissible dependency edges, public surface and ownership constraints.
3. **Product and package graph:** relationships derived from the real inventory, native source-resolution/import edges, explicit non-inferable relationships and publication intent.

This is one read-only per-operation snapshot with stable values, not a global mutable singleton or a generic graph framework. An implementation MUST distinguish runtime import edges, product composition edges, package dependencies, evidence dependencies and documentation references. Each edge retains source/target identity, relationship type, and relevant surface/platform scope. Shared edges fan out to all dependent surfaces; a React-only edge does not create a Vue runtime edge. Unresolved or unclassified dependencies must be reported and select conservative validation; a regex-only scanner cannot authorize narrowly scoped admission.

### Register a new product unit

1. Create its canonical owner directory.
2. Write a manifest with the stable ID.
3. Implement only required surfaces; declare public intent for accepted surfaces.
4. Add owner-local contract, examples and applicable evidence.
5. Run the tooling's discovery and verification. The planner derives package projection, dependency scope, documentation routes and test selection.
6. Review the generated public API and evidence; build and release through native tooling.

No extra registration in central component arrays, CI matrices, docs routing, package exports lists or framework-specific registries for normal units. A new package/port is different: it requires explicit architectural policy approval, a real package manifest/build adapter and its own acceptance coverage.

## 7. Quality and UI library conformance

Quality is driven by the declared behavior and public surface, not simply by counting tests.

| Evidence                                                    | Ownership and applicability                                            |
| ----------------------------------------------------------- | ---------------------------------------------------------------------- |
| Pure function/state tests                                   | Core capability/foundation owner                                       |
| Semantic HTML / accessible names                            | Component-owned contract and native Web/browser tests                  |
| Framework props, events, forms, controlled state, lifecycle | Corresponding framework implementation                                 |
| Keyboard, focus, pointer and overlay behavior               | Applicable component browser interactions                              |
| Visual, themes, responsive, RTL and reduced-motion behavior | Actual rendered surfaces                                               |
| Type declarations and public entrypoint integrity           | Distributable package                                                  |
| SSR/hydration                                               | Ports that intentionally support SSR; no DOM-required import on server |
| Packed install and dependency boundaries                    | Package-level clean-consumer checks                                    |
| Docs example integrity                                      | Owning example and docs application                                    |

Use appropriate native HTML semantics first; custom widgets must implement relevant accessible names, roles, states and interactions. Test meaningful behavior rather than styling screenshots alone. Target WCAG 2.2 AA for the library's applicable accessibility responsibilities; an integrating application retains responsibility for its content and composition. Do not claim complete product compliance from automated checks alone.

Test fixtures and application demos may consume public packages or approved projected development entrypoints. Production packages cannot import test harnesses, playgrounds or documentation. A new public surface must not be marked accepted until its applicable contract, type, visual and browser evidence exists.

## 8. Tooling standard

Minimal capability-based code, with files split only when complexity justifies the separation:

```text
tooling/
├── repository.mjs          # Discover actual owners and packages
├── policy.mjs              # Independent architectural rules
├── product.mjs             # Model, publication, relationships
├── packaging.mjs           # Projection and consumer verification
├── tokens.mjs              # Deterministic generation
├── quality.mjs             # Affected evidence planning
├── cli.mjs                 # One developer entrypoint
├── insights.mjs            # Optional measurement, never admission
└── tooling.test.mjs        # Focused executable tests
```

This is a proposed minimal layout, not a fixed file-count mandate. Tests may be colocated when modules grow. No generic repository collections, internal compatibility shims, duplicate discovery, per-component registration tables, custom task scheduler, unnecessary wrappers around third-party tools, or speculative empty modules.

Native pnpm owns workspaces and installation. Nx owns project/task scheduling and cache. Native framework build tools own compilation. Vitest, Playwright, linting, formatting, package verification and Changesets own their specialized work. A single tooling planner converts changed paths and resolved graph relationships into explicit required evidence. Unknown lineage or broad changes must not get a false fast pass. CI is an integration concern, not a second architecture. Keep full assurance available; pursue short routine validation without skipping material tests.

Documentation consumes the discovered model and owner-local example manifests. A simple example manifest declares identity/title and actual supported adaptations; only implemented, accepted routes should be automatically visible in public documentation. Rich presentation and playground state are owned by the docs application. Insights is opt-in and must not introduce mandatory work during normal component builds.

## 9. Decisions and implementation acceptance

This standard intentionally chooses product owner directories rather than package-first component authoring, a native Web foundation rather than custom-elements-first wrapping, per-surface publication intent rather than automatic distribution of unaccepted code, a DOM-free Core, and optional renderer-neutral icon data. It permits grouping and packaging adaptations without changing public identities.

Before adopting a rewritten tooling implementation, verify at least these scenarios:

- Add one React/Web component by creating only owner-local files: automatic discovery, projection, docs/example eligibility and targeted evidence without editing a central list.
- Add Vue later without affecting React implementation identity; leave Vue unpublished until accepted.
- Share a Core capability across several port components and observe its transitive dependency fanout.
- Consume the same optional icon data across all four framework integrations; package boundary tests reject mandatory catalog and sibling framework dependencies.
- Reject unknown policy edges, ambiguous owners, duplicate exports, nested owners and missing publication source.
- Ensure a draft is not publicly exported or incorrectly presented as accepted.
- Resolve actual imports and distinguish semantic, runtime and surface-specific relationships.
- Verify generated token/export drift, real packed consumer behavior, browser evidence and appropriate SSR.
- Verify safe fallback for unresolved/unknown inputs; no unchecked merge or release admission.

The initial standalone tooling ZIP is an implementation starting point, not the authority. The integrated tooling and its evidence are recorded in [Migration](documentation/MIGRATION.md). Architectural approval does not substitute for implementation validation or release acceptance.

**End of standard.**
