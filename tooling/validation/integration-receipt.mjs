import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolveMergeGroupValidationBase } from '../impact/git-changes.mjs';
import { verifyPolicy, verifyEvidence } from './admission.mjs';
import { fullDocsShards } from './docs-shards.mjs';

export const validSha = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
export const validId = value => /^[1-9][0-9]*$/.test(String(value ?? ''));
export function planFingerprint(plan) {
  // Mode and candidate commit identity differ between synthetic merge and
  // squash; the entire remaining semantic plan must match exactly.
  const semantic = { ...plan };
  delete semantic.mode;
  delete semantic.headRevision;
  return createHash('sha256').update(JSON.stringify(semantic)).digest('hex');
}
export function verifyArtifactInventory(plan, artifacts, attempt) {
  assert.ok(Array.isArray(artifacts));
  const suffix = plan.mode === 'merge-group' ? 'merge-group' : 'pr';
  const required = [
    'semantic-impact-' + suffix + '-attempt-' + attempt,
    'validation-summary-' + suffix + '-attempt-' + attempt,
  ];
  if (fullDocsShards(plan)) required.push(
    'docs-fixture-' + suffix + '-attempt-' + attempt,
    'docs-package-fixture-' + suffix + '-attempt-' + attempt,
    'docs-inventory-' + suffix + '-attempt-' + attempt,
    ...[1, 2].map(shard => 'docs-browser-shard-' + shard + '-' + suffix + '-attempt-' + attempt),
  );
  else if (plan.selectors.docsBrowserRequired) required.push('docs-browser-' + suffix + '-attempt-' + attempt);
  if (plan.selectors.packageArtifactsRequired) required.push('package-validation-' + suffix + '-attempt-' + attempt);
  if (plan.selectors.browserRequired) {
    if (plan.browserExecution === 'grouped') {
      required.push('browser-evidence-grouped-' + suffix + '-attempt-' + attempt, 'validation-metrics-browser-grouped-' + suffix + '-attempt-' + attempt);
    } else {
      required.push('validation-metrics-browser-prerequisites-' + suffix + '-attempt-' + attempt);
      for (const scope of plan.browserScopes) {
        required.push('browser-evidence-' + scope.port + '-' + suffix + '-attempt-' + attempt, 'validation-metrics-browser-' + scope.port + '-' + suffix + '-attempt-' + attempt);
      }
    }
  }
  const admittedIds = new Set();
  for (const name of required) {
    const matches = artifacts.filter(item => item.name === name);
    assert.equal(matches.length, 1, 'missing or ambiguous evidence artifact: ' + name);
    const artifact = matches[0];
    assert.ok(validId(artifact.id) && artifact.expired === false && artifact.size_in_bytes > 0 && /^sha256:[a-f0-9]{64}$/.test(artifact.digest ?? ''), 'invalid evidence artifact: ' + name);
    assert.ok(!admittedIds.has(String(artifact.id)), 'aliased evidence artifact identity: ' + name);
    admittedIds.add(String(artifact.id));
  }
  return required.map(name => {
    const artifact = artifacts.find(item => item.name === name);
    return { id: artifact.id, name, digest: artifact.digest };
  });
}

export function verifyProducerIds(artifacts, planId, summaryId) {
  assert.ok(validId(planId) && validId(summaryId) && String(planId) !== String(summaryId), 'invalid or aliased producer IDs');
  assert.equal(String(artifacts[0]?.id), String(planId), 'plan producer ID mismatch');
  assert.equal(String(artifacts[1]?.id), String(summaryId), 'summary producer ID mismatch');
}

export function makeReceipt({ plan, report, candidate, tree, parents, currentBase, prHead, number, repository, runId, attempt, results }) {
  assert.ok([candidate, tree, currentBase, prHead, ...parents].every(validSha), 'invalid candidate identity');
  assert.ok(validId(number) && validId(runId) && validId(attempt), 'invalid run or PR identity');
  assert.ok(repository && results.every(result => result === 'success') && results.length === 3, 'required admission did not pass');
  assert.deepEqual(parents, [currentBase, prHead], 'candidate is stale or not the exact two-parent integration');
  assert.equal(plan.mode, 'pr');
  assert.equal(plan.baseRevision, currentBase);
  assert.equal(plan.headRevision, candidate);
  assert.equal(report.revision, candidate);
  assert.equal(report.baseRevision, currentBase);
  assert.equal(report.runId, String(runId));
  assert.equal(report.runAttempt, String(attempt));
  assert.equal(report.result, 'pass');
  return { schema: 1, repository, number: Number(number), runId: String(runId), attempt: Number(attempt), candidate, tree, base: currentBase, prHead, planFingerprint: planFingerprint(plan), compilerEnvironment: report.validation?.compilerEnvironment ?? null };
}
// Consolidated admission independently proves policy and selected evidence
// before issuing a receipt. Main verifies the successful pr-admission job
// from the same run/attempt.
export function verifyReadinessEvidence(plan, report, recomputed, context) {
  verifyPolicy(plan, report, recomputed, context);
  verifyEvidence(plan, report, context);
  return ['success', 'success', context.targetedResult];
}

// GitHub owns queue membership and invalidates stale groups. Verify the exact
// event, active ref, checkout tree and combined plan; do not impose ordinary
// PR two-parent/current-main equality on speculative groups.
export function makeMergeGroupReceipt({ plan, report, group, candidate, tree, activeHead, runRef, repository, runId, attempt, results }) {
  assert.ok(group && [group.base_sha, group.head_sha, candidate, tree, activeHead].every(validSha), 'invalid group identity');
  assert.notEqual(group.base_sha, candidate);
  assert.equal(group.head_sha, candidate);
  assert.equal(activeHead, candidate, 'queue group was replaced or removed');
  const normalize = ref => typeof ref === 'string' && ref.startsWith('refs/heads/') ? ref : 'refs/heads/' + ref;
  const baseRef = normalize(group.base_ref);
  const headRef = normalize(group.head_ref);
  assert.ok(typeof group.base_ref === 'string' && group.base_ref && typeof group.head_ref === 'string' && group.head_ref, 'missing group refs');
  assert.ok(headRef.startsWith('refs/heads/gh-readonly-queue/' + baseRef.slice('refs/heads/'.length) + '/'), 'unexpected queue ref');
  assert.equal(headRef, runRef, 'queue ref mismatch');
  assert.ok(validId(runId) && validId(attempt) && repository && results.length === 3 && results.every(result => result === 'success'), 'required admission did not pass');
  assert.equal(plan.mode, 'merge-group');
  assert.equal(plan.baseRevision, group.base_sha);
  assert.equal(plan.headRevision, candidate);
  assert.equal(report.mode, 'merge-group');
  assert.equal(report.revision, candidate);
  assert.equal(report.baseRevision, group.base_sha);
  assert.equal(report.runId, String(runId));
  assert.equal(report.runAttempt, String(attempt));
  assert.equal(report.result, 'pass');
  return { schema: 1, kind: 'merge-group', repository, runId: String(runId), attempt: Number(attempt), candidate, tree, base: group.base_sha, baseRef, headRef, planFingerprint: planFingerprint(plan) };
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  const env = process.env;
  const plan = JSON.parse(readFileSync('test-results/admission-plan/semantic-impact.json', 'utf8'));
  const report = JSON.parse(readFileSync('test-results/admission-summary/validation-summary.json', 'utf8'));
  const api = env.GITHUB_API_URL + '/repos/' + env.GITHUB_REPOSITORY;
  const get = async endpoint => {
    const response = await fetch(api + endpoint, {
      headers: { Authorization: 'Bearer ' + env.GH_TOKEN, Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error('Cannot verify current integration evidence: ' + response.status);
    return response.json();
  };
  const candidate = git('rev-parse', 'HEAD');
  assert.equal(candidate, env.GITHUB_SHA);
  const tree = git('rev-parse', 'HEAD^{tree}');
  const recomputed = JSON.parse(readFileSync('test-results/admission-recomputed.json', 'utf8'));
  const results = verifyReadinessEvidence(plan, report, recomputed, {
    mode: env.GITHUB_EVENT_NAME === 'merge_group' ? 'merge-group' : 'pr',
    revision: candidate, runId: env.GITHUB_RUN_ID, runAttempt: env.GITHUB_RUN_ATTEMPT,
    targetedResult: env.TARGETED_RESULT,
  });
  const shared = { plan, report, candidate, tree, repository: env.GITHUB_REPOSITORY, runId: env.GITHUB_RUN_ID, attempt: env.GITHUB_RUN_ATTEMPT, results };
  let receipt;
  if (env.GITHUB_EVENT_NAME === 'merge_group') {
    const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8'));
    assert.equal(event.action, 'checks_requested');
    assert.equal(event.repository.full_name, env.GITHUB_REPOSITORY);
    const group = event.merge_group;
    resolveMergeGroupValidationBase(group.base_sha, candidate);
    const ref = group.head_ref.startsWith('refs/heads/') ? group.head_ref.slice('refs/heads/'.length) : group.head_ref;
    const activeHead = (await get('/git/ref/heads/' + ref.split('/').map(encodeURIComponent).join('/'))).object?.sha;
    receipt = makeMergeGroupReceipt({ ...shared, group, activeHead, runRef: env.GITHUB_REF });
  } else {
    assert.equal(env.GITHUB_EVENT_NAME, 'pull_request');
    const pr = await get('/pulls/' + Number(env.PR_NUMBER));
    assert.equal(pr.state, 'open');
    assert.equal(pr.head.sha, env.PR_HEAD_SHA, 'PR head changed during execution');
    assert.equal(pr.base.ref, env.BASE_REF);
    const currentBase = (await get('/git/ref/heads/' + env.BASE_REF.split('/').map(encodeURIComponent).join('/'))).object?.sha;
    const [commit, ...parents] = git('rev-list', '--parents', '-n', '1', candidate).split(' ');
    assert.equal(commit, candidate);
    receipt = makeReceipt({ ...shared, parents, currentBase, prHead: env.PR_HEAD_SHA, number: env.PR_NUMBER });
  }
  const inventory = await get('/actions/runs/' + Number(env.GITHUB_RUN_ID) + '/artifacts?per_page=100');
  assert.ok(inventory.total_count <= inventory.artifacts.length, 'incomplete evidence artifact inventory');
  receipt.artifacts = verifyArtifactInventory(plan, inventory.artifacts, env.GITHUB_RUN_ATTEMPT);
  verifyProducerIds(receipt.artifacts, env.PLAN_ID, env.SUMMARY_ID);
  writeFileSync('test-results/integration-receipt.json', JSON.stringify(receipt, null, 2) + '\n');
  console.log('Exact integration receipt issued: ' + candidate);
}
