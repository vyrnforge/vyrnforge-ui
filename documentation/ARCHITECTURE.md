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
