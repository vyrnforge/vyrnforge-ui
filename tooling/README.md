# VyrnForge tooling

Tooling implements product-owner discovery, dependency policy, source graphs, native package projection, export verification, documentation discovery, token generation and validation planning. The repository uses the pinned pnpm workspace for parsers and builds.

```sh
pnpm install --frozen-lockfile
pnpm test:tooling
node tooling/cli.mjs --help
```

Use [Development](../documentation/DEVELOPMENT.md) for day-to-day commands and [Architecture](../documentation/ARCHITECTURE.md) for ownership. The tooling suite creates isolated fixture workspaces. Its Button and Combobox examples demonstrate Core dependency resolution, a shared icon contract, an optional icon catalog, token themes, documented examples and unpublished framework adaptations.

- `repository.mjs` discovers inventory from product and package source.
- `policy.mjs` defines independent constraints.
- `imports.mjs`, `graph.mjs` and `quality.mjs` resolve source edges and select affected evidence.
- `product.mjs` and `packaging.mjs` derive public entries, staging, docs and evidence.
- `build.mjs` stages compilable inputs and calls TypeScript or the appropriate package's native adapter. Generated artifacts stay ignored.
- `tokens.mjs` generates the isolated fixture format and the library's advanced theme artifacts.
- `testing/` supports browser fixtures and isolated installation of packed packages.

Nx owns scheduling and caching. Framework adapters own compilation. Normal CI uses affected projects. Full validation adds the browser matrix and packed-consumer verification.
