# CI/CD V2 implementation and operational runbook

Normative authority: VyrnForge Testing & Conformance Architecture / Quality & Verification Standard; initiative #2128. This file explains execution, not a separate product/test registry. V2 is a migration candidate until live protections and actual run evidence are accepted.

## Lifecycle and mandatory evidence

| Stage | Responsibility | Admission |
| --- | --- | --- |
| Development push | Optional local `pnpm impact:plan` and `pnpm check:changed`; no duplicate branch-push CI | Not merge evidence |
| PR synthetic merge | Repository contracts; change-aware lint, compile, unit, browser, documentation, API/packed and release-intent evidence as applicable | policy-integrity + applicable-change-evidence + candidate-integration-readiness |
| Main push | Independent policy/contracts and cumulative baseline; exact same-repository admitted PR receipt may satisfy unchanged applicable evidence; missing/stale/mismatched receipt executes independently | main-integration |
| Delivery | Build and verify actual Main revision-specific docs; immutable Main artifact promoted once without rebuilding | successful Main and protected Pages environment |
| Scheduled | Full discovered product/port × Chromium/Firefox/WebKit, full docs, broad Nx and packed consumers; no publishing | independent broad assurance |
| Release | Independent broad assurance, clean uncached packed rebuild, frozen clean consumer, clean tracked outputs; manual evidence and publication authority remain separate | machine release readiness only |

Risk-to-evidence policy uses discovered Product Graph ownership, not a hand-maintained component test registry.

| Input | Required pre-merge evidence |
| --- | --- |
| Git-proven modified existing compiler-only witness | Repository sentinel, owning lint/compiler and its actual build closure |
| Docs-only source/test | Repository sentinel, actual docs build/lint/unit/browser scope where applicable; no unrelated product behavior or packed evidence |
| Port-local runtime | Affected Nx closure and that port's applicable browser/SSR/API evidence; docs if actual consumer |
| Shared behavior/style | Affected product and cross-port browser/visual/interaction evidence |
| API/package/manifest | Public declaration, build, pack, installed consumer and applicable docs/behavior; release metadata when affected |
| Global policy/dependencies, missing/deleted/mixed or unknown ownership | Conservative broad recovery |

## Execution inventory and deliberate boundaries

- `.github/workflows/ci.yml`: PR admission. Old ci-gate is a temporary compatibility bridge requiring all three V2 contexts, not V2 required architecture. No push duplicate.
- `_targeted-validation.yml`: executes semantic selections and writes immutable plan and summary; Main-only reuse mode runs independent repository contracts; delivery and all non-compiler evidence execute independently. Nx owns affected tasks and dependency closure.
- `_browser-validation.yml`: OS-specific locked browser cache; grouped small Chromium scopes build/provision once and run separate fresh-server per-port suites; broad/large scopes parallelize from one immutable build archive. JSON/HTML reports and per-port metrics are retained. Browser binary cache is lockfile keyed; misses provision the exact engines; OS dependencies remain mandatory.
- `main.yml`, `tooling/impact/main-baseline.mjs`, `main-reuse.mjs`: validated first-parent baseline, exact-tree receipt verification and independent recovery. New epoch requires fresh broad evidence. Reuse only with immediate validated parent, same-repository PR, exact synthetic merge tree, full semantic plan fingerprint, successful current-attempt admission, digest-verified receipt and complete retained artifact identities. Initially reuse only independent compiler witnesses with identical actual Node/pnpm and hosted runner image identity. Other runtime, browser, packed consumer, release-intent and documentation evidence executes independently until its material input equivalence is proven. No PR artifacts are executed or deployed. CI runners use Ubuntu 24.04 rather than a moving latest image.
- `docs-pages.yml`, `tooling/ci/pages-promotion.mjs`: privileged promotion is separate, consumes only a successful Main's attempt-scoped artifact, verifies ancestry/freshness/identity, never builds or publishes PR output. Main docs build embeds actual Git revision/measurement, so identical squash tree alone is not a sufficient deployable artifact identity.
- `_broad-validation.yml`, `scheduled.yml`, `release.yml`: independent exhaustive regression and release verification. Clean packed-consumer builds are intentionally separate from source behavior evidence. Local `validate:full` remains broad; `check:changed` is advisory.
- `actions-retention.yml` and its owner-local CI tools: repository maintenance, not admission.
- `tooling/impact/{classify,policy,helpers,plan,execution-policy}.mjs`: semantic risk selection, no generic task execution; existing Git lineage, owner discovery, type/SSR/browser/docs selection tests. `tooling/validation/{summarize,admission,integration-receipt,main-reuse}.mjs`: report, fail-closed admission and reusable evidence, not a component registry.
- `tooling/testing`, `product/**/test`, `packages/*/test`, `apps/docs/test`: actual browser/SSR/unit/compiler owners. Existing Nx, Playwright, Vitest, compiler, package and Changesets tools retain their individual correctness ownership. Do not copy mutable Nx caches or node_modules between runners.

## Required-check migration (administrator only)

1. Verify current live main rulesets/branch protection and any organization rules with an authorized administrator; export the current configuration for rollback. Verify protections for policy/workflow changes, required review and code-owner review where appropriate. No bypass, force push or weakened protection.
2. After the V2 PR merges under existing protection, observe all three exact new check contexts on representative main-targeted PRs, including negative evidence. Configure main required checks from GitHub Actions: `policy-integrity`, `applicable-change-evidence`, `candidate-integration-readiness`. Require branch up to date with main before merging (strict checks); preserve review, signed-commit and other unrelated requirements. Do not enable merge queue until merge_group execution is implemented and verified.
3. Initially keep ci-gate required alongside the three new contexts. Verify missing/failing/cancelled/stale new evidence blocks merge in live settings. Then remove only ci-gate from required contexts, keeping all three new checks and other protections. Verify a fresh PR and administrator readback.
4. Remove legacy ci-gate job and obsolete gate-specific guards in a normal protected PR after migration readback. Rollback: restore exported protection and ci-gate workflow via reviewed change before removing the new requirements; never create an unprotected interval.

Do not report #2128 complete before actual administrator readback, protected integration, representative benchmarks, exact Main reuse/recovery, scheduled/release assurance and deployment verification. Partial reruns with absent current-attempt evidence do not qualify for V2 PR admission; use a full rerun. Unknown or expired Main receipt falls back to independent execution.
