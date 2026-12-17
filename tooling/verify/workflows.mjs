import { readFile } from 'node:fs/promises';
import { verifyWorkflowActionRefs } from './workflow-action-refs.mjs';
import { verifyPrAdmissionWorkflow } from './pr-admission-workflow.mjs';

const files = {
  pr: '.github/workflows/ci.yml',
  main: '.github/workflows/main.yml',
  targeted: '.github/workflows/_targeted-validation.yml',
  scoped: '.github/actions/scoped-evidence/action.yml',
  browser: '.github/workflows/_browser-validation.yml',
  broad: '.github/workflows/_broad-validation.yml',
  scheduled: '.github/workflows/scheduled.yml',
  release: '.github/workflows/release.yml',
  docs: '.github/workflows/docs-pages.yml',
  pagesPromotion: 'tooling/ci/pages-promotion.mjs',
  dependencies: '.github/actions/validation-dependencies/action.yml',
  retention: '.github/workflows/actions-retention.yml',
  retentionExecutor: 'tooling/ci/retention-cleanup.mjs',
  impact: 'tooling/impact/plan.mjs',
  impactClassify: 'tooling/impact/classify.mjs',
  impactHelpers: 'tooling/impact/helpers.mjs',
};

const sources = Object.fromEntries(await Promise.all(
  Object.entries(files).map(async ([key, file]) => [key, await readFile(file, 'utf8')]),
));

const targetedEvidence = sources.targeted + '\n' + sources.scoped;

function requireText(source, text, message) {
  if (!source.includes(text)) throw new Error(`workflow contract: ${message}`);
}

function forbidText(source, text, message) {
  if (source.includes(text)) throw new Error(`workflow contract: ${message}`);
}

function requireReadOnlyContents(source, label) {
  requireText(source, 'contents: read', `${label} must have read-only repository contents access`);
  forbidText(source, 'contents: write', `${label} must not mutate repository contents`);
}

// Check every workflow and local action manifest, including new files.
await verifyWorkflowActionRefs();

for (const label of ['pr', 'main', 'targeted', 'browser', 'broad', 'scheduled', 'release']) {
  requireReadOnlyContents(sources[label], label);
  forbidText(sources[label], 'npm ci', `${label} must not use the retired npm workspace install path`);
  forbidText(sources[label], 'git push', `${label} validation must not mutate source refs`);
  for (const publishCommand of ['changeset publish', 'npm publish', 'pnpm publish']) {
    forbidText(sources[label], publishCommand, `${label} must not publish packages during the private rebuild`);
  }
  forbidText(sources[label], 'paths-ignore:', `${label} must not encode duplicate path-selection truth in workflow YAML`);
}

for (const label of ['targeted', 'browser', 'broad']) {
  requireText(label === 'targeted' ? targetedEvidence : sources[label], 'uses: ./.github/actions/validation-dependencies', `${label} must use the shared locked dependency setup`);
  forbidText(sources[label], 'pnpm install --frozen-lockfile', `${label} must not duplicate dependency installation policy`);
}
requireText(sources.dependencies, 'pnpm install --frozen-lockfile --ignore-scripts', 'shared setup must retain isolated frozen installs');
requireText(sources.dependencies, 'pnpm store path', 'cache the actual pnpm store, not node_modules');
requireText(sources.dependencies, "hashFiles('.node-version', 'package.json', 'pnpm-lock.yaml')", 'dependency cache must be tied to exact locked toolchain');
for (const label of ['targeted', 'broad']) {
  requireText(label === 'targeted' ? targetedEvidence : sources[label], 'tooling/impact/plan.mjs', `${label} must use the shared semantic-impact model`);
}

requireText(sources.pr, 'pull_request:', 'PR validation must run for pull requests');
forbidText(sources.pr, '\n  push:', 'PR validation must not double as push validation');
requireText(sources.pr, 'uses: ./.github/workflows/_targeted-validation.yml', 'PR validation must delegate shared execution to the reusable targeted workflow');
requireText(sources.pr, 'merge_group:', 'merge queue must execute the same admission contexts');
requireText(sources.pr, "format('merge-group-{0}', github.sha)", 'queue candidates must not cancel unrelated groups');
requireText(sources.pr, "format('pr-validation-{0}', github.event.pull_request.number)", 'independent PRs must not cancel one another');
requireText(sources.pr, "mode: ${{ github.event_name == 'merge_group' && 'merge-group' || 'pr' }}", 'PR and queue validation must use distinct impact modes');
requireText(sources.pr, 'github.event.pull_request.base.sha', 'PR validation must provide a base SHA');
requireText(sources.pr, 'github.sha', 'PR validation must provide a head SHA');
// Single admission verifies policy, selected evidence and candidate identity.
// Only pr-admission remains required; legacy status jobs are forbidden.
verifyPrAdmissionWorkflow(sources.pr);
requireText(sources.targeted, 'uses: ./.github/actions/scoped-evidence', 'parallel plan must share local evidence action');
requireText(sources.scoped, "if: inputs.require_local == 'true'", 'local action must enforce routing eligibility');
requireText(sources.scoped, 'run: test "$LOCAL_SCOPE" = true', 'local action must reject independent broad plan');
requireText(sources.scoped, "inputs.reuse_admitted_evidence != 'true'", 'composite string boolean must not suppress independent evidence');
requireText(targetedEvidence, 'summary_artifact_id: ${{ steps.upload-summary.outputs.artifact-id }}', 'parallel admission must consume the immutable summary artifact');
requireText(targetedEvidence, 'value: ${{ steps.upload-colocated-summary.outputs.artifact-id }}', 'runner-local admission must consume the immutable summary artifact');
requireText(targetedEvidence, 'value: ${{ jobs.plan.outputs.summary_artifact_id || jobs.selected-evidence.outputs.summary_artifact_id }}', 'admission must consume the producing summary ID');
requireText(targetedEvidence, "if: always() && !(needs.plan.result == 'success' && needs.plan.outputs.summary_colocated == 'true' && needs.plan.outputs.summary_artifact_id != '')", 'parallel summary can be skipped only after successful runner-local summary upload');
requireText(targetedEvidence, "VF_RESULT_REPOSITORY: ${{ steps.repository-result.outputs.result || 'failure' }}", 'runner-local repository proof must fail closed');
requireText(targetedEvidence, "steps.compiler-result.outputs.result || 'failure'", 'runner-local compiler proof must fail closed');
requireText(targetedEvidence, "steps.package-result.outputs.result || 'failure'", 'runner-local package proof must fail closed');
requireText(targetedEvidence, "steps.docs-result.outputs.result || 'failure'", 'runner-local documentation proof must fail closed');

requireText(sources.main, 'push:', 'Main validation must run on push');
requireText(sources.main, 'branches: [main]', 'Main validation must target the main branch');
requireText(sources.main, 'uses: ./.github/workflows/_targeted-validation.yml', 'Main validation must delegate shared execution to the reusable targeted workflow');
requireText(sources.main, 'mode: main', 'Main validation must request impact-scoped main mode');
requireText(sources.main, 'node tooling/impact/main-baseline.mjs', 'Main must resolve an actually successful ancestor');
requireText(sources.main, 'needs.baseline.outputs.base_sha', 'Main must use the last successful ancestor, not the previous push');
requireText(sources.main, 'force_broad:', 'Missing main evidence must recover through broad validation');
forbidText(sources.main, 'base_sha: ${{ github.event.before }}', 'A canceled or failed push must not become the validation baseline');
requireText(sources.main, 'github.sha', 'Main validation must tie evidence to the validated commit');
requireText(sources.main, 'name: main-integration', 'Main must have independent integration admission');
requireText(sources.main, 'tooling/validation/main-reuse.mjs', 'Main must resolve exact reusable admission evidence');
requireText(sources.main, 'reuse_admitted_evidence:', 'Main must pass verified reuse decision to its executor');
requireText(sources.main, 'workflow_dispatch:', 'Main must support explicit broad recovery');
requireText(sources.main, "if: github.ref == 'refs/heads/main'", 'manual recovery is restricted to main');
requireText(sources.main, "VF_MAIN_BASELINE_EPOCH: '3'", 'cumulative main assurance must not inherit pre-epoch success');

requireText(targetedEvidence, 'workflow_call:', 'shared targeted validation must be reusable from PR/Main wrappers');
requireText(targetedEvidence, "steps.plan.outputs.config_formatting_required == 'true'", 'format checks must follow config ownership');
requireText(targetedEvidence, "steps.plan.outputs.compatibility_required == 'true'", 'compatibility check follows environment metadata inputs');
requireText(targetedEvidence, 'pnpm format:configs:check', 'targeted PR/Main validation must reject configuration-format drift before merge');
requireText(targetedEvidence, 'run: pnpm verify:contracts', 'targeted validation must retain shared repository invariants');
requireText(targetedEvidence, "VF_RESULT_REPOSITORY: ${{ needs.plan.outputs.repository_result || 'failure' }}", 'co-located repository result must fail closed');
requireText(targetedEvidence, "needs.plan.outputs.compiler_result || 'failure'", 'co-located compiler result must fail closed');
requireText(targetedEvidence, "needs.plan.outputs.docs_result || 'failure'", 'co-located docs result must fail closed');
requireText(targetedEvidence, 'components:', 'targeted validation must isolate component validation');
requireText(targetedEvidence, "needs.plan.outputs.components_required == 'true'", 'component execution must require a semantic impact selector');
requireText(targetedEvidence, 'pages:', 'targeted validation must have a distinct Reference Pages lane');
requireText(targetedEvidence, 'docs-shards:', 'full documentation browser coverage must execute against a shared immutable build');
requireText(targetedEvidence, 'artifact-ids: ${{ needs.pages.outputs.fixture_id }}', 'documentation shards must consume the exact fixture artifact');
requireText(targetedEvidence, 'artifact-ids: ${{ needs.pages.outputs.package_fixture_id }}', 'source-level documentation fixtures must consume exact built package prerequisites');
requireText(targetedEvidence, 'artifact-ids: ${{ needs.pages.outputs.inventory_id }}', 'documentation evidence must retain exact collection inventory');
requireText(targetedEvidence, 'VF_RESULT_DOCS_SHARDS: ${{ needs.docs-shards.result }}', 'documentation admission must require all selected shards');
requireText(targetedEvidence, "needs.plan.outputs.docs_required == 'true'", 'Pages execution must require a docs impact selector');
requireText(targetedEvidence, "needs.plan.outputs.docs_browser_required == 'true'", 'Documentation browser execution must follow selected evidence');
requireText(targetedEvidence, 'VF_DOCS_BROWSER_FILES: ${{ needs.plan.outputs.docs_browser_files }}', 'Documentation runner must consume the planned test-file scope');
requireText(targetedEvidence, "needs.plan.outputs.docs_deploy_required == 'true'", 'Test-only docs changes must not produce a deployment artifact');
requireText(targetedEvidence, 'pnpm exec nx run-many -t lint,test,build --projects=docs', 'Full Pages evidence must run lint/unit/build in one Nx graph');
requireText(targetedEvidence, "needs.plan.outputs.docs_source_test_files == 'null'", 'Full documentation unit evidence must follow the broad scope sentinel');
requireText(targetedEvidence, 'pnpm exec nx run-many -t lint,build --projects=docs', 'Focused documentation evidence retains lint and build when required');
requireText(targetedEvidence, "needs.plan.outputs.docs_build_required != 'false'", 'Missing or non-false build selector retains the build');
requireText(targetedEvidence, "needs.plan.outputs.docs_build_required == 'false'", 'Only explicit build-independent evidence may skip the build');
requireText(targetedEvidence, 'pnpm exec nx run docs:lint', 'Build-independent evidence retains docs lint');
requireText(targetedEvidence, 'VF_DOCS_SOURCE_TEST_FILES: ${{ needs.plan.outputs.docs_source_test_files }}', 'Focused documentation unit evidence must consume the planned scope');
requireText(targetedEvidence, 'pnpm exec vitest run --project docs "${files[@]}"', 'Focused documentation unit evidence must run the selected Vitest files');
forbidText(targetedEvidence, 'run: pnpm build:docs', 'Pages lane must not repeat its documentation build');
requireText(targetedEvidence, "needs.plan.outputs.ssr_only_packages != 'null'", 'isolated SSR evidence must select its explicit executor');
requireText(targetedEvidence, "needs.plan.outputs.ssr_only_packages == 'null'", 'generic affected execution must not duplicate isolated SSR evidence');
requireText(targetedEvidence, 'VF_SSR_PACKAGES: ${{ needs.plan.outputs.ssr_only_packages }}', 'SSR executor must consume the planned package scope');
requireText(targetedEvidence, 'nx run-many -t lint,typecheck,test,build --projects="product-conformance,$projects" --skip-nx-cache', 'SSR helper evidence must execute consumer projects and conformance without stale cache reuse');
requireText(targetedEvidence, "steps.plan.outputs.composite_formatting_required == 'true'", 'composite formatting must follow its semantic owner');
requireText(targetedEvidence, 'pnpm format:l5:check', 'selected composite-widget formatting must be checked');
forbidText(targetedEvidence, 'pnpm lint:l5', 'product lint must run through Nx, not a second L5 lint pass');
requireText(targetedEvidence, 'nx run-many -t lint,typecheck,test,build --exclude=docs', 'repository-wide impact must execute broad non-Pages validation');
requireText(targetedEvidence, "needs.plan.outputs.repository_wide == 'true'", 'repository-wide evidence must not degrade to Nx affected');
requireText(targetedEvidence, 'nx affected -t lint,typecheck,test,build --exclude=docs,repository-tooling', 'component affected execution must exclude independently owned Pages and tooling evidence');
requireText(targetedEvidence, "steps.plan.outputs.type_only_projects != 'null'", 'type-only evidence must execute the explicit compiler lane');
requireText(targetedEvidence, "needs.plan.outputs.type_only_projects == 'null'", 'generic affected execution must not duplicate type-only evidence');
requireText(targetedEvidence, 'VF_TYPE_PROJECTS: ${{ steps.plan.outputs.type_only_projects }}', 'type-only executor must consume the planned project scope');
requireText(targetedEvidence, 'pnpm exec nx run-many -t lint,typecheck --projects="$projects" --skip-nx-cache', 'type witnesses must execute real owning compilers and their build prerequisites');
requireText(targetedEvidence, "needs.plan.outputs.package_test_files == 'null'", 'generic affected execution must not duplicate isolated package evidence');
requireText(targetedEvidence, 'VF_PACKAGE_TEST_FILES: ${{ steps.plan.outputs.package_test_files }}', 'isolated package executor must consume the planned test scope');
requireText(sources.scoped, 'VF_PRODUCT_UNIT_TEST_FILES: ${{ steps.plan.outputs.product_unit_test_files }}', 'product unit executor must consume its selected source leaves');
requireText(sources.scoped, 'pnpm exec vitest run --project product "${files[@]}"', 'source-only product unit selection must execute real Vitest');
requireText(sources.scoped, 'pnpm exec prettier --check "${files[@]}"', 'source-only product unit selection must retain changed-file formatting');
requireText(sources.targeted, "needs.plan.outputs.product_unit_test_files == 'null'", 'generic affected execution must not duplicate source-only unit evidence');
requireText(sources.targeted, 'needs.plan.outputs.product_unit_result', 'Main summary must consume actual source-only unit evidence');
requireText(targetedEvidence, 'value: ${{ steps.package-result.outputs.result }}', 'colocated package evidence must expose explicit completion');
requireText(targetedEvidence, "needs.plan.outputs.package_result || 'failure'", 'missing colocated package evidence must fail closed');
requireText(targetedEvidence, 'value: ${{ steps.package-environment.outputs.identity }}', 'colocated package evidence must retain actual producer environment');
requireText(targetedEvidence, 'pnpm exec nx run-many -t lint,typecheck,build --projects="$projects"', 'unproven package test leaves retain owning package prerequisites');
requireText(targetedEvidence, 'VF_INDEPENDENT_LEAF_PROFILE: ${{ steps.plan.outputs.independent_leaf_profile }}', 'independent evidence must use the exact planned profile');
requireText(targetedEvidence, 'pnpm exec eslint "${changed_tests[@]}" --max-warnings=0', 'independent JavaScript leaves must lint selected tests');
requireText(targetedEvidence, 'pnpm exec nx run-many -t build --projects="$builds"', 'independent tests must build declared prerequisites');
requireText(targetedEvidence, 'No tooling regression selected; repository contracts passed.', 'empty tooling evidence must be deliberate and reported');
requireText(targetedEvidence, 'pnpm exec vitest run --project "$owner" "${files[@]}"', 'isolated package tests must execute selected files');
requireText(targetedEvidence, "needs.plan.outputs.component_lint_only == 'true'", 'browser-spec-only lint must follow its explicit impact selector');
requireText(targetedEvidence, "needs.plan.outputs.component_lint_only != 'true'", 'generic component tasks must not duplicate browser-spec-only execution');
requireText(targetedEvidence, 'nx affected -t lint --exclude=docs,repository-tooling', 'browser-spec-only changes retain product lint without duplicate tooling lint');
requireText(targetedEvidence, 'VF_RESULT_REPOSITORY:', 'shared repository evidence must have an independent status');
requireText(targetedEvidence, 'VF_RESULT_COMPONENTS:', 'component evidence must have an independent status');
requireText(targetedEvidence, 'run: pnpm verify:contracts', 'targeted validation must consume the shared repository contract command');
requireText(targetedEvidence, 'run: pnpm changeset:status', 'release intent must retain current Changesets validation');
forbidText(targetedEvidence, 'run: pnpm verify:release', 'release intent must not duplicate tooling-owned regression tests');
requireText(targetedEvidence, 'pnpm verify:compatibility', 'repository contracts must enforce compatibility metadata alignment');
requireText(targetedEvidence, 'VF_TOOLING_TEST_FILES:', 'targeted tooling execution must consume selected evidence');
requireText(targetedEvidence, 'pnpm exec nx run repository-tooling:test', 'tooling source changes must retain complete tooling evidence');
requireText(targetedEvidence, 'pnpm exec vitest run --project repository-tooling', 'isolated test changes must run selected Vitest evidence');
forbidText(targetedEvidence, 'run: pnpm verify:impact', 'impact sentinel must not duplicate selected tooling evidence');
forbidText(targetedEvidence, 'run: pnpm verify:validation', 'reporting tests must not duplicate selected tooling evidence');
requireText(targetedEvidence, 'package_artifact_packages', 'packed package selection must come from the semantic plan');
requireText(targetedEvidence, 'VF_PACKAGE_SCOPE', 'targeted packed-package verification must consume the planned package roots');
requireText(targetedEvidence, 'browser_scopes', 'targeted browser selection must include component-aware scopes');
requireText(targetedEvidence, 'uses: ./.github/workflows/_browser-validation.yml', 'targeted browser evidence must use shared prerequisite-aware execution');
requireText(targetedEvidence, 'scopes_json: ${{ needs.plan.outputs.browser_scopes }}', 'targeted browser execution must consume component-aware semantic scopes');
requireText(targetedEvidence, 'playwright_project: chromium', 'PR/Main browser evidence must remain Chromium-targeted');
requireText(targetedEvidence, 'validation-metrics-', 'targeted validation must collect executor timing metrics where available');
requireText(targetedEvidence, '--metrics-dir test-results/validation-metrics', 'targeted summaries must retain prerequisite/browser timing data');
requireText(targetedEvidence, 'tooling/validation/summarize.mjs', 'targeted validation must emit an execution/evidence summary');
requireText(targetedEvidence, 'validation-summary-', 'targeted validation must retain the evidence summary as an artifact');
requireText(targetedEvidence, 'vyrnforge-docs-next-${{ inputs.head_sha }}-attempt-${{ github.run_attempt }}', 'Main-targeted docs must retain exact-head and producer-attempt artifact lineage');

requireText(sources.browser, 'workflow_call:', 'browser execution must be a reusable evidence executor');
requireText(sources.browser, 'fromJSON(inputs.scopes_json)', 'browser executor must consume planned component × port scopes');
requireText(sources.browser, 'VF_COMPONENT_PORT', 'browser executor must retain per-port isolation');
requireText(sources.browser, 'VF_COMPONENTS', 'browser executor must pass selected components to Playwright/fixture preparation');
requireText(sources.browser, 'VF_COMPONENT_SPEC_FILES: ${{ toJSON(matrix.scope.files) }}', 'browser executor must pass exact planned files to Playwright without shell argument forwarding');
requireText(sources.browser, 'uses: actions/cache@', 'browser prerequisite reuse must use the maintained cache action');
requireText(sources.browser, '.cache/ms-playwright', 'browser binaries must use an explicit reusable cache path');
requireText(sources.browser, 'browser-build-${{ inputs.revision }}-', 'shared browser build artifacts must be tied to the exact validated revision');
requireText(sources.browser, 'build_artifact_id: ${{ steps.upload-build.outputs.artifact-id }}', 'browser build producer must expose the immutable artifact ID');
requireText(sources.browser, 'artifact-ids: ${{ needs.prepare.outputs.build_artifact_id }}', 'browser lanes must download the exact producer artifact');
requireText(targetedEvidence, 'value: ${{ steps.upload-plan.outputs.artifact-id }}', 'semantic plan producer must expose the immutable artifact ID');
requireText(targetedEvidence, 'artifact-ids: ${{ needs.plan.outputs.plan_artifact_id }}', 'selected evidence must consume the exact producer plan');
requireText(targetedEvidence, 'pattern: validation-metrics-*-${{ inputs.artifact_suffix }}-attempt-${{ github.run_attempt }}', 'timing metrics must not merge different attempts');
requireText(sources.browser, 'pnpm exec playwright install ${{ inputs.browsers }}', 'widest selected browser binaries must be prepared once');
requireText(sources.browser, 'pnpm exec playwright install-deps ${{ inputs.browsers }}', 'isolated runners must still provision required OS browser dependencies');
// The cache is an optimization; the exact build artifact and locked browser execution remain mandatory.
const browserProducer = sources.browser.slice(0, sources.browser.indexOf('  browser:\n'));
requireText(browserProducer, 'lookup-only: true', 'browser build-only preparation must avoid downloading an existing browser runtime');
requireText(browserProducer, "if: steps.browser-cache.outputs.cache-hit != 'true'", 'cold browser preparation must still provision exact locked binaries');
const browserConsumer = sources.browser.slice(sources.browser.indexOf('  browser:\n'));
forbidText(browserConsumer, 'lookup-only: true', 'browser consumers must restore actual browser binaries, not just locate them');
for (const [label, profile, engines] of [['targeted', 'chromium', 'chromium'], ['broad', 'cross', 'chromium firefox webkit']]) {
  const source = sources[label];
  requireText(source, 'id: docs-browser-cache', label + ' documentation must reuse the locked browser runtime');
  requireText(source, "key: vyrnforge-playwright-ubuntu24-${{ runner.os }}-${{ hashFiles('pnpm-lock.yaml') }}-" + profile, label + ' documentation must share the matching browser cache identity');
  requireText(source, "steps.docs-browser-cache.outputs.cache-hit != 'true'", label + ' documentation must provision binaries on cache miss');
  requireText(source, 'pnpm exec playwright install ' + engines, label + ' documentation must provision the complete selected browser set');
  requireText(source, 'pnpm exec playwright install-deps ' + engines, label + ' documentation must provision OS dependencies even on a warm cache');
  requireText(source, "VF_PLAYWRIGHT_READY: '1'", label + ' documentation must not repeat successful provisioning');
  requireText(source, 'PLAYWRIGHT_BROWSERS_PATH: .cache/ms-playwright', label + ' documentation must launch the prepared browser runtime');
}
requireText(browserConsumer, 'uses: actions/cache/restore@', 'browser consumers must restore only, avoiding competing cache publication');
requireText(browserConsumer, "if: steps.browser-cache.outputs.cache-hit != 'true'", 'browser runtime recovery must be conditional on cache miss');
requireText(browserConsumer, 'pnpm exec playwright install ${{ inputs.browsers }}', 'cache miss must reinstall the locked selected engines');
requireText(browserConsumer, 'id: browser-runtime-recovery', 'runtime recovery must retain its own evidence');
requireText(browserConsumer, "name: 'browser-runtime-recovery'", 'runtime recovery cost must be reported');
forbidText(browserConsumer, 'fail-on-cache-miss: true', 'cache absence must not block exact locked browser provisioning');
forbidText(browserConsumer, 'continue-on-error:', 'browser provisioning and evidence must fail closed on real errors');
requireText(sources.browser, 'node tooling/testing/browser-build-projects.mjs', 'browser build roots must derive from selected ports');
requireText(sources.browser, 'pnpm exec nx run-many -t build --projects=', 'browser prerequisites must use the scoped Nx build graph');
forbidText(sources.browser, 'pnpm build\n', 'browser prerequisite preparation must not build the full workspace');
requireText(targetedEvidence, 'steps.plan.outputs.tooling_test_files', 'retention and promotion regressions must share the tooling selection');
requireText(sources.browser, 'package-build-outputs.tgz', 'parallel browser lanes must restore immutable package build outputs instead of sharing Nx local cache state');
requireText(sources.browser, 'tooling/testing/grouped-browser.mjs', 'small browser scopes must use one co-located build and runtime');
requireText(targetedEvidence, "grouped: ${{ needs.plan.outputs.browser_grouped == 'true' }}", 'grouping must consume the semantic execution policy');
forbidText(sources.browser, '.nx/cache', 'browser execution must not copy Nx local caches between machines');
requireText(sources.browser, 'validation-metrics-browser-prerequisites-', 'browser prerequisite timing must be retained');
requireText(sources.browser, 'validation-metrics-browser-${{ matrix.scope.port }}-', 'per-port browser timing must be retained');
requireText(sources.browser, 'browser-evidence-${{ matrix.scope.port }}-', 'each browser port must retain independent evidence artifacts');

requireText(sources.scheduled, 'schedule:', 'Scheduled assurance must have a schedule');
requireText(sources.scheduled, 'workflow_dispatch:', 'Scheduled assurance must support manual execution');
requireText(sources.scheduled, "'.github/workflows/_broad-validation.yml'", 'shared broad changes must trigger scheduled assurance on main');
requireText(sources.release, 'workflow_dispatch:', 'Release readiness must support manual execution');
requireText(sources.release, "- 'v*'", 'Release readiness must run for release tags');
for (const label of ['scheduled', 'release']) {
  requireText(sources[label], 'uses: ./.github/workflows/_broad-validation.yml', `${label} must use the single broad executor`);
  requireText(sources[label], `mode: ${label}`, `${label} must preserve its semantic tier`);
  forbidText(sources[label], 'pnpm ', `${label} must not duplicate executor commands`);
}
requireText(sources.broad, 'workflow_call:', 'Broad assurance must be reusable');
requireText(sources.broad, 'scheduled|release)', 'Broad executor must reject non-broad modes');
requireText(sources.broad, '--mode "$VF_BROAD_MODE" --files "" --head "$GITHUB_SHA"', 'Broad plan must record exact head and use exhaustive selection');
requireText(sources.broad, 'pnpm verify:packages --all-public', 'Broad assurance must retain exhaustive packed-package/API/consumer evidence');
requireText(sources.broad, "VF_RELEASE_CLEAN_BUILD: ${{ inputs.mode == 'release' }}", 'release must independently rebuild and freeze the packed consumer');
// Main reuse is limited to independent type witnesses and isolated package tests. The
// documentation lane always executes its own applicable build and browser evidence.
requireText(targetedEvidence, "if: needs.plan.outputs.docs_required == 'true' && needs.plan.outputs.docs_colocated != 'true'", 'build/browser/deploy documentation evidence must execute independently');
for (const selector of ['docs_required', 'package_artifacts_required', 'release_required', 'browser_required']) {
  forbidText(targetedEvidence, "needs.plan.outputs." + selector + " == 'true' && !inputs.reuse_admitted_evidence", 'compiler evidence reuse must not suppress independent ' + selector);
}
forbidText(sources.pr, '\n  ci-gate:', 'Retired compatibility gate must not return to PR admission');
requireText(sources.broad, 'uses: ./.github/workflows/_browser-validation.yml', 'Broad browser evidence must reuse shared prerequisites');
requireText(sources.broad, 'chromium firefox webkit', 'Broad assurance must retain all engines');
requireText(sources.broad, 'scopes_json: ${{ needs.plan.outputs.browser_scopes }}', 'Broad browser execution must consume discovered scopes');
requireText(sources.broad, "if: inputs.mode == 'release'\n        run: git diff --exit-code", 'Release readiness must retain the clean generated artifacts check');
requireText(sources.broad, "if: inputs.mode == 'release'\n        run: echo", 'Release readiness must state its distinct boundary');
requireText(sources.broad, 'publication and required human AT/usability acceptance remain separate', 'Release readiness must state the private-rebuild machine/human evidence boundary');

// The same broad command already builds and checks docs in both workflows.
const rootManifest = JSON.parse(await readFile('package.json', 'utf8'));
const docsProject = JSON.parse(await readFile('apps/docs/project.json', 'utf8'));
const checkCommands = (rootManifest.scripts?.check ?? '').split('&&').map((command) => command.trim());
const contractCommands = (rootManifest.scripts?.['verify:contracts'] ?? '').split('&&').map((command) => command.trim());
const requiredContracts = ['structure', 'testing-structure', 'boundaries', 'architecture', 'package-contracts', 'workflows'].map((name) => `pnpm verify:${name}`);
if (!requiredContracts.every((command) => contractCommands.includes(command)) ||
    contractCommands.length !== new Set(contractCommands).size || !checkCommands.includes('pnpm verify:contracts')) {
  throw new Error('workflow contract: local and targeted validation must share all repository contracts without duplication');
}
if (!checkCommands.includes('nx run-many -t lint,typecheck,test,build') ||
    docsProject.name !== 'docs' || !docsProject.targets?.lint || !docsProject.targets?.test ||
    !docsProject.targets?.build) {
  throw new Error('workflow contract: broad check must retain documentation lint, test and build evidence');
}
requireText(sources.broad, 'run: pnpm check', 'Broad executor must run the check including docs');
requireText(sources.broad, 'run: node apps/docs/run-browser.mjs all', 'Broad executor must run the complete documentation browser matrix');
requireText(sources.broad, 'test-results/docs-playwright-report', 'Broad documentation browser evidence must retain its report');
requireText(sources.broad, 'run: pnpm changeset:status', 'Broad executor must validate current release intent');
forbidText(sources.broad, 'run: pnpm verify:release', 'Broad executor must not repeat broad Nx release regression tests');
forbidText(sources.broad, 'run: pnpm build:docs', 'Broad executor must not repeat the documentation build after broad check');
const fullCommands = (rootManifest.scripts?.['validate:full'] ?? '').split('&&').map((command) => command.trim());
if (JSON.stringify(fullCommands) !== JSON.stringify(['pnpm changeset:status', 'pnpm check', 'pnpm verify:packages --all-public', 'pnpm test:browser:all-ports', 'node apps/docs/run-browser.mjs all'])) {
  throw new Error('workflow contract: local full assurance must retain its broad evidence without a second docs build');
}
const impactSource = [sources.impact, sources.impactClassify, sources.impactHelpers].join('\n');
for (const command of ["execFileSync('pnpm'", "execFileSync('nx'", "execFileSync('playwright'", 'spawn(', 'spawnSync(']) {
  forbidText(impactSource, command, 'semantic-impact tooling must classify evidence, not execute generic tasks or browser/package commands');
}
requireText(impactSource, "orchestration: 'nx'", 'semantic-impact report must declare Nx as generic orchestration owner');
requireText(impactSource, 'validationScopes:', 'semantic-impact plans must expose logical validation scopes');
requireText(impactSource, 'executionPrerequisites:', 'semantic-impact plans must distinguish execution prerequisites from evidence');
requireText(impactSource, 'browserScopes,', 'semantic-impact plans must expose component-aware browser scopes');
requireText(impactSource, 'packageArtifactPackages,', 'semantic-impact plans must expose targeted packed-package roots');
requireText(impactSource, 'reasons:', 'semantic-impact plans must explain why scopes were selected');
requireText(impactSource, 'unknownPaths:', 'semantic-impact plans must expose unclassified paths');

requireReadOnlyContents(sources.docs, 'Documentation Pages');
requireText(sources.docs, 'workflow_run:', 'Documentation Pages must promote validated workflow output');
requireText(sources.docs, 'Main Validation', 'Documentation Pages must consume Main Validation output');
requireText(sources.docs, 'types: [completed]', 'Documentation Pages must wait for Main Validation completion');
requireText(sources.pagesPromotion, "run.conclusion !== 'success'", 'Documentation Pages must reject unsuccessful validation runs');
requireText(sources.pagesPromotion, 'run.head_sha !== expectedHeadSha', 'Documentation Pages must verify artifact commit lineage');
requireText(sources.docs, 'deploy-pages', 'Documentation Pages must deploy through the Pages deployment action');
requireText(sources.docs, 'PAGES_ARTIFACT_NAME: github-pages-${{ github.run_id }}-${{ github.run_attempt }}', 'Pages artifacts must be unique per run attempt');
const pagesUpload = sources.docs.split('\n      - name: Upload Pages artifact from validated docs\n')[1]?.split('\n      - name:')[0] ?? '';
const pagesDeploy = sources.docs.split('\n      - name: Deploy validated documentation\n')[1]?.split('\n      - name:')[0] ?? '';
requireText(pagesUpload, 'name: ${{ env.PAGES_ARTIFACT_NAME }}', 'Pages upload must use the attempt-specific artifact name');
requireText(pagesUpload, 'id: upload', 'Pages upload must expose its exact immutable artifact ID');
const pagesReady = sources.docs.split('\n      - name: Wait for exact Pages artifact readiness\n')[1]?.split('\n      - name:')[0] ?? '';
requireText(pagesReady, 'UPLOADED_ARTIFACT_ID: ${{ steps.upload.outputs.artifact_id }}', 'Pages readiness must verify the uploaded artifact ID');
requireText(pagesReady, 'node tooling/ci/pages-promotion.mjs wait-for-upload', 'Pages must verify artifact visibility before deployment');
requireText(pagesReady, 'timeout-minutes: 3', 'Pages readiness must have a bounded step timeout');
if (!(sources.docs.indexOf('name: Upload Pages artifact from validated docs') <
    sources.docs.indexOf('name: Wait for exact Pages artifact readiness') &&
    sources.docs.indexOf('name: Wait for exact Pages artifact readiness') <
    sources.docs.indexOf('name: Deploy validated documentation'))) {
  throw new Error('Pages readiness must run between upload and deployment');
}
forbidText(pagesReady, 'continue-on-error', 'Pages readiness must fail closed');
requireText(pagesDeploy, 'artifact_name: ${{ env.PAGES_ARTIFACT_NAME }}', 'Pages deployment must consume the same attempt-specific artifact');
requireText(sources.docs, 'ref: ${{ github.workflow_sha }}', 'Pages may load only trusted promotion tooling from the workflow revision');
requireText(sources.docs, 'persist-credentials: false', 'Pages tooling checkout must not retain credentials');
requireText(sources.docs, 'group: vyrnforge-docs-pages-deploy', 'Pages deployment must serialize across all source revisions');
requireText(sources.docs, 'cancel-in-progress: false', 'Pages must not interrupt an active deployment');
requireText(sources.docs, 'node tooling/ci/pages-promotion.mjs promote', 'Pages must re-resolve freshness after deployment admission');
requireText(sources.pagesPromotion, 'comparison.merge_base_commit?.sha === sha', 'Pages must verify revision ancestry');
requireText(sources.pagesPromotion, 'const attempt = page.run_attempt', 'Pages must resolve the actual latest producer attempt, not the overall rerun attempt');
requireText(targetedEvidence, 'Upload validated documentation for promotion (attempt-scoped)', 'Main docs must declare attempt-aware producer identity');
requireText(sources.pagesPromotion, 'Missing expected validated docs artifact or unproven skip', 'missing artifacts must not silently fall back to older deployments');
forbidText(sources.docs, 'pnpm install', 'Documentation Pages promotion must not reinstall the toolchain');
forbidText(sources.docs, 'pnpm build:docs', 'Documentation Pages promotion must not rebuild validated docs');

const runHistory = sources.retention.split('\n  run-history:\n')[1]?.split('\n  stale-branches:\n')[0];
const branchHistory = sources.retention.split('\n  stale-branches:\n')[1];
if (!runHistory || !branchHistory) throw new Error('workflow contract: retention must have independent run-history and stale-branches jobs');

requireText(sources.retention, 'push:\n    branches: [main]', 'Repository Retention must react to trusted main integration');
forbidText(sources.retention, 'pull_request_target:', 'Repository Retention must not use the unreliable closed-PR target trigger');
requireText(sources.retention, 'dry_run:', 'Repository Retention must offer manual dry-run cleanup');
requireText(sources.retention, 'default: true', 'Repository Retention manual cleanup must default to dry-run');
for (const job of [runHistory, branchHistory]) {
  requireText(job, "if: github.ref == format('refs/heads/{0}', github.event.repository.default_branch)", 'Repository Retention jobs must require the trusted default branch');
}
requireText(sources.retention, 'schedule:', 'Repository Retention must have periodic cleanup');
requireText(sources.retention, 'workflow_dispatch:', 'Repository Retention must support manual cleanup');
requireText(runHistory, 'actions: write', 'Run-history cleanup requires Actions write access');
requireText(runHistory, 'contents: read', 'Run-history cleanup must only read repository contents');
forbidText(runHistory, 'contents: write', 'Run-history cleanup must not mutate repository branches');
requireText(runHistory, 'pull-requests: read', 'Run-history cleanup must read merged PR history');
forbidText(runHistory, 'issues: read', 'Run-history cleanup must not need issue-index privileges');
requireText(runHistory, 'RETENTION_SCOPE: runs', 'Run-history job must request only run cleanup');
requireText(runHistory, 'github.event.repository.default_branch', 'Run-history cleanup must use trusted default-branch code');
requireText(runHistory, 'tooling/ci/retention-cleanup.mjs', 'Run-history job must use the maintained executor');
requireText(branchHistory, 'contents: write', 'Branch cleanup requires repository ref write access');
requireText(branchHistory, 'pull-requests: read', 'Branch cleanup must protect active pull requests');
requireText(branchHistory, 'issues: read', 'Branch cleanup must check real GitHub Issues');
forbidText(branchHistory, 'actions: write', 'Branch cleanup must not mutate workflow-run history');
requireText(branchHistory, 'RETENTION_SCOPE: branches', 'Branch job must request only branch cleanup');
requireText(branchHistory, 'github.event.repository.default_branch', 'Branch cleanup must use trusted default-branch code');
requireText(branchHistory, 'tooling/ci/retention-cleanup.mjs', 'Branch job must use the maintained executor');
requireText(sources.retentionExecutor, "scope === 'runs'", 'Run-history API calls must be gated by scope');
requireText(sources.retentionExecutor, "scope === 'branches'", 'Stale-branch API calls must be gated by scope');
requireText(sources.retentionExecutor, 'sweepRunHistory(', 'Run-history cleanup must refresh through the bounded sweeper');
forbidText(sources.retention, 'pnpm install', 'Repository Retention must not install the product dependency graph');

process.stdout.write('workflow contracts: immutable action refs, reusable targeted/browser validation, scoped evidence, measured prerequisite reuse, pnpm security, private rebuild posture, Nx ownership, broad safety nets, artifact lineage, and mutation boundaries ok\n');
