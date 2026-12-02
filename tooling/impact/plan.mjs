import { appendFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createSemanticImpact } from './classify.mjs';
import { changedPathsFromGit, changedPathsFromLocal } from './git-changes.mjs';
import { broadModes, modes } from './policy.mjs';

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
    `tooling_test_files=${JSON.stringify(plan.toolingTestFiles)}`,
    `tooling_lint_required=${plan.selectors.toolingLintRequired}`,
    `standalone_docs_tooling_lint_required=${plan.selectors.standaloneDocsToolingLintRequired}`,
    `config_formatting_required=${plan.selectors.configFormattingRequired}`,
    `compatibility_required=${plan.selectors.compatibilityRequired}`,
    `validation_reporting_required=${plan.selectors.validationReportingRequired}`,
    `retention_required=${plan.selectors.retentionRequired}`,
    `components_required=${plan.selectors.componentsRequired}`,
    `component_lint_only=${plan.selectors.componentLintOnly}`,
    `package_artifacts_required=${plan.selectors.packageArtifactsRequired}`,
    `package_artifact_packages=${plan.packageArtifactPackages.join(',')}`,
    `browser_required=${plan.selectors.browserRequired}`,
    `browser_ports=${JSON.stringify(plan.browserPorts)}`,
    `browser_scopes=${JSON.stringify(browserMatrix)}`,
    `docs_required=${plan.selectors.docsRequired}`,
    `docs_browser_required=${plan.selectors.docsBrowserRequired}`,
    `docs_browser_files=${JSON.stringify(plan.docsBrowserFiles)}`,
    `docs_deploy_required=${plan.selectors.docsDeployRequired}`,
    `graphics_candidate_required=${plan.selectors.graphicsCandidateRequired}`,
    `graphics_preview_required=${plan.selectors.graphicsPreviewRequired}`,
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
  let paths;
  if (filesArg !== undefined) {
    paths = filesArg.split(',').map((value) => value.trim()).filter(Boolean);
  } else if (broadModes.has(mode) && !arg('--base') && !arg('--head')) {
    paths = [];
  } else if (mode === 'local' && !arg('--base') && !arg('--head')) {
    paths = changedPathsFromLocal(arg('--local-base'));
  } else {
    paths = changedPathsFromGit(arg('--base'), arg('--head'));
  }

  const plan = createSemanticImpact(paths, { mode, forceBroad });
  plan.baseRevision = forceBroad ? null : arg('--base') ?? null;
  plan.headRevision = arg('--head') ?? null;
  const serialized = `${JSON.stringify(plan, null, 2)}\n`;
  const output = arg('--output');
  if (output) writeFileSync(output, serialized);
  else process.stdout.write(serialized);
  const githubOutput = arg('--github-output')
    || (hasArg('--emit-github-outputs') ? process.env.GITHUB_OUTPUT : undefined);
  if (githubOutput) emitGithubOutputs(plan, githubOutput);
}
