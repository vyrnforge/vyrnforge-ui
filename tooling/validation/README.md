# CI/CD implementation and operational runbook

Normative authority: VyrnForge Testing & Conformance Architecture / Quality & Verification Standard; initiative #2128. This file explains execution, not a separate product/test registry. The revised 17 December target is one stable `pr-admission` required status; implementation and migration are tracked in #2128. Live Main protection was read back on 17 December with only `pr-admission` required; this follow-up retires the temporary status bridges. The 30–60 second routine SLO is not yet achieved.

## Lifecycle and mandatory evidence

| Stage | Responsibility | Admission |
| --- | --- | --- |
| Development push | Optional local `pnpm impact:plan` and `pnpm check:changed`; no duplicate branch-push CI | Not merge evidence |
| PR synthetic merge | Repository contracts; change-aware lint, compile, unit, browser, documentation, API/packed and release-intent evidence as applicable | `pr-admission` |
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

- `.github/workflows/ci.yml`: PR admission. The single `pr-admission` job recomputes policy, verifies selected evidence, checks the exact current candidate, and issues the receipt. The previous three V2 contexts are retired after live protection readback. No push duplicate.
- `_targeted-validation.yml`: executes semantic selections and writes immutable plan and summary; Main-only reuse mode runs independent repository contracts; delivery and all evidence outside the eligible compiler/isolated package test lane execute independently. Nx owns affected tasks and dependency closure.
- `_browser-validation.yml`: OS-specific locked browser cache; grouped small Chromium scopes build/provision once and run separate fresh-server per-port suites; broad/large scopes parallelize from one immutable build archive. JSON/HTML reports and per-port metrics are retained. Browser binary cache is lockfile keyed; misses provision the exact engines; OS dependencies remain mandatory.
- `main.yml`, `tooling/impact/main-baseline.mjs`, `main-reuse.mjs`: validated first-parent baseline, exact-tree receipt verification and independent recovery. New epoch requires fresh broad evidence. Reuse only with immediate validated parent, same-repository PR, exact synthetic merge tree, full semantic plan fingerprint, successful current-attempt admission, digest-verified receipt and complete retained artifact identities. Reuse independent compiler witnesses and exact isolated package test leaves only with identical actual Node/pnpm and hosted runner image identity. Package test reuse requires the exact selected test inventory and successful owning-project prerequisites. Other runtime, browser, packed consumer, release-intent and documentation evidence executes independently until its material input equivalence is proven. Real merged package-test replay and throughput acceptance remain outstanding. No PR artifacts are executed or deployed. CI runners use Ubuntu 24.04 rather than a moving latest image.
- `docs-pages.yml`, `tooling/ci/pages-promotion.mjs`: privileged promotion is separate, consumes only a successful Main's attempt-scoped artifact, verifies ancestry/freshness/identity, never builds or publishes PR output. Main docs build embeds actual Git revision/measurement, so identical squash tree alone is not a sufficient deployable artifact identity.
- `_broad-validation.yml`, `scheduled.yml`, `release.yml`: independent exhaustive regression and release verification. Clean packed-consumer builds are intentionally separate from source behavior evidence. Local `validate:full` remains broad; `check:changed` is advisory.
- `actions-retention.yml` and its owner-local CI tools: repository maintenance, not admission.
- `tooling/impact/{classify,policy,helpers,plan,execution-policy}.mjs`: semantic risk selection, no generic task execution; existing Git lineage, owner discovery, type/SSR/browser/docs selection tests. `tooling/validation/{summarize,admission,integration-receipt,main-reuse}.mjs`: report, fail-closed admission and reusable evidence, not a component registry.
- `tooling/testing`, `product/**/test`, `packages/*/test`, `apps/docs/test`: actual browser/SSR/unit/compiler owners. Existing Nx, Playwright, Vitest, compiler, package and Changesets tools retain their individual correctness ownership. Do not copy mutable Nx caches or node_modules between runners.

## Required-check migration (administrator only)

1. Verify live Main rulesets/branch protection and organization rules with an authorized administrator; export configuration for rollback. Preserve strict current-base integration, policy/workflow review and unrelated protections.
2. Prove the replacement `pr-admission` context against exact candidate evidence (positive, negative, cancellation, stale/missing cases). Existing required contexts remain active as fail-closed bridges until cutover; no protection bypass. The first migration candidate intentionally retains the targeted executor and receipt schema so it cannot claim the latency objective yet.
3. With authorized administrator, add and verify the new required context while the old ones remain. After demonstrating live blocking behavior, replace the three old required contexts with `pr-admission` and verify protected settings. The detailed branch-protection endpoint was inaccessible to the integration (403); do not claim migration from repository code alone.
4. Live branch summary at `3a09a096b42887cf7fb63dd0cfc9c2258e4fc091` confirms only `pr-admission` required. Remove the status bridges in a protected follow-up and revise Main receipt provenance to require `pr-admission`; legacy-only receipts trigger independent recovery. Rollback must restore a proven gate before removing protection. No merge queue activation without an actual merge-group pilot.

### Reconstruction inventory — baseline 17 December 2026

Source: main `7886d9a91a1ea47c46a90a8b414e2fff4656973d` recursive Git tree (4,934 entries, not truncated). Counts are files, not executed test cases, and do not establish that each assertion is unique or sufficiently covered.

| Owner | Vitest .test.mjs files | Playwright .spec.mjs files |
| --- | ---: | ---: |
| Framework/public package shells | 89 | 0 |
| Product units and shared test support | 10 | 113 |
| Documentation application | 22 | 26 |
| Repository tooling | 74 | 0 |
| Total | 195 | 139 |

There are also 251 `.types.ts` / `.types.tsx` witnesses beneath test paths, 63 component manifests, nine pattern manifests, seven package directories, and nine Actions workflow files. This inventory is a baseline, not authorization to delete tests. Audit each evidence owner for overlap, prerequisites, and cheapest reliable layer; retain real browser/platform, SSR, API and packed consumer proof when required.

The measured baseline is [ColorPicker RTL PR (415s)](https://github.com/vyrnforge/vyrnforge-ui/actions/runs/49949816819), [isolated Kbd package-test PR (94s)](https://github.com/vyrnforge/vyrnforge-ui/actions/runs/49946516943), and [CI provenance PR (400s)](https://github.com/vyrnforge/vyrnforge-ui/actions/runs/49947165052). The main critical-path targets are Pages build/full docs suite, repeated browser provisioning, package-granularity tasks, and redundant admission jobs.

Approved direction: one shared executor, owner/path-derived profiles composed by Product Graph impact, no branch-name authority over evidence, one required admission result; trunk-based PRs, independent Main integration, conditional deployment, full scheduled/release assurance and separate maintenance. The next execution refactor must preserve exact selected scopes while co-locating ordinary validation, remove routine full Pages checks where owner-local proof is sufficient, and benchmark actual end-to-end 30–60s latency before #2128 acceptance. Shared or uncertain changes may legitimately broaden.

## Parallel PRs and merge-queue pilot

Independent PRs already have per-PR concurrency keys; new pushes cancel only the previous run of that PR. Queue candidates use exact SHA-scoped keys and the same consolidated admission. Queue admission plans the complete combined group from its exact event base, checks actual Git ancestry, active GitHub queue ref, current-attempt evidence and artifact identities; GitHub invalidates superseded groups. No ordinary PR two-parent assumption applies to a speculative group. Queue receipts are retained separately and do not yet authorize Main reuse; Main independently validates until queue-to-Main material input equivalence is proved.

Pilot on a dedicated protected branch derived from the merged implementation before enabling on main. Use squash, all-green grouping (only merge non-failing PRs), initial build concurrency 3, minimum merge size 1 (no batching delay), maximum 3, status timeout 30 minutes subject to observed broad-run duration. Require all active contexts. Test two concurrent independent PRs, then a conflicting/failing group and automatic recreation; check real queue event/ref/receipt, no cross-cancellation, no unprotected interval, and exact combined tree. Do not reorder/jump the queue routinely. Main queue cutover requires administrator confirmation and revised canonical policy; until then strict PR readiness remains unchanged. GitHub queue builds are additional candidate proof, not permission to skip applicable tests.

### Admission critical path

After targeted execution, a single pr-admission job checks distinct immutable producer IDs, independently recomputes the exact plan, verifies policy/selected evidence, checks current candidate identity and issues the same receipt. The old three protected context jobs are retired following live protection readback. Main reuse requires exactly one successful current-attempt `pr-admission` job; legacy-only receipts fall back to independent execution. This is not yet the final single-runner fast path.

### Small-scope runner co-location

The planning runner also executes mandatory repository contracts using one frozen workspace. Independent compiler witnesses and explicitly build-free documentation-only tests run there with dedicated positive completion markers; missing/cancelled/failed markers fail closed in the selected-evidence summary, never count the combined job as a pass for unexecuted evidence. Mixed, build-producing, runtime, browser, packaging and release scopes keep independently scheduled applicable lanes. Main compiler reuse still records a distinct reused disposition and cannot skip repository policy. The plan artifact is uploaded before execution and admission independently recomputes it.

Main reuse handles the real GitHub REST lifecycle: the workflow-run pull_requests array can become empty after merge. An empty array is not itself proof of association; require the independently resolved actual merged PR, immutable event receipt, same-repository exact head, exact candidate parent/tree and all other current-attempt checks. Missing or contradictory association data rejects reuse.

Full targeted Chromium documentation execution uses four workers only for the full suite, based on controlled benchmark 49763452394: identical 138 passing cases, zero unexpected/flaky/skipped, 272s at two workers versus 246s at four workers on one built fixture. Scheduled/release and focused runs retain their existing worker settings. This modest optimization is not a substitute for eliminating duplicate validation or measuring total merge latency.

### Full documentation browser evidence

Full targeted Chromium suites build once. Two independently scheduled shards restore the identical immutable static site (the actual Main promotion artifact when applicable; a non-deployment fixture otherwise) and a producer collection inventory. Exact file-tree digest, revision, run/attempt, artifact ID and case identities bind both shard reports; missing/duplicate/failed/skipped/unexpected cases fail closed. The selected-evidence job proves the complete union against the independently collected full suite. Focused documentation evidence stays co-located; broad scheduled/release cross-engine assurance stays independent. No shard builds documentation or deploys. The corrected implementation merged in #2146 after run 49801679329 proved all 138 cases (69+69) and 397s full elapsed versus 474s for #2143; runner consumption increased and revisions differ. Main run 49813148727 and Pages run 49814547629 passed.

The first shard run 49796401802 exposed two source-level esbuild browser fixtures that resolve workspace package exports. The documentation build producer now also archives its existing packages/*/dist outputs; shard consumers verify the immutable archive identity and digest before restoring it, rather than running Nx builds independently. Both static and package fixtures are bound to each report and admission receipt. No test removal or retry policy change.

### Runner-local PR evidence summary

For a PR or merge-group plan requiring only repository contracts/tooling, independent compiler witnesses, isolated package tests, or build-free isolated documentation evidence, the planning runner generates and uploads the same selected-evidence summary after all required local evidence has completed. The separate summary job skips only after a successful plan runner with an immutable uploaded summary ID. Main and wider/mixed/unknown scopes retain the parallel summary job. Admission still independently recomputes the exact semantic plan, verifies the plan and summary artifacts and issues the current-candidate receipt. No validation obligation is omitted; no latency acceptance is claimed before real measurements.

### Single prepared runner admission (candidate)

An unprepared router checks exact Git candidate impact using the pinned Node runtime and no dependency install; it emits only the existing explicit runner-local eligibility selector. For eligible PR/merge-group scopes, the protected `pr-admission` runner invokes the same scoped evidence composite used by Main and broad PRs. The composite independently computes its plan and rejects any disagreement with local eligibility, runs required local evidence, and uploads the same immutable plan and summary. Admission uses the local files without a second download, independently recomputes the plan and checks exact current candidate identity and uploaded artifact IDs before issuing the receipt. The route must succeed, and local requires the parallel workflow to have skipped; broad requires the parallel workflow to succeed. Missing, cancelled, mismatched or failed results fail closed. No evidence obligation was reclassified. The routing job is still an additional lightweight job, so this is one prepared runner, not literally one Actions job. Benchmark the extra routing overhead before accepting the 30–60s SLO.

### Independent leaf evidence profile

Only Git-proven **modified existing** root README or isolated package JavaScript test leaves may omit the unchanged impact-planner regression suite. The repository contract checks still run and the exact plan is independently recomputed at admission. For React, Vue, Angular and Web package test leaves, the audited TS-only test configuration and actual Nx test build prerequisites must match the profile. It selects direct ESLint on the changed test files, Nx build for the declared test roots (including Icons where required), and actual selected Vitest tests. No package-wide unchanged lint, compiler witnesses or API-report checks are required in that bounded case. New/deleted files, mixed scopes, other packages, changed/unknown configurations, and broad modes keep prior evidence. The plan and summary carry the exact profile and build roots; Main reuse still requires exact tree, matching plan fingerprint and environment. The lightweight routing job can use hosted Node >=22 for topology only; the prepared evidence and final independent plan use the pinned Node version. The route is never admission evidence. Benchmark before accepting routine latency.
