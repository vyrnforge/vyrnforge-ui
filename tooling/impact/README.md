# Semantic impact tooling

`tooling/impact/` is intentionally a thin VyrnForge-specific classification layer. It maps changed paths to semantic ownership and evidence consequences that a generic project graph cannot infer by itself: product components, framework ports, reusable owned units, package/public surfaces, documentation, release intent, visual/browser evidence, and conservative repository-wide impact.

It does **not** schedule commands, own caching, compute the generic project dependency graph, manage browser processes, or execute validation. Nx owns generic affected-project analysis and task orchestration; Playwright owns browser execution; package/release/documentation validators own their evidence. Workflow YAML consumes the classifier's selectors, but the classifier never becomes a second task graph.

## Plan shape

A plan records the validation mode, changed paths, affected components/packages/owned units, component-aware browser scopes, packed-package roots, semantic evidence classes, unknown paths, whether impact broadened repository-wide, and human-readable reasons for selected evidence.

The plan also exposes two diagnostic layers:

- `validationScopes` describes logical proof responsibilities such as port integration, browser behavior, cross-port conformance, packed public entrypoints, consumer verification, docs, visual, SSR and release intent. These are evidence labels, not commands or test-file lists.
- `executionPrerequisites` describes environment/build prerequisites required to execute selected evidence. Prerequisites are distinct from the evidence they enable.

Small CI selectors (`componentsRequired`, `packageArtifactsRequired`, `browserRequired`, `docsRequired`, `releaseRequired`) remain coarse by design. `browserScopes` narrows targeted browser execution to affected component × port combinations, while `packageArtifactPackages` identifies package roots whose public/packed surfaces require verification.

Normal PR/Main/local modes classify the actual change. Shared canonical component evidence fans across implemented ports, port-local source stays component/port-local, Web component CSS fans through the component's real supported ports, package manifests/public entrypoints select packed API/consumer evidence for the affected package root, discovered reusable units fan to components that declare/import them, and unknown paths fail closed.

Known infrastructure follows explicit ownership when that ownership is narrow. The docs promotion workflow selects docs/workflow evidence; retention workflow/tooling remains repository-maintenance evidence. Shared validation orchestration, root build/package-manager/compiler configuration, impact infrastructure, unknown workflows and other genuinely global or uncertain changes broaden conservatively.

Scheduled and release modes deliberately broaden to the complete safety-net evidence set.

## PR/Main lane separation

The shared semantic planner selects a component validation lane independently
from the Reference documentation Pages lane. Component implementation, packages,
shared styles, relevant test infrastructure, and unknown/global paths select
`componentsRequired`; `apps/docs/**`, `documentation/**`,
`tooling/docs/**`, and owner-local component `docs/**` or `examples/**`
do not select component unit/lint/browser evidence by themselves. Pages
validation runs docs lint/test/build in one Nx task graph and its own browser evidence;
builds of its real package dependencies remain allowed prerequisites.

Common repository structure and workflow checks remain on every PR/Main change. Targeted changes run one selected tooling evidence scope; repository-wide changes execute the complete non-Pages Nx target graph (including the full repository-tooling project) instead of an affected-only command. Composite-widget formatting follows its owner, including owner-local documentation changes; ESLint is executed through the existing Nx targets. Component and documentation evidence can both
be selected for mixed/shared changes. Unknown paths and scheduled/release
assurance continue to broaden conservatively. The validation summary records
required and deliberately skipped lanes explicitly.

## Browser scopes

Targeted CI serializes component-aware browser scopes for the selected port lanes. `VF_COMPONENT_PORT` selects the framework/Web port and `VF_COMPONENTS` contains the comma-separated component subset. Playwright and fixture preparation use the same scope, preventing a local Button change from running every component supported by that port.

When `VF_COMPONENTS` is unset, browser execution remains broad. Scheduled/release validation intentionally uses that behavior.

The two repository-private native-control browser registration modules (spec registration and fixture preparation) are eligible for the same lint-plus-browser path as isolated browser specs. Their direct source references must resolve to discovered component browser owners and the expected registration boundary. Missing, unexpected or failed discovery retains broad validation. This is a bounded static registration convention, not a general import graph: shared contracts, adapters and unknown support paths remain conservative unless a separately proven evidence-only selection applies. Mixed runtime or configuration changes retain their independent validation.

## Isolated owner-local SSR contracts

Existing `test/ssr/<owner>-ssr-contract.mjs` modules qualify for explicit package selection only if all direct literal references match the graph-declared SSR witness files. A change set may also include existing graph-declared SSR test files. Missing, deleted, mixed, indirect or unexpected references retain conservative selection. The CI executor runs the selected package projects plus product conformance with Nx task-cache reuse disabled. This is not a generic import-graph analysis, and local affected execution does not claim the same specialized guarantee. Broad recovery, scheduled and release modes remain broad.

The shared native-control SSR registrar and markup oracle, including the oracle's product-conformance self-test, also qualify for that explicit SSR route when the complete expected native-control registration witnesses and oracle consumers are present and use literal static imports. Unexpected references, missing files, dynamic imports, shared browser/SSR contracts, adapters and mixed runtime changes retain broad assurance. Product conformance continues to execute its independent oracle regressions; no browser, package-consumer, or release evidence is required solely by this bounded SSR-only change. Scheduled/release and broad recovery remain unchanged.

## Package scopes

Each public package's existing Nx typecheck target verifies its actual built declaration report using the same scoped API Extractor verifier as packed-package validation. The target depends on its own build, and the verifier inputs participate in the typecheck cache key. This catches an unaccepted public declaration change even when the report itself was not edited and the packed lane was not selected. Implementation-only source changes can still pass without a full packed consumer run; accepted report changes continue to select the existing packed-package gate. Browser-spec-only lint retains its existing narrower execution. No report is automatically accepted by validation.

The verifier derives the public root and typed subpaths from the package export map. It checks independent reports (`etc/<package>.api.md` and `etc/<package>.subpath.<entrypoint>.api.md`) using a single API Extractor compiler state per package. CSS and metadata are not declaration entrypoints. Unsupported or ambiguous export conditions fail closed. A removed or renamed entrypoint leaves an obsolete report that fails verification until explicitly reviewed and removed; report additions, edits and removals select the existing packed evidence for the owning package. Generate candidate baselines only after building the actual package with `pnpm verify:api:update --packages <package>`; review the complete diff and remove obsolete reports deliberately. Never update baselines in validation. Separate reports retain entrypoint identity without creating a synthetic public barrel; some declarations appear in multiple reports by design. In initial full CI measurement, all 315 entrypoints were extracted in approximately 8.5 seconds summed across the sequential packed invocation (versus 2.8 seconds for the earlier Core/Web-expanded, otherwise root-only invocation on another runner). The subsequent accepted-report packed run measured approximately 4.2 seconds for all 315 entrypoints. These are indicative measurements, not a controlled benchmark; the shared compiler state avoids recompiling for each entrypoint.

Targeted packed-package validation receives `VF_PACKAGE_SCOPE` from the semantic plan. `tooling/verify/package-artifacts.mjs` derives the selected package's internal dependency closure from the canonical package model, builds/packs that closure, and executes package/API/publint/ATTW/installed-consumer evidence. Scheduled/release explicitly use --all-public to validate the full public package set independently of inherited scope.

## Local use

`pnpm impact:plan` computes the local plan from committed branch changes relative to `origin/main`/`main`, tracked working-tree changes, staged changes, and untracked files.

`pnpm check:changed` emits that same plan and delegates generic affected lint/typecheck/test/build execution to Nx. It is the fast local affected path; it does not pretend to execute every specialized semantic evidence class.

`pnpm validate:full` is the explicit broad/manual local safety-net command for repository checks, release intent, packed packages, docs, and the complete discovered browser-port × Chromium/Firefox/WebKit matrix, plus the full documentation browser suite on the same three engines. Scheduled and release assurance execute that documentation suite after the existing broad build and retain its browser evidence without publishing Pages. The documentation runner's `all` mode deliberately clears inherited exact-file filters and requires a fresh server; focused single-engine runs retain their normal selection. `pnpm test:browser:all-ports` derives ports from the package model rather than maintaining another port list. Local Playwright browser runtimes must already be available.

CI stores the semantic plan and a consolidated validation summary as reviewable evidence. The report exists so selectors, semantic fan-out, relevant skips and execution outcomes can be inspected rather than hidden in workflow path filters.

### Scoped execution prerequisites

Browser preparation derives Nx build roots from the selected browser ports, retaining Core, Web and Icons as shared fixture prerequisites. Nx owns build ordering and dependency closure; docs and unrelated framework build roots are not selected. The prepared artifact remains tied to the exact revision. Retention safeguards are selected by their maintenance owner or broad validation; broad validation executes them once through the full repository-tooling target, not a second standalone command. Unknown changes remain fail-closed and scheduled/release broad safety nets remain intact.

### Accumulated main validation and documentation test ownership

Main resolves the nearest strict first-parent ancestor with successful completed Main Validation, not the previous push SHA. Failed, canceled, divergent, and current-revision runs are not baselines. If retained history is unavailable or the API cannot establish a baseline, Main deliberately runs broad recovery. PR validation does not need Actions-history access. GitHub PR CI resolves the actual first parent of the checked-out two-parent synthetic merge, requiring its second parent to equal the event PR head and the event base to be an ancestor of that actual target. A stale event base therefore cannot select already-merged independent changes; unverifiable lineage fails closed. The exact resolved base is recorded in the plan and consumed by both affected Nx and PR changeset status. Main retains its separate successful-ancestor policy and existing release-intent behavior; final protection gates are unchanged.

Isolated documentation test edits do not change deployable output. Source-only test edits (including feature-local Vitest files) select docs lint/build and the changed Vitest files but omit browser execution; browser-spec edits select only the changed specs, discovered by the docs Playwright test directory, and omit unrelated docs unit execution. The plan's `docsSourceTestFiles` is null for full unit evidence, an empty array for no unit evidence in an isolated browser-only change, or a nonempty list of existing documentation test files. Keep the existing docs build for generated artifacts and package prerequisites, except for the explicitly audited build-independent source leaves in `classify.mjs`: pure configuration normalization/state, source tokenization, measurement geometry/routing and inspection state. Those five test files use source modules and installed external dependencies only; retain lint and exact Vitest execution without generating site or workspace package artifacts. `docsBuildRequired` is false only for isolated existing admitted source-only tests with no documentation browser or deploy requirement (or when no docs evidence is needed). Unknown/new tests, artifact-dependent tests, deletions, runtime/helper changes and broad modes retain the build. If an admitted test acquires an artifact dependency, revise its admission; a missing prerequisite fails execution rather than skipping evidence. The workflow defaults to build on a missing selector. Missing/deleted files and non-leaf changes retain the full docs unit suite. Independent, graph-owned product browser specifications and existing repository tooling leaf tests may be changed together with these documentation leaf tests: retain the same product component/port selection and exact spec collection, select only the changed documentation browser specs and tooling evidence, and do not create a Pages promotion artifact. Existing tooling leaf tests may also compose with isolated product browser specs without widening the component evidence lane. A missing/deleted spec recovers to complete selected suites. Mixed runtime, shared-helper, configuration, unknown, and broad changes retain full applicable evidence. The plan and validation summary report the selection. No product behavior or human acceptance gate is removed.

For changes confined to the private React Developer Studio runtime, the independently built Native-only guide suite is omitted; React and mixed-framework browser evidence, docs build/verification and publication eligibility remain. Finer recipe/owner scoping requires proven consumer closure; shared CSS, compiler, metadata, other runtime inputs and uncertain paths retain the full suite.

Pure generated documentation artifact assertions execute in the existing build verifier rather than starting Playwright. Browser evidence remains responsible for actual rendering, hydration, navigation, interaction, focus and measurement. Use the existing commands for focused local development:

- `pnpm exec vitest run --project docs apps/docs/test/source/react-guide-policy.test.mjs` — source policy evidence.
- `pnpm build:docs` — compile and verify documentation artifacts.
- `VF_DOCS_BROWSER_FILES='["apps/docs/test/browser/playground-measurement.spec.mjs"]' node apps/docs/run-browser.mjs chromium` — exact documentation browser suite.
- `VF_DOCS_VISUAL_REVIEW=1 VF_DOCS_BROWSER_FILES='["apps/docs/test/browser/playground-measurement.spec.mjs"]' node apps/docs/run-browser.mjs chromium` — same assertions with full measurement success captures.
- `VF_COMPONENT_PORT=react VF_COMPONENTS=button pnpm test:browser` — actual owner/port browser evidence.
- `pnpm verify:impact` — validate semantic selection policy; `pnpm validate:full` — explicit broad safety net.

These examples assume a prepared workspace and POSIX environment-variable syntax; they use the existing Nx/Vitest/Playwright infrastructure rather than an additional runner.

### Shared dependency setup and ordered Pages promotion

Validation workflows use one local composite action to restore the exact OS/architecture/Node/lockfile-keyed pnpm download store, then perform an isolated frozen, script-disabled install. No node_modules or Nx cache is transferred. Cache misses remain valid and package integrity remains checked by pnpm. This reduces repeated downloads, not the requirement for isolated installation.

Pages probes the triggering successful Main run for an exact docs artifact. Only artifact-bearing runs enter the deployment queue. A repository-wide deployment concurrency group serializes deployment jobs without interrupting active promotion. After environment admission, automatic promotion re-resolves the newest successful artifact-bearing ancestor of current main; test-only successful runs are ignored and manual stale requests are rejected. Missing or incomplete history, invalid lineage, known expired artifact, or digest mismatch fails closed. The trusted workflow-revision checkout contains only the promotion module and Node version; validated output is downloaded, never rebuilt. Explicit rollback remains a separately authorized procedure.

Documentation spec selection is enforced by the actual Playwright configuration `testMatch`, not positional arguments. A collection-level `--list` regression check ensures that the chosen file is the only collected spec. Prior PR #1639 proved job-level skips but its browser log revealed all five docs specs still ran despite the reported filter; do not count file-level savings until actual collected/executed files confirm it.

### Unit-test and maintenance ownership; explicit main recovery

Package-local `.test.mjs` files discovered by the existing Vitest package convention do not select product browser, documentation, private preview or deployment solely because the package is a docs dependency. Existing isolated package test leaves (optionally mixed with existing tooling test leaves) select `packageTestFiles`, an owner-to-file map, and run only owning packages' lint/typecheck/build plus the specified Vitest files. Nx still owns dependency builds, including existing typecheck prerequisites; Vitest owns file execution. Deletions, shared SSR contracts, mixed product/docs/runtime changes, unknown ownership, missing project targets and broad recovery keep generic or existing specialized validation. Runtime changes, helper/config changes and unknown paths retain normal conservative fanout. Global structure, architecture, package-boundary, testing-structure, package-contract, workflow and impact sentinels remain. Configuration formatting, environment compatibility and reporting self-tests select their actual inputs or broad recovery; the tooling selection retains maintenance regression evidence without unrelated CI test files. Broad and scheduled/release checks retain all safeguards.

Main supports an explicitly broad manual run on main only. The cumulative baseline epoch requires a successful ancestor whose Main workflow contains the current epoch marker; earlier successes cannot inherit the previous-push coverage gap. Both successful push and manual recovery runs can establish a baseline. Pages must prove an absent artifact was deliberately skipped using the exact Main Pages job outcome or named upload step. Unknown or deleted artifacts fail closed rather than promoting older output. A manual recovery run recreates current exact-main evidence without weakening publication or protected-environment admission.

Isolated known owner `test/browser/tests/**/*.spec.mjs` edits retain affected Nx lint (the product lint checks browser source), repository structure/contracts, scoped fixture preparation and real-browser evidence. Product Vitest discovers support/capability unit tests and conformance TypeScript includes only public API type fixtures, neither consumes these Playwright spec files. Do not rerun generic conformance unit/typecheck and all-port build prerequisites solely for those browser specs. Mixed changes, fixture/helper edits, contract/runtime inputs, unknown ownership, package/owned-unit impact and explicit broad safety nets retain existing generic tasks. The gate still requires both the selected lint and browser jobs; a missing selector defaults to generic execution.


Browser-only shared CSS evidence helpers use the same bounded reference discovery as native-control registrations. A qualified spec contributes only its supported port; a fixture or unqualified spec contributes all supported ports. Mixed/unknown/unresolved references broaden conservatively.

External action pin verification scans every workflow YAML and local action manifest, not a fixed list of existing files. The repository's block-mapping `uses:` and `- uses:` forms must contain a literal local path or external full commit SHA. Unsupported scalar styles in these forms fail closed. This is a bounded repository lint check, not a full YAML parser or a substitute for GitHub workflow validation; retain block-style workflow/action definitions.

### Evidence ownership in broad assurance

Local `check` and targeted CI consume the same `verify:contracts` command. Package contracts validate the Product Graph before inspecting package projections. Broad Nx tests own the Changesets regression suite; broad release-intent steps check the actual repository state without repeating that suite. Focused release-only validation retains the regression suite. Docs lint owns `tooling/docs` as well as `apps/docs`; generic tooling lint excludes that directory. Broad package verification explicitly uses `--all-public`, and the all-port browser runner clears inherited component and exact-spec filters and refuses a pre-existing fixture server.

### Tooling evidence selection

PR/Main targeted assurance runs repository tooling tests exactly once in the repository-contract lane. The impact sentinel is retained; independent docs, release, retention and promotion regressions are selected there. Existing isolated tooling test files select their own evidence without triggering product or deployment jobs. Tooling source/helper changes use the full tooling project conservatively; deleted evidence and unknown changes normally retain broad assurance. The bounded exception is a change set containing only direct `tooling/docs/*.test.mjs` leaves, with at least one missing/deleted leaf: run the entire remaining tooling project and docs-tooling lint, plus repository contracts, without selecting application, product browser, package or deployment lanes. Mixed changes, other missing tooling tests and explicit broad tiers retain broad assurance. This is an owner-local retirement recovery, not an exact-file filter of deleted evidence. Targeted generic Nx component tasks exclude repository tooling because the contract lane owns it. Broad Nx executes the complete tooling project once.

Scheduled and release callers delegate to one `_broad-validation.yml` executor. The mode controls the explicit broad tier and release-specific checks, not product selection. Changes to that shared executor are known repository-wide infrastructure impact. Local full assurance retains its existing explicit command.

Impact classification tests use the existing injected discovery view to share one read-only repository snapshot per suite; a real default-path classification and synthetic independent fixtures remain. Test selection and validation summaries use `toolingTestFiles` as the executable evidence source. The obsolete retention/reporting boolean selectors are removed because they no longer correspond to independent CI jobs and can disagree with actual broad tooling selection.

### Bounded PR history preparation

The topology router starts ordinary PR candidates with depth two. It proves the exact checked-out two-parent synthetic commit, current event base as first parent and event PR head as second parent, available parent trees, and the exact merge base. If the probe fails, a second exact-SHA checkout restores full history before canonical planning. The admission runner uses this bounded checkout only for independently classified existing README or audited JavaScript-test leaves; other evidence scopes, merge groups, and Main retain full history. Both planning and admission still resolve exact lineage independently and compare evidence; stale event bases are never treated as a successful bounded probe. No credential persistence or fetch of a moving branch is introduced.

### Co-located independent-leaf admission

Ordinary PRs classified as independently modified root README or audited JavaScript test leaves execute canonical planning, the same pinned frozen workspace preparation and selected evidence, independent policy recomputation and receipt issuance in the routing runner. The stable required pr-admission job downloads the exact current-attempt receipt by immutable artifact ID, checks its candidate, run, attempt, and distinct plan/summary IDs, and rechecks the live PR head, target ref and current target base without checking out source or initializing Node. Any missing/failed route or receipt, stale head/base, or inconsistent producer outcome blocks. Conservative scopes and merge-group candidates retain the full existing gate path; no additional required context or protection change is introduced. Main still independently verifies exact admitted evidence and successful required gate status before any reuse.

### Independent component source-unit witnesses

Git-proven modifications to existing Product Graph-owned component `test/unit/*.test.mjs` leaves may select source-only product Vitest evidence when the actual compiler/project/Vitest declaration still matches the audited source-unit contract and imports resolve only to Vitest, Node assert, and import-free owner-local shared TypeScript source. No per-component list is maintained. The applied scope retains repository contracts and changed-file Prettier and ESLint, executes each exact selected Vitest file, and records required component evidence in the same receipt. New, deleted, mixed, unproven, runtime, helper, unknown dependency or altered project/configuration changes retain conventional evidence, including applicable browser and Nx closure. Main independently executes this profile; no new receipt-reuse permission is introduced. The bounded lexical check is a conservative eligibility probe, not a generic import graph or security parser.
