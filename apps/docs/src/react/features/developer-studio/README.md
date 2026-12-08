# Developer Studio — typed migration boundary

This is an internal React documentation feature, not a public package. The
compiled Studio model and product-owned recipe metadata remain authoritative.
The first slice replaces the shared property inspector, field rendering, source
panel, event inspector and configuration/interaction state in the existing
renderer. Existing guide routes, public components, recipe adapters, CSS and
measurement implementation remain in place. No parallel recipe registry.

State is per mounted recipe. Reducers normalize through the existing portable
configuration functions; source is derived, not stored. Stable actions and
interaction events have separate contexts. Search and clipboard feedback are
local to their owning panels. A preset restore increments the preview revision
and clears events. Environment, preview and measurement extraction, family
navigation and the dedicated workspace design are subsequent migration slices.

Static SSR compiles only the internal TS/TSX source tree through the existing
esbuild dependency; the browser bundle uses automatic JSX. The docs typecheck
target runs before build. Do not treat this partial migration as visual approval.
