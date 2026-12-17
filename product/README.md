# Product ownership

Product owners hold production sources, contracts, examples, documentation and conformance evidence. A unit can expose implementations through several packages. Use `component.json`, `pattern.json` or `unit.json` to identify the owner and declare intentionally published surfaces.

Optional directories can group related owners. Public identity remains the owner ID. Components own Web and framework surfaces. Reused pure logic belongs in Core capabilities or foundations where justified. Catalog assets remain renderer-neutral.

Use approved package entrypoints for imports across owners. Package builds stage the published surfaces from this tree. Package directories supply compiler configuration, distribution metadata and package-level verification.

See [Architecture](../documentation/ARCHITECTURE.md) and [Development](../documentation/DEVELOPMENT.md).
