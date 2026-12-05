const completedStatuses = new Set(['completed']);
const mergedPullRequestCleanupCategories = new Set(['pr']);

function workflowPath(run) {
  const value = String(run.path || '');
  const refSeparator = value.indexOf('@');
  return refSeparator === -1 ? value : value.slice(0, refSeparator);
}

export function categoryForRun(run) {
  const path = workflowPath(run);
  const event = String(run.event || '');

  if (path.endsWith('/release.yml') || event === 'release' || String(run.head_branch || '').startsWith('v')) return 'release';
  if (path.endsWith('/actions-retention.yml')) return 'retention';
  if (path.endsWith('/docs-pages.yml')) return 'docs';
  if (path.endsWith('/scheduled.yml') || event === 'schedule') return 'scheduled';
  if (path.endsWith('/main.yml')) return 'main';
  if (path.endsWith('/ci.yml') || event === 'pull_request' || event === 'pull_request_target') return 'pr';
  if (event === 'workflow_dispatch') return 'dynamic';
  return 'unknown';
}

function ageDays(run, now) {
  const timestamp = Date.parse(run.updated_at || run.created_at || '');
  if (!Number.isFinite(timestamp)) return 0;
  return Math.max(0, (now.getTime() - timestamp) / 86_400_000);
}

function isSuccess(run) {
  return run.conclusion === 'success';
}

function workflowKey(run) {
  return String(run.workflow_id || workflowPath(run) || run.name || 'unknown');
}

function normalizedRunId(runId) {
  return Number(runId);
}

function runSummary(run, extra = {}) {
  return {
    id: run.id,
    name: run.name,
    workflowId: run.workflow_id,
    path: workflowPath(run),
    event: run.event,
    conclusion: run.conclusion,
    createdAt: run.created_at,
    updatedAt: run.updated_at,
    htmlUrl: run.html_url,
    ...extra
  };
}

export function planRunDeletions(runs, policy, { now = new Date(), currentRunId, protectedRunIds = [] } = {}) {
  const completed = runs
    .filter((run) => completedStatuses.has(run.status))
    .filter((run) => normalizedRunId(run.id) !== normalizedRunId(currentRunId))
    .sort((a, b) => Date.parse(b.updated_at || b.created_at) - Date.parse(a.updated_at || a.created_at));

  const protectedIds = new Set(protectedRunIds.map(normalizedRunId));
  const preservedSuccessfulCategories = new Set((policy.preserveSuccessfulCategories || []).map(String));
  const perWorkflow = new Map();

  for (const run of completed) {
    const key = workflowKey(run);
    if (!perWorkflow.has(key)) perWorkflow.set(key, []);
    perWorkflow.get(key).push(run);
    if (isSuccess(run) && preservedSuccessfulCategories.has(categoryForRun(run))) protectedIds.add(normalizedRunId(run.id));
  }

  for (const workflowRuns of perWorkflow.values()) {
    for (const run of workflowRuns.slice(0, policy.minimumRunsPerWorkflow)) protectedIds.add(normalizedRunId(run.id));
    const successful = workflowRuns.filter(isSuccess).slice(0, policy.minimumSuccessfulRunsPerWorkflow);
    for (const run of successful) protectedIds.add(normalizedRunId(run.id));
  }

  const candidates = [];
  for (const run of completed) {
    if (protectedIds.has(normalizedRunId(run.id))) continue;
    const category = categoryForRun(run);
    const rule = policy.categories[category] || policy.categories.unknown;
    const threshold = isSuccess(run) ? rule.successDays : rule.nonSuccessDays;
    const age = ageDays(run, now);
    if (age < threshold) continue;
    candidates.push(runSummary(run, {
      category,
      ageDays: Math.floor(age),
      thresholdDays: threshold,
      reason: `${isSuccess(run) ? 'successful' : 'non-successful'} run exceeded ${threshold}-day retention`
    }));
  }

  candidates.sort((a, b) => b.ageDays - a.ageDays || Number(a.id) - Number(b.id));
  return {
    totalRuns: runs.length,
    completedRuns: completed.length,
    protectedRuns: protectedIds.size,
    protectedRunIds: [...protectedIds],
    candidateCount: candidates.length,
    deletionCap: policy.maxDeletionsPerRun,
    deletions: candidates.slice(0, policy.maxDeletionsPerRun),
    deferredByCap: Math.max(0, candidates.length - policy.maxDeletionsPerRun)
  };
}

export function pullRequestNumbersForRun(run) {
  return (run.pull_requests || [])
    .map((pullRequest) => Number(pullRequest.number))
    .filter(Number.isFinite);
}

function belongsToPullRequest(run, pullRequest) {
  const category = categoryForRun(run);
  if (!mergedPullRequestCleanupCategories.has(category)) return false;

  const pullRequestNumber = Number(pullRequest?.number);
  const links = [...new Set(pullRequestNumbersForRun(run))];
  // A branch name is reusable. Explicit associations take precedence, and
  // a run shared by multiple PRs is not safe to prune early.
  if (links.length > 0) return links.length === 1 && links[0] === pullRequestNumber;

  const headBranch = pullRequest?.head?.ref;
  if (!headBranch || run.head_branch !== headBranch) return false;

  const expectedRepository = pullRequest?.head?.repo?.full_name;
  const actualRepository = run.head_repository?.full_name;
  if (!expectedRepository || expectedRepository !== actualRepository) return false;
  // For unlinked runs require exact revision and a creation time within the
  // merged PR's lifetime. Ambiguous history remains eligible for age cleanup.
  const headSha = pullRequest?.head?.sha;
  const created = Date.parse(run.created_at || '');
  const opened = Date.parse(pullRequest.created_at || '');
  const merged = Date.parse(pullRequest.merged_at || '');
  return /^[a-f0-9]{40}$/.test(headSha || '') && run.head_sha === headSha &&
    Number.isFinite(created) && Number.isFinite(opened) && Number.isFinite(merged) &&
    created >= opened && created <= merged;
}

export function planMergedPullRequestRunDeletions(runs, policy, pullRequest, { currentRunId, deletionCap = policy.maxDeletionsPerRun } = {}) {
  if (!pullRequest?.number) throw new Error('A pull request number is required for merged-PR cleanup');

  const mergedPolicy = policy.mergedPullRequest || {};
  const preservePaths = new Set((mergedPolicy.preserveWorkflowPaths || []).map(String));
  const preserveSuccessCount = Math.max(0, Number(mergedPolicy.preserveSuccessfulRunsPerWorkflow || 0));

  const matched = runs
    .filter((run) => completedStatuses.has(run.status))
    .filter((run) => normalizedRunId(run.id) !== normalizedRunId(currentRunId))
    .filter((run) => belongsToPullRequest(run, pullRequest))
    .sort((a, b) => Date.parse(b.updated_at || b.created_at) - Date.parse(a.updated_at || a.created_at));

  const protectedIds = new Set();
  for (const path of preservePaths) {
    const successful = matched
      .filter((run) => workflowPath(run) === path && isSuccess(run))
      .slice(0, preserveSuccessCount);
    for (const run of successful) protectedIds.add(normalizedRunId(run.id));
  }

  const candidates = matched
    .filter((run) => !protectedIds.has(normalizedRunId(run.id)))
    .map((run) => runSummary(run, {
      category: categoryForRun(run),
      pullRequestNumber: Number(pullRequest.number),
      reason: `superseded PR validation run for merged pull request #${pullRequest.number}`
    }));

  return {
    pullRequestNumber: Number(pullRequest.number),
    headBranch: pullRequest.head?.ref || null,
    totalRuns: runs.length,
    matchedRuns: matched.length,
    protectedRuns: protectedIds.size,
    protectedRunIds: [...protectedIds],
    candidateCount: candidates.length,
    deletionCap,
    deletions: candidates.slice(0, deletionCap),
    deferredByCap: Math.max(0, candidates.length - deletionCap)
  };
}

export function planMergedPullRequestHistoryDeletions(runs, policy, pullRequests, { currentRunId } = {}) {
  const deletionCap = Number(policy.maxDeletionsPerRun || 0);
  const deletionsById = new Map();
  const protectedIds = new Set();
  let matchedRuns = 0;

  for (const pullRequest of pullRequests) {
    const plan = planMergedPullRequestRunDeletions(runs, policy, pullRequest, {
      currentRunId,
      deletionCap: Number.MAX_SAFE_INTEGER
    });
    matchedRuns += plan.matchedRuns;
    for (const runId of plan.protectedRunIds) protectedIds.add(normalizedRunId(runId));
    for (const deletion of plan.deletions) deletionsById.set(deletion.id, deletion);
  }

  const candidates = [...deletionsById.values()]
    .filter((run) => !protectedIds.has(normalizedRunId(run.id)))
    .sort((a, b) => Date.parse(a.updatedAt || a.createdAt) - Date.parse(b.updatedAt || b.createdAt) || Number(a.id) - Number(b.id));

  return {
    mergedPullRequests: pullRequests.length,
    totalRuns: runs.length,
    matchedRuns,
    protectedRuns: protectedIds.size,
    protectedRunIds: [...protectedIds],
    candidateCount: candidates.length,
    deletionCap,
    deletions: candidates.slice(0, deletionCap),
    deferredByCap: Math.max(0, candidates.length - deletionCap)
  };
}

/** Count the complete union before enforcing the single deletion cap. */
export function planCombinedRunDeletions(runs, policy, pullRequests, options = {}) {
  const deletionCap = policy.maxDeletionsPerRun;
  const uncapped = { ...policy, maxDeletionsPerRun: Number.MAX_SAFE_INTEGER };
  const age = planRunDeletions(runs, uncapped, options);
  const merged = planMergedPullRequestHistoryDeletions(runs, uncapped, pullRequests, options);
  const candidates = new Map();
  // Age expiry has priority, including the final successful merged-PR run.
  for (const run of age.deletions) candidates.set(normalizedRunId(run.id), run);
  for (const run of merged.deletions) if (!candidates.has(normalizedRunId(run.id))) candidates.set(normalizedRunId(run.id), run);
  const bound = plan => ({ ...plan, deletionCap, deletions: plan.deletions.slice(0, deletionCap), deferredByCap: Math.max(0, plan.candidateCount - deletionCap) });
  return {
    mergedHistory: bound(merged), ageBased: bound(age), candidateCount: candidates.size, deletionCap,
    deletions: [...candidates.values()].slice(0, deletionCap), deferredByCap: Math.max(0, candidates.size - deletionCap)
  };
}
