import { isolatedPackageEvidence } from './main-reuse.mjs';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fullDocsShards, collectDocsEvidence } from './docs-shards.mjs';

function arg(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function loadExecutionMetrics(root) {
  if (!root || !existsSync(root)) return [];
  return readdirSync(root)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => {
      const value = JSON.parse(readFileSync(path.join(root, name), 'utf8'));
      if (!value || typeof value !== 'object' || !Array.isArray(value.metrics) || typeof value.scope !== 'string') {
        throw new Error(`invalid validation metric report: ${name}`);
      }
      return value;
    });
}

const planPath = arg('--plan');
const metricsRoot = arg('--metrics-dir');
const outputRoot = arg('--output-dir') ?? 'test-results/validation-summary';
if (!planPath) throw new Error('validation summary requires --plan <semantic-impact.json>');

const plan = JSON.parse(readFileSync(planPath, 'utf8'));
const executionMetrics = loadExecutionMetrics(metricsRoot);
const expectedRevision = process.env.VF_HEAD_SHA;
if (expectedRevision && plan.headRevision !== expectedRevision) {
  throw new Error(`semantic impact plan revision mismatch: expected ${expectedRevision}; got ${plan.headRevision ?? 'missing'}`);
}
const revision = expectedRevision ?? plan.headRevision ?? null;
const mismatchedMetrics = executionMetrics.filter((record) => revision && record.revision && record.revision !== revision);
if (mismatchedMetrics.length) {
  throw new Error(`validation metrics revision mismatch: expected ${revision}; got ${mismatchedMetrics.map((record) => `${record.scope}:${record.revision}`).join(', ')}`);
}
const sharded = fullDocsShards(plan);
let docsResult = process.env.VF_RESULT_DOCS ?? 'skipped';
let docsShardEvidence = null;
if (sharded) {
  if (docsResult === 'success' && process.env.VF_RESULT_DOCS_SHARDS === 'success') {
    docsShardEvidence = collectDocsEvidence(process.env);
  } else docsResult = 'failure';
}
const evidence = [
  { id: 'repository-contracts', label: 'Repository invariants / workflow contracts', required: true, result: process.env.VF_RESULT_REPOSITORY ?? 'unknown' },
  { id: 'components', label: plan.independentLeafProfile?.kind === 'product-unit' ? 'Selected source-only component unit evidence' : plan.typeOnlyProjects ? 'Explicit owning compiler and lint evidence (Nx)' : plan.ssrOnlyPackages ? 'Explicit SSR consumer projects and product conformance (Nx)' : plan.selectors.componentLintOnly ? 'Affected product lint (browser-spec-only)' : 'Affected library components (Nx)', required: plan.selectors.componentsRequired, result: process.env.VF_RESULT_COMPONENTS ?? 'skipped' },
  { id: 'package-artifacts', label: 'Packed packages / public consumers', required: plan.selectors.packageArtifactsRequired, result: process.env.VF_RESULT_PACKAGES ?? 'skipped' },
  { id: 'release-intent', label: 'Release intent', required: plan.selectors.releaseRequired, result: process.env.VF_RESULT_RELEASE ?? 'skipped' },
  { id: 'documentation', label: 'Documentation build', required: plan.selectors.docsRequired, result: docsResult },
  { id: 'browser', label: 'Real-browser evidence', required: plan.selectors.browserRequired, result: process.env.VF_RESULT_BROWSER ?? 'skipped' },
];

const reuse = process.env.VF_REUSE_ADMITTED_EVIDENCE === 'true';
const receiptRun = process.env.VF_RECEIPT_RUN ?? '';
if (reuse && (plan.mode !== 'main' || plan.repositoryWide || !/^[1-9][0-9]*$/.test(receiptRun))) {
  throw new Error('invalid Main admission reuse context');
}
const canReuse = (entry) => reuse && entry.id === 'components' && (Array.isArray(plan.typeOnlyProjects) && plan.typeOnlyProjects.length > 0 || isolatedPackageEvidence(plan)) && entry.required && entry.result === 'skipped';
const normalized = evidence.map((entry) => ({
  ...entry,
  disposition: canReuse(entry) ? 'reused' : entry.required
    ? entry.result === 'success' ? 'pass' : 'fail'
    : entry.result === 'skipped' ? 'not-selected' : entry.result === 'success' ? 'extra-pass' : 'extra-result',
}));
const failures = normalized.filter((entry) => entry.required && entry.result !== 'success' && entry.disposition !== 'reused');
const selectedScopes = plan.validationScopes.filter((scope) => scope.selected);
const skippedScopes = plan.validationScopes.filter((scope) => !scope.selected);

const report = {
  schemaVersion: 2,
  mode: plan.mode,
  revision,
  runId: process.env.GITHUB_RUN_ID ?? null,
  reusedAdmissionRun: reuse ? receiptRun : null,
  runAttempt: process.env.GITHUB_RUN_ATTEMPT ?? null,
  baseRevision: plan.baseRevision ?? null,
  changedPaths: plan.changedPaths,
  productImpact: {
    components: plan.components,
    packages: plan.packages,
    ownedUnits: plan.ownedUnits,
    browserScopes: plan.browserScopes,
    browserExecution: plan.browserExecution ?? 'matrix',
    browserSpecFiles: plan.browserSpecFiles ?? null,
    toolingTestFiles: plan.toolingTestFiles ?? null,
    componentLintOnly: plan.selectors.componentLintOnly ?? false,
    ssrOnlyPackages: plan.ssrOnlyPackages ?? null,
    typeOnlyProjects: plan.typeOnlyProjects ?? null,
    packageTestFiles: plan.packageTestFiles ?? null,
    independentLeafProfile: plan.independentLeafProfile ?? null,
    docsBrowserFiles: plan.docsBrowserFiles ?? null,
    docsSourceTestFiles: plan.docsSourceTestFiles ?? null,
    docsBuildRequired: plan.selectors.docsBuildRequired ?? plan.selectors.docsRequired,
    docsBrowserRequired: plan.selectors.docsBrowserRequired ?? plan.selectors.docsRequired,
    docsDeployRequired: plan.selectors.docsDeployRequired ?? plan.selectors.docsRequired,
    maintenanceChecks: {
      configFormatting: plan.selectors.configFormattingRequired ?? true,
      compatibility: plan.selectors.compatibilityRequired ?? true,
    },
    packageArtifactPackages: plan.packageArtifactPackages,
    repositoryWide: plan.repositoryWide,
    unknownPaths: plan.unknownPaths,
  },
  validation: {
    docsShardEvidence,
    compilerEnvironment: process.env.VF_COMPILER_ENVIRONMENT ? JSON.parse(process.env.VF_COMPILER_ENVIRONMENT) : null,
    selectedScopes,
    skippedScopes,
    executionPrerequisites: plan.executionPrerequisites,
    executionMetrics,
    evidence: normalized,
  },
  result: failures.length ? 'fail' : 'pass',
};

const line = (values) => values.length ? values.join(', ') : 'none';
const timingRows = executionMetrics.flatMap((record) => record.metrics.map((metric) => {
  const scope = record.port ? `${record.scope}:${record.port}` : record.scope;
  const seconds = Number.isFinite(metric.durationSeconds) ? metric.durationSeconds : 'n/a';
  const reuse = metric.cacheHit === true ? 'cache-hit' : metric.cacheHit === false ? 'cache-miss' : '';
  return `| ${scope} | ${metric.name} | ${metric.result ?? 'unknown'} | ${seconds} | ${reuse} |`;
}));
const cacheRows = executionMetrics
  .filter((record) => record.cache)
  .map((record) => `- \`${record.port ?? record.scope}\`: browser runtime ${record.cache.browserRuntimeHit ? 'hit' : 'miss'}, exact-revision build ${record.cache.sameRunnerBuild ? 'co-located' : record.cache.buildArtifactRestored ? 'artifact restored' : 'missing'}`);

const markdown = [
  '# VyrnForge validation summary',
  '',
  `- Mode: \`${report.mode}\``,
  `- Revision: \`${report.revision ?? 'unknown'}\``,
  `- Baseline: \`${report.baseRevision ?? 'none / broad recovery'}\``,
  `- Result: **${report.result.toUpperCase()}**`,
  `- Reused admitted PR run: ${report.reusedAdmissionRun ?? 'none'}`,
  `- Browser execution topology: ${report.productImpact.browserExecution}`,
  `- Repository-wide: ${report.productImpact.repositoryWide ? 'yes' : 'no'}`,
  '',
  '## Change and product impact',
  '',
  `- Changed paths: ${line(report.changedPaths.map((value) => `\`${value}\``))}`,
  `- Components: ${line(report.productImpact.components.map((value) => `\`${value}\``))}`,
  `- Packages: ${line(report.productImpact.packages.map((value) => `\`${value}\``))}`,
  `- Packed package roots: ${line(report.productImpact.packageArtifactPackages.map((value) => `\`${value}\``))}`,
  `- Unknown paths: ${line(report.productImpact.unknownPaths.map((value) => `\`${value}\``))}`,
  '',
  `- Repository tooling test scope: ${report.productImpact.toolingTestFiles ? line(report.productImpact.toolingTestFiles) : 'full tooling project'}`,
  `- Explicit type witness projects: ${report.productImpact.typeOnlyProjects ? line(report.productImpact.typeOnlyProjects) : 'not selected'}`,
  `- Explicit SSR consumer projects: ${report.productImpact.ssrOnlyPackages ? line(report.productImpact.ssrOnlyPackages) : 'not selected'}`,
  `- Independent leaf profile: ${report.productImpact.independentLeafProfile?.kind ?? 'not selected'}`,
  `- Isolated package unit evidence: ${report.productImpact.packageTestFiles ? Object.entries(report.productImpact.packageTestFiles).map(([owner, files]) => `${owner}: ${line(files)}`).join('; ') : 'not selected'}`,
  `- Product browser file scope: ${report.productImpact.browserSpecFiles ? Object.entries(report.productImpact.browserSpecFiles).map(([port, files]) => `${port}: ${line(files)}`).join('; ') : 'full selected component suites'}`,
  `- Documentation unit evidence: ${!plan.selectors.docsRequired ? 'not selected' : report.productImpact.docsSourceTestFiles === null ? 'full suite' : line(report.productImpact.docsSourceTestFiles)}`,
  `- Documentation build prerequisites: ${report.productImpact.docsBuildRequired ? 'required' : 'not selected'}`,
  `- Documentation browser evidence: ${report.productImpact.docsBrowserRequired ? report.productImpact.docsBrowserFiles === null ? 'full suite' : line(report.productImpact.docsBrowserFiles) : 'not selected'}`,
  `- Documentation output eligible for promotion: ${report.productImpact.docsDeployRequired ? 'yes (main only)' : 'no'}`,
  '',
  '## Selected execution evidence',
  '',
  '| Evidence | Required | Result | Disposition |',
  '| --- | --- | --- | --- |',
  ...normalized.map((entry) => `| ${entry.label} | ${entry.required ? 'yes' : 'no'} | ${entry.result} | ${entry.disposition} |`),
  '',
  '## Logical validation scopes',
  '',
  ...selectedScopes.map((scope) => `- **${scope.scope}**${scope.owner ? ` (\`${scope.owner}\`)` : ''}: ${scope.because}`),
  '',
  '## Relevant skipped scopes',
  '',
  ...skippedScopes.map((scope) => `- ${scope.scope}: ${scope.because}`),
  '',
  '## Execution prerequisites',
  '',
  ...report.validation.executionPrerequisites.map((item) => `- \`${item}\``),
  '',
  '## Execution timing',
  '',
  'Metrics describe the current attempt only; successful jobs reused from an earlier attempt may have no timing report here.',
  '',
  ...(timingRows.length ? [
    '| Scope | Metric | Result | Seconds | Reuse |',
    '| --- | --- | --- | ---: | --- |',
    ...timingRows,
  ] : ['No executor timing metrics were retained for this run.']),
  '',
  ...(cacheRows.length ? ['### Restored prerequisite caches', '', ...cacheRows, ''] : []),
];

mkdirSync(outputRoot, { recursive: true });
writeFileSync(path.join(outputRoot, 'validation-summary.json'), `${JSON.stringify(report, null, 2)}\n`);
writeFileSync(path.join(outputRoot, 'validation-summary.md'), `${markdown.join('\n')}\n`);

console.log(`validation summary: ${report.result}; selected=${normalized.filter((item) => item.required).length}; failures=${failures.length}; metricReports=${executionMetrics.length}`);
if (failures.length) {
  console.error(`required validation evidence did not pass: ${failures.map((entry) => `${entry.id}=${entry.result}`).join(', ')}`);
  process.exitCode = 1;
}
