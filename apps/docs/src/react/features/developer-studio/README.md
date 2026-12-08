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
The old Playground and family rendering modules are removed. Existing
measurement engine and recipe registry remain migration boundaries rather than
duplicate implementations. Static SSR and hydration use the same TSX source.

The review layout is not visual acceptance. The remaining measurement/recipe
internals and shared Theme Studio experiences require separate migration and
evidence. Keep ordinary guide route and accessibility contracts intact.
