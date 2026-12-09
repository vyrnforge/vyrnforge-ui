# Verification tooling

`tooling/verify/` owns durable executable invariants for repository structure, architecture, package contracts, environment compatibility, packed-consumer behavior, generic testing/impact structure, workflows, and maintained release/package boundaries.

`../package-model.mjs` is the shared canonical declaration of the approved public package topology, framework-port set, and allowed internal dependency graph. Verifiers compare that expected architecture with actual workspace discovery from `pnpm-workspace.yaml`; they must not infer the expected architecture from whatever workspaces happen to exist.

Package distribution verification uses one real packed-consumer pass. `package-artifacts.mjs` creates each required tarball once, validates its release-shaped payload, installs the exact tarballs into an isolated consumer, and verifies public entrypoints from that installation. A separate dry-run package-smoke pass would duplicate packaging work without proving a different contract.

A verifier belongs here only when it protects an ongoing repository-level contract. Completed migration gates, milestone status checks, product behavior scenarios, owner-specific classification rules, and one-off cleanup assertions do not. Product-, package-, application-, and documentation-specific evidence stays owner-local; repository verifiers may validate only the generic boundaries and metadata contracts that coordinate those owners.



`pnpm verify:contracts` is the shared repository-contract entrypoint. The package-contract verifier validates the discovered Product Graph before checking its package projections; the focused Product Graph command remains available for debugging. Package artifact and API report commands share one scope parser: `--all-public` overrides inherited scope, while `--packages` selects explicit roots.

Source package contracts and packed-consumer verification share `package-export-targets.mjs` to enumerate conditional and fallback export targets. Packed verification retains its source-contract preflight for standalone execution; it also verifies the actual staged artifacts and consumers, which source checks cannot prove.

Source architecture and internal dependency verification share the actual package projection plan: package-shell source and published component, pattern and capability authoring paths are checked, without scanning example/test-only owners as package runtime code. A standalone scope flag with an empty explicit value is invalid; an omitted scope still selects all public packages.

The source-boundary and distribution-contract checks share `package-dependencies.mjs` to enforce the approved internal graph. Internal runtime edges belong in ordinary dependencies, not peer or optional dependencies; dev-only edges cannot authorize imports in projected public runtime source. External framework peer dependencies remain unaffected. Forbidden internal dev edges also fail the package contract.

The installed React Code subpath witness checks both the existing Code/Text CSS closure and the actual emitted VyrnForge JavaScript inputs from esbuild's metafile. Code's Text dependency is type-only; unrelated component runtime contributions fail this narrow witness. It uses the existing consumer bundle, not a second build or a fixed byte budget. The separate representative bundle diagnostic remains the owner of broader comparative measurements.
