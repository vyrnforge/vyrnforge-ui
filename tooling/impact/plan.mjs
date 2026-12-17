import { appendFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createSemanticImpact } from './classify.mjs';
import { changedPathsFromGit, changedPathsFromLocal, modifiedPathsFromGit, resolvePrValidationBase, resolveMergeGroupValidationBase } from './git-changes.mjs';
import { broadModes, modes } from './policy.mjs';
import { coLocateDocsEvidence, coLocatePrSummary } from './execution-policy.mjs';

export { createSemanticImpact } from './classify.mjs';
export { changedPathsFromGit, changedPathsFromLocal } from './git-changes.mjs';

function arg(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function hasArg(name) {
  return process.argv.includes(name);
}

function emitGithubOutputs(plan, outputPath) {
  const browserMatrix = plan.browserScopes.map((scope) => ({
    port: scope.port,
    components: scope.components.join(','),
    files: plan.browserSpecFiles?.[scope.port] ?? null,
  }));
  const lines = [
    `base_revision=${plan.baseRevision ?? ''}`,
    `tooling_test_files=${JSON.stringify(plan.toolingTestFiles)}`,
    `tooling_lint_required=${plan.selectors.toolingLintRequired}`,
    `standalone_docs_tooling_lint_required=${plan.selectors.standaloneDocsToolingLintRequired}`,
    `config_formatting_required=${plan.selectors.configFormattingRequired}`,
    `compatibility_required=${plan.selectors.compatibilityRequired}`,
    `components_required=${plan.selectors.componentsRequired}`,
    `component_lint_only=${plan.selectors.componentLintOnly}`,
    `ssr_only_packages=${JSON.stringify(plan.ssrOnlyPackages)}`,
    `type_only_projects=${JSON.stringify(plan.typeOnlyProjects)}`,
    `package_test_files=${JSON.stringify(plan.packageTestFiles)}`,
    `independent_leaf_profile=${JSON.stringify(plan.independentLeafProfile)}`,
    `product_unit_test_files=${JSON.stringify(plan.independentLeafProfile?.kind === 'product-unit' ? plan.independentLeafProfile.testFiles : null)}`,
    `package_artifacts_required=${plan.selectors.packageArtifactsRequired}`,
    `package_artifact_packages=${plan.packageArtifactPackages.join(',')}`,
    `browser_required=${plan.selectors.browserRequired}`,
    `browser_ports=${JSON.stringify(plan.browserPorts)}`,
    `browser_scopes=${JSON.stringify(browserMatrix)}`,
    `browser_grouped=${plan.browserExecution === 'grouped'}`,
    `docs_required=${plan.selectors.docsRequired}`,
    `docs_colocated=${coLocateDocsEvidence(plan)}`,
    `summary_colocated=${coLocatePrSummary(plan)}`,
    `docs_build_required=${plan.selectors.docsBuildRequired}`,
    `docs_browser_required=${plan.selectors.docsBrowserRequired}`,
    `docs_browser_files=${JSON.stringify(plan.docsBrowserFiles)}`,
    `docs_source_test_files=${JSON.stringify(plan.docsSourceTestFiles)}`,
    `docs_deploy_required=${plan.selectors.docsDeployRequired}`,
    `release_required=${plan.selectors.releaseRequired}`,
    `repository_wide=${plan.repositoryWide}`,
    `composite_formatting_required=${plan.selectors.compositeFormattingRequired}`,
  ];
  appendFileSync(outputPath, `${lines.join('\n')}\n`);
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const mode = arg('--mode') ?? 'local';
  if (!modes.has(mode)) throw new Error(`Unsupported --mode ${mode}`);
  const filesArg = arg('--files');
  const forceBroad = hasArg('--force-broad');
  if (forceBroad && mode !== 'main') throw new Error('--force-broad is reserved for main baseline recovery');
  let base = arg('--base');
  const head = arg('--head');
  if (hasArg('--pr-head')) {
    if (mode !== 'pr' || filesArg !== undefined) throw new Error('--pr-head requires Git-based PR validation');
    base = resolvePrValidationBase(base, head, arg('--pr-head'));
  }
  if (mode === 'merge-group') {
    if (filesArg !== undefined || hasArg('--pr-head')) throw new Error('merge-group validation requires exact Git lineage');
    base = resolveMergeGroupValidationBase(base, head);
  }
  let paths;
  if (filesArg !== undefined) {
    paths = filesArg.split(',').map((value) => value.trim()).filter(Boolean);
  } else if (broadModes.has(mode) && !arg('--base') && !arg('--head')) {
    paths = [];
  } else if (mode === 'local' && !arg('--base') && !arg('--head')) {
    paths = changedPathsFromLocal(arg('--local-base'));
  } else {
    paths = changedPathsFromGit(base, head);
  }

  const modifiedPaths = filesArg === undefined && !forceBroad && (['pr', 'merge-group', 'main'].includes(mode))
    ? modifiedPathsFromGit(base, head) : null;
  const plan = createSemanticImpact(paths, { mode, forceBroad, modifiedPaths });
  plan.baseRevision = forceBroad ? null : base ?? null;
  plan.headRevision = head ?? null;
  const serialized = `${JSON.stringify(plan, null, 2)}\n`;
  const output = arg('--output');
  if (output) writeFileSync(output, serialized);
  else process.stdout.write(serialized);
  const githubOutput = arg('--github-output')
    || (hasArg('--emit-github-outputs') ? process.env.GITHUB_OUTPUT : undefined);
  if (githubOutput) emitGithubOutputs(plan, githubOutput);
}
