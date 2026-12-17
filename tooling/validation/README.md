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

- `.github/workflows/ci.yml`: PR admission. The three V2 contexts are the only admission checks; the legacy serial compatibility job is retired by this change. No push duplicate.
- `_targeted-validation.yml`: executes semantic selections and writes immutable plan and summary; Main-only reuse mode runs independent repository contracts; delivery and all evidence outside the eligible compiler/isolated package test lane execute independently. Nx owns affected tasks and dependency closure.
- `_browser-validation.yml`: OS-specific locked browser cache; grouped small Chromium scopes build/provision once and run separate fresh-server per-port suites; broad/large scopes parallelize from one immutable build archive. JSON/HTML reports and per-port metrics are retained. Browser binary cache is lockfile keyed; misses provision the exact engines; OS dependencies remain mandatory.
- `main.yml`, `tooling/impact/main-baseline.mjs`, `main-reuse.mjs`: validated first-parent baseline, exact-tree receipt verification and independent recovery. New epoch requires fresh broad evidence. Reuse only with immediate validated parent, same-repository PR, exact synthetic merge tree, full semantic plan fingerprint, successful current-attempt admission, digest-verified receipt and complete retained artifact identities. Reuse independent compiler witnesses and exact isolated package test leaves only with identical actual Node/pnpm and hosted runner image identity. Package test reuse requires the exact selected test inventory and successful owning-project prerequisites. Other runtime, browser, packed consumer, release-intent and documentation evidence executes independently until its material input equivalence is proven. Real merged package-test replay and throughput acceptance remain outstanding. No PR artifacts are executed or deployed. CI runners use Ubuntu 24.04 rather than a moving latest image.
- `docs-pages.yml`, `tooling/ci/pages-promotion.mjs`: privileged promotion is separate, consumes only a successful Main's attempt-scoped artifact, verifies ancestry/freshness/identity, never builds or publishes PR output. Main docs build embeds actual Git revision/measurement, so identical squash tree alone is not a sufficient deployable artifact identity.
- `_broad-validation.yml`, `scheduled.yml`, `release.yml`: independent exhaustive regression and release verification. Clean packed-consumer builds are intentionally separate from source behavior evidence. Local `validate:full` remains broad; `check:changed` is advisory.
- `actions-retention.yml` and its owner-local CI tools: repository maintenance, not admission.
- `tooling/impact/{classify,policy,helpers,plan,execution-policy}.mjs`: semantic risk selection, no generic task execution; existing Git lineage, owner discovery, type/SSR/browser/docs selection tests. `tooling/validation/{summarize,admission,integration-receipt,main-reuse}.mjs`: report, fail-closed admission and reusable evidence, not a component registry.
- `tooling/testing`, `product/**/test`, `packages/*/test`, `apps/docs/test`: actual browser/SSR/unit/compiler owners. Existing Nx, Playwright, Vitest, compiler, package and Changesets tools retain their individual correctness ownership. Do not copy mutable Nx caches or node_modules between runners.

## Required-check migration (administrator only)

1. Verify current live main rulesets/branch protection and any organization rules with an authorized administrator; export the current configuration for rollback. Verify protections for policy/workflow changes, required review and code-owner review where appropriate. No bypass, force push or weakened protection.
2. After the V2 PR merges under existing protection, observe all three exact new check contexts on representative main-targeted PRs, including negative evidence. Configure main required checks from GitHub Actions: `policy-integrity`, `applicable-change-evidence`, `candidate-integration-readiness`. Require branch up to date with main before merging (strict checks); preserve review, signed-commit and other unrelated requirements. Merge queue activation requires real native merge_group evidence; do not enable on main before a protected pilot.
3. Initially keep ci-gate required alongside the three new contexts. Verify missing/failing/cancelled/stale new evidence blocks merge in live settings. Then remove only ci-gate from required contexts, keeping all three new checks and other protections. Verify a fresh PR and administrator readback.
4. Remove legacy ci-gate job and obsolete gate-specific guards in a normal protected PR after migration readback. Rollback: restore exported protection and ci-gate workflow via reviewed change before removing the new requirements; never create an unprotected interval.

Migration checkpoint (17 December 2026): live Main branch summary lists only the three V2 required GitHub Actions contexts; #2123 passed all three and merged at 9a5263ea, with successful Main run 49929095813. The detailed administrator-only endpoint returns 403, so strict-base and other protection settings still require administrator confirmation. The earlier deliberate failure #2144 was rejected during coexistence; fresh protected validation of this retirement is required. Do not report #2128 complete before actual administrator readback, protected integration, representative benchmarks, exact Main reuse/recovery, scheduled/release assurance and deployment verification. Partial reruns with absent current-attempt evidence do not qualify for V2 PR admission; use a full rerun. Unknown or expired Main receipt falls back to independent execution.

## Parallel PRs and merge-queue pilot

Independent PRs already have per-PR concurrency keys; new pushes cancel only the previous run of that PR. Queue candidates use exact SHA-scoped keys and the same three admission contexts. Queue admission plans the complete combined group from its exact event base, checks actual Git ancestry, active GitHub queue ref, current-attempt evidence and artifact identities; GitHub invalidates superseded groups. No ordinary PR two-parent assumption applies to a speculative group. Queue receipts are retained separately and do not yet authorize Main reuse; Main independently validates until queue-to-Main material input equivalence is proved.

Pilot on a dedicated protected branch derived from the merged implementation before enabling on main. Use squash, all-green grouping (only merge non-failing PRs), initial build concurrency 3, minimum merge size 1 (no batching delay), maximum 3, status timeout 30 minutes subject to observed broad-run duration. Require all active contexts. Test two concurrent independent PRs, then a conflicting/failing group and automatic recreation; check real queue event/ref/receipt, no cross-cancellation, no unprotected interval, and exact combined tree. Do not reorder/jump the queue routinely. Main queue cutover requires administrator confirmation and revised canonical policy; until then strict PR readiness remains unchanged. GitHub queue builds are additional candidate proof, not permission to skip applicable tests.

### Admission critical path

After targeted execution all three required checks run concurrently against immutable producer IDs. Candidate readiness independently recomputes the exact plan and verifies policy and selected evidence before issuing its receipt; it does not assume other jobs passed or depend on their scheduling. GitHub requires all three actual results, and Main reuse verifies all three successful current-attempt jobs before accepting the receipt. No serial compatibility gate follows these three checks. No proof is replaced by a synthetic check status.

### Small-scope runner co-location

The planning runner also executes mandatory repository contracts using one frozen workspace. Independent compiler witnesses and explicitly build-free documentation-only tests run there with dedicated positive completion markers; missing/cancelled/failed markers fail closed in the selected-evidence summary, never count the combined job as a pass for unexecuted evidence. Mixed, build-producing, runtime, browser, packaging and release scopes keep independently scheduled applicable lanes. Main compiler reuse still records a distinct reused disposition and cannot skip repository policy. The plan artifact is uploaded before execution and admission independently recomputes it.

Main reuse handles the real GitHub REST lifecycle: the workflow-run pull_requests array can become empty after merge. An empty array is not itself proof of association; require the independently resolved actual merged PR, immutable event receipt, same-repository exact head, exact candidate parent/tree and all other current-attempt checks. Missing or contradictory association data rejects reuse.

Full targeted Chromium documentation execution uses four workers only for the full suite, based on controlled benchmark 49763452394: identical 138 passing cases, zero unexpected/flaky/skipped, 272s at two workers versus 246s at four workers on one built fixture. Scheduled/release and focused runs retain their existing worker settings. This modest optimization is not a substitute for eliminating duplicate validation or measuring total merge latency.

### Full documentation browser evidence

Full targeted Chromium suites build once. Two independently scheduled shards restore the identical immutable static site (the actual Main promotion artifact when applicable; a non-deployment fixture otherwise) and a producer collection inventory. Exact file-tree digest, revision, run/attempt, artifact ID and case identities bind both shard reports; missing/duplicate/failed/skipped/unexpected cases fail closed. The selected-evidence job proves the complete union against the independently collected full suite. Focused documentation evidence stays co-located; broad scheduled/release cross-engine assurance stays independent. No shard builds documentation or deploys. The corrected implementation merged in #2146 after run 49801679329 proved all 138 cases (69+69) and 397s full elapsed versus 474s for #2143; runner consumption increased and revisions differ. Main run 49813148727 and Pages run 49814547629 passed.

The first shard run 49796401802 exposed two source-level esbuild browser fixtures that resolve workspace package exports. The documentation build producer now also archives its existing packages/*/dist outputs; shard consumers verify the immutable archive identity and digest before restoring it, rather than running Nx builds independently. Both static and package fixtures are bound to each report and admission receipt. No test removal or retry policy change.
