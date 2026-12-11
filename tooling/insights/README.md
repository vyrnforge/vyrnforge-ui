# Insights measurement tooling

Private repository-only engineering measurement. Phase 00-R (#1942) owns the v1 executable envelope/source contract. Phase 01 (#1943) adds committed-revision source inventory, role classification, lexical line measurement, reconciled source views and a restricted CLI. No public runtime package, distribution/bundle measurement, history, dashboards, automated reporting or publication.

## Run from a checked-out revision

Use the repository's pinned Node and pnpm and frozen dependencies. The analyzer files and package manifest must exactly match committed bytes. Source and Product Graph inputs are independently read from committed Git objects, so dirty, ignored or staged product files cannot contaminate a measurement. Git SHA-1 repositories and UTF-8 Git path names are supported; non-UTF-8 or unmaterializable names fail closed. Gitlinks and symlinks are inventoried without traversing them. Missing blobs produce explicit unavailable records; missing graph inputs prevent authoritative ownership.

- Restricted local JSON: `pnpm insights:source --output /authorized/private/source.json`
- Optional private summary: `pnpm insights:source --output /authorized/private/source.json --summary`
- Silent verification of repeated semantic measurements: `pnpm insights:source --verify-only`

Use an existing restricted directory outside the repository; files are created exclusively with owner-only permissions on POSIX. Existing files, repository destinations and CI report output are refused. Never put real output in a public repository, issue, PR, log, artifact or Pages site. Silent verification emits no actual metrics, raw paths, source records or parser diagnostics. Exit 0 = complete report, 2 = valid partial report (including incomplete lexical or classification coverage), 1 = failed/refused. A generic CI success is not authorization to publish metrics.

## Measurement methodology

Each tracked path is listed once using NUL-delimited recursive Git tree records, with exact commit/tree identities, Git blob object ID, byte count and SHA-256 of successfully verified content. Temporary graph materialization contains only committed regular files and is removed in a finally block. No symlink target or submodule tree is read. Inventory evidence is part of the private report.

The existing Product Graph and package projection plan determine component, capability and pattern ownership and admitted package edges. Package shells retain their actual graph package identities. Shared component-private code is counted once despite multiple projections; unprojected implementation is draft. Native Web CSS is exclusive Web source with non-additive package dependency exposure. Package-wide exposure is conservative (declared package dependencies), not proof of import reachability. Authored canonical tokens in tooling/tokens/source.mjs contribute to the Web package, distinct from its tracked generated token CSS and defaults; token generation mechanics are tooling. Package-owned icon entrypoints are catalog source where the manifest admits them. Where the graph has no distinct catalog/foundation node, package ownership is retained rather than invented. Generated markers, tracked projection destinations, test/docs/examples/contracts, application and tooling roles are separate. Standalone TypeScript declarations are excluded from authored runtime; mixed runtime/type files count once.

Physical lines normalize CRLF/CR, count final unterminated lines, and exclude a phantom trailing line. Source wins over comment on mixed lines; whitespace inside multiline literal/comment spans is retained. TypeScript uses parser-contextual token spans with trivia scanning, avoiding regex-literal, template and JSX misclassification. CSS uses a CSS Syntax tokenizer with block-balance checks; HTML uses source-located HTML5 nodes and comments (raw text is markup source, not a second embedded-language measurement). JSON is strictly parsed. Markdown and non-programming plain text are file/byte observations, not SLOC. YAML is explicitly unsupported, so a repository containing YAML can produce a partial envelope even with complete runtime coverage. Vue SFC is unsupported: the inspected Phase 00-R tree has no .vue SFC source, only TypeScript Vue integrations. Failed parsing and unknown classification never produce guessed line values.

Parser dependencies are repository-development-only: TypeScript already directly pinned; CSS Syntax tokenizer and parse5 are existing locked transitive versions promoted to explicit root dev dependencies rather than importing undocumented transitive/internal parser paths. CSS tokenizer supplies CSS lexical spans (including comments in URLs/strings); parse5 supplies HTML5 source positions without executing markup. Their version pins are recorded in measurement identity. Review their license/maintenance and frozen install in protected validation. No consumer dependencies are changed.

## Report and reconciliation

The private JSON wrapper contains the existing normalized v1 measurement, the committed inventory evidence, configuration fingerprint and deterministic derived views. Canonical JSON and SHA-256 bind inventory, normalized records and configuration; lockfile digest matches actual committed bytes. The validator recomputes all aggregate metrics and views from one file record per inventoried path, and checks evidence digests and inventory coverage. Source path validation preserves literal Git whitespace and backslashes while rejecting traversal; evidence path validation is unchanged.

Repository, category, language, exclusive runtime surface, product-unit kind, responsibility, family, component, shared source and draft views identify covered line and byte values separately from coverage. Byte counts are authored Git blob lengths, not distribution size. Unknown classification marks included runtime views partial; unavailable values are not zero. Package contribution and dependent surface exposure are explicitly non-additive. Absent groups are not observed zeros. The contract's implementationSloc is null on a partial envelope; the covered subtotal is retained and the runtime view separately identifies its coverage. Timestamps may vary; repeat verification compares all other semantics.

## Validation

`pnpm exec vitest run --project repository-tooling tooling/insights`

Public tests use synthetic fixtures only. Protected PR and exact-main evidence, actual restricted repository measurement and independent coverage review are required for Phase 01 completion. This implementation is not a release or a maturity claim. Phase 02 requires separate Control Center authorization.
