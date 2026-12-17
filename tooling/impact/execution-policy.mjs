// Same-risk Chromium evidence with a small aggregate component × port
// closure is co-located; large/shared/unknown and cross-engine tiers fan out.
// The threshold is deliberately bounded by the measured four-port experiment.
export function browserExecution({ mode, repositoryWide, browserScopes }) {
  if (!browserScopes.length) return 'none';
  const small = ['pr', 'merge-group', 'main', 'local'].includes(mode) && !repositoryWide &&
    browserScopes.length >= 2 && browserScopes.length <= 4 &&
    browserScopes.every(scope => scope.components.length >= 1 && scope.components.length <= 3) &&
    browserScopes.reduce((sum, scope) => sum + scope.components.length, 0) <= 12;
  return small ? 'grouped' : 'matrix';
}

// Co-locate only independent, explicitly build-free documentation evidence.
// Mixed product/pack/release/browser/deploy work retains independently scheduled lanes.
export function coLocateDocsEvidence(plan) {
  const s = plan.selectors;
  return plan.repositoryWide === false && s.docsRequired === true && s.docsBuildRequired === false &&
    s.docsBrowserRequired === false && s.docsDeployRequired === false && Array.isArray(plan.docsSourceTestFiles) &&
    ['componentsRequired', 'packageArtifactsRequired', 'browserRequired', 'releaseRequired'].every(key => s[key] === false);
}

// The plan runner can finish the summary only when every required lane is
// already executed there. Independent admission still recomputes the plan.
export function coLocatePrSummary(plan) {
  if (!['pr', 'merge-group'].includes(plan.mode) || plan.repositoryWide !== false) return false;
  const s = plan.selectors;
  if (['packageArtifactsRequired', 'browserRequired', 'releaseRequired', 'docsBuildRequired',
    'docsBrowserRequired', 'docsDeployRequired'].some(key => s[key] !== false)) return false;
  if (coLocateDocsEvidence(plan)) return true;
  if (s.docsRequired !== false || plan.ssrOnlyPackages !== null || s.componentLintOnly !== false) return false;
  if (s.componentsRequired === false) return plan.typeOnlyProjects === null && plan.packageTestFiles === null;
  if (s.componentsRequired !== true) return false;
  const compiler = Array.isArray(plan.typeOnlyProjects) && plan.typeOnlyProjects.length > 0 && plan.packageTestFiles === null;
  const tests = plan.typeOnlyProjects === null && plan.packageTestFiles !== null &&
    typeof plan.packageTestFiles === 'object' && !Array.isArray(plan.packageTestFiles) &&
    Object.keys(plan.packageTestFiles).length > 0;
  const productUnit = plan.typeOnlyProjects === null && plan.packageTestFiles === null && plan.independentLeafProfile?.kind === 'product-unit' && Array.isArray(plan.independentLeafProfile.testFiles) && plan.independentLeafProfile.testFiles.length > 0;
  return compiler || tests || productUnit;
}
