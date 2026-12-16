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
