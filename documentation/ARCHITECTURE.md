# Architecture

The [VyrnForge UI Architecture Standard v1.0](../VyrnForge-UI-Architecture-Standard-v1.0.md) governs repository architecture.

| Location               | Responsibility                                                                    |
| ---------------------- | --------------------------------------------------------------------------------- |
| `product/components`   | UI primitives, controls and widgets                                               |
| `product/capabilities` | Reusable behavior, algorithms and state                                           |
| `product/foundations`  | Shared infrastructure, including the icon renderer and design tokens              |
| `product/patterns`     | Compositions and executable recipes                                               |
| `product/catalogs`     | Optional renderer-neutral assets                                                  |
| `packages`             | Package metadata, compiler adapters, distribution entrypoints and consumer checks |
| `apps/docs`            | Documentation, interactive examples and Studio                                    |
| `tooling`              | Discovery, dependency policy, projection and validation planning                  |

| Distribution | Permitted internal dependencies | Responsibility                                              |
| ------------ | ------------------------------- | ----------------------------------------------------------- |
| Core         | None                            | DOM-free types, data and algorithms                         |
| Web          | Core                            | Semantic HTML integration, browser services, tokens and CSS |
| Icons        | Core                            | Optional icon artwork                                       |
| Elements     | Core and Web                    | Native custom elements                                      |
| React        | Core and Web                    | React integration                                           |
| Angular      | Core and Web                    | Angular integration                                         |
| Vue          | Core and Web                    | Vue integration                                             |

An owner ID and its published surfaces determine public identity. A group directory has no effect on that identity. Production imports cross owners through package entrypoints. Package-private imports resolve package-wide helpers. Web's build translates private stylesheet references and package stylesheet subpaths into relative asset URLs so browsers can load emitted CSS directly.

The build stages the published surfaces under ignored `.tooling/` paths, invokes the native compiler and replaces package output after successful compilation. Angular emits partial-Ivy APF. React browser conditions import canonical Web CSS while Node resolves the SSR-compatible JS conditions.

Icon data and its rendering surfaces share the Icon foundation, and artwork lives under System Icons. The optional catalog retains its root and flat granular exports. The design-token owner holds canonical references, runtime values and theme overrides. CSS and typed theme defaults are generated from that source.

## Component families and Studio

A component family is a grouping directory with a version 1 `family.json`. Its `id` matches the directory name. The `name` and `defaultComponent` identify its navigation label and landing component. Each member retains its own `component.json`, published surfaces and public entrypoints. Discovery derives membership from the directory tree. Existing documentation groups can include related patterns during migration.

Keep family-private behavior and types in `shared/behaviors` and `shared/contracts`, adapters in `shared/<port>`, and Web CSS in `shared/web` and `shared/tokens`. Components with local `shared/` modules use source-relative imports. Package staging preserves these paths privately and excludes tests and Studio files.

The docs build discovers `<component>/studio/react.tsx` and uses its default export for the preview and generated usage. Define controls and presets in `studio/studio.json` and inspection metadata in `studio/measurements.json`. Use `familyField` to reference a reusable field from the family's `studio/fields.json`. Keep common authoring helpers in `tooling/studio`. The docs app owns state, editors, layout, server rendering and lazy loading. Runtime code must never import Studio modules.

Use [Button](../product/components/actions/button/) for interactive React components and [Typography](../product/components/typography/) for semantic content. Follow the [component delivery workflow](DEVELOPMENT.md#react-component-workflow) when adding a component or migrating a family. Button demonstrates shared action behavior and multiple presentations. Text, Code and Kbd demonstrate independent components that share a type scale and one Studio workspace.

The docs app consumes public library components for navigation, controls, typography and feedback. Keep docs CSS specific to the application layout and inspection tools, such as the resizable preview and editor panes. When a library control needs a reusable visual state or behavior, fix it in its owner and exercise it through Studio. Keep specimen styles in Web. Avoid component-specific page selectors, parallel control implementations and copies of library tokens.
