import { strict as assert } from 'node:assert';
import { test } from 'vitest';
import { makeReceipt, planFingerprint, verifyArtifactInventory } from './integration-receipt.mjs';
import { reuseEligible, verifyReusable } from './main-reuse.mjs';

function fixture(overrides = {}) {
  const [base, prHead, candidateSha, tree, sha] = ['a', 'b', 'c', 'd', 'e'].map(x => x.repeat(40));
  const repository = 'example/ui';
  const plan = { mode: 'main', headRevision: sha, baseRevision: base, repositoryWide: false, changedPaths: ['packages/react/test/components/button/api.types.ts'], typeOnlyProjects: ['@vyrnforge/react'], selectors: { componentsRequired: true, docsRequired: false, browserRequired: false, packageArtifactsRequired: false, releaseRequired: false }, ...overrides };
  const prPlan = { ...plan, mode: 'pr', headRevision: candidateSha };
  const receipt = makeReceipt({ plan: prPlan, report: { revision: candidateSha, baseRevision: base, runId: '12', runAttempt: '1', result: 'pass' },
    candidate: candidateSha, tree, parents: [base, prHead], currentBase: base, prHead, number: 1, repository, runId: '12', attempt: '1', results: ['success', 'success', 'success'] });
  const environment = { imageOS: 'ubuntu24', imageVersion: '20261216.1.0', platform: 'linux', arch: 'x64', node: 'v26.1.0', packageManager: 'pnpm@12.16.1' };
  receipt.compilerEnvironment = environment;
  const artifacts = ['semantic-impact-pr-attempt-1', 'validation-summary-pr-attempt-1'].map((name, index) => ({ id: index + 1, name, expired: false, size_in_bytes: 10, digest: 'sha256:' + 'a'.repeat(64) }));
  receipt.artifacts = verifyArtifactInventory(plan, artifacts, 1);
  const run = { id: 12, run_attempt: 1, path: '.github/workflows/ci.yml', event: 'pull_request', status: 'completed', conclusion: 'success', head_sha: prHead, head_repository: { full_name: repository }, pull_requests: [{ number: 1 }] };
  const pr = { number: 1, merged: true, merge_commit_sha: sha, base: { ref: 'main', repo: { full_name: repository } }, head: { sha: prHead, repo: { full_name: repository } } };
  const jobs = ['pr-admission'].map(name => ({ name, conclusion: 'success', run_attempt: 1 }));
  return { plan, receipt, run, pr, jobs, candidate: { sha: candidateSha, tree: { sha: tree }, parents: [{ sha: base }, { sha: prHead }] }, main: { sha, parent: base, tree, validatedBase: base }, repository, artifacts, environment };
}

test('exact squash tree, current parent and complete admission allow reuse', () => {
  const f = fixture();
  assert.equal(verifyReusable(f), true);
  assert.equal(f.receipt.planFingerprint, planFingerprint(f.plan));
});
test('reuse rejects stale/missing/cancelled/wrong candidate or policy input', () => {
  for (const mutate of [
    f => { f.main.validatedBase = 'f'.repeat(40); },
    f => { f.main.tree = 'f'.repeat(40); },
    f => { f.candidate.parents.reverse(); },
    f => { f.pr.head.repo.full_name = 'fork/ui'; },
    f => { f.pr.merged = false; },
    f => { f.run.conclusion = 'cancelled'; },
    f => { delete f.run.pull_requests; },
    f => { f.run.pull_requests = [{ number: 2 }]; },
    f => { f.run.pull_requests = []; f.receipt.number = 2; },
    f => { f.run.pull_requests = []; f.candidate.parents[1].sha = 'f'.repeat(40); },
    f => { f.jobs.pop(); },
    f => { f.jobs.push({ ...f.jobs[0] }); },
    f => { f.jobs = ['policy-integrity', 'applicable-change-evidence', 'candidate-integration-readiness'].map(name => ({ name, conclusion: 'success', run_attempt: 1 })); },
    f => { f.jobs[0].conclusion = 'skipped'; },
    f => { f.jobs[0].conclusion = 'cancelled'; },
    f => { f.jobs[0].run_attempt = 2; },
    f => { f.jobs[0].conclusion = 'failure'; },
    f => { f.plan.selectors.docsRequired = true; },
    f => { f.plan.selectors.packageArtifactsRequired = true; },
    f => { f.plan.selectors.releaseRequired = true; },
    f => { f.plan.selectors.browserRequired = true; },
    f => { f.plan.typeOnlyProjects = null; },
    f => { f.environment = { ...f.environment, imageVersion: '20261216.2.0' }; },
    f => { f.receipt.compilerEnvironment = null; },
    f => { f.plan.changedPaths.push('.github/workflows/ci.yml'); },
    f => { f.plan.repositoryWide = true; },
    f => { f.receipt.attempt = 2; },
    f => { f.receipt.candidate = 'f'.repeat(40); },
    f => { f.artifacts.pop(); },
    f => { f.artifacts[0].expired = true; },
    f => { f.artifacts[0].digest = 'sha256:' + 'b'.repeat(64); },
  ]) {
    const f = fixture(); mutate(f);
    assert.throws(() => verifyReusable(f));
  }
  const f = fixture();
  assert.equal(reuseEligible(f.plan, f.main.parent, 'f'.repeat(40)), false);
});

test('closed PR association inventory may be empty only with exact merged PR and candidate proof', () => {
  const f = fixture();
  f.run.pull_requests = [];
  assert.equal(verifyReusable(f), true);
  f.pr.merge_commit_sha = 'f'.repeat(40);
  assert.throws(() => verifyReusable(f));
});

test('isolated package test evidence is eligible only for exact test leaves', () => {
  const f = fixture();
  f.plan.typeOnlyProjects = null;
  f.plan.changedPaths = ['packages/react/test/button.test.mjs'];
  f.plan.packageTestFiles = { react: [...f.plan.changedPaths] };
  assert.equal(reuseEligible(f.plan, f.main.parent, f.main.validatedBase), true);
  f.plan.changedPaths.push('packages/react/src/index.ts');
  assert.equal(reuseEligible(f.plan, f.main.parent, f.main.validatedBase), false);
});

function packageFixture() {
  const file = 'packages/react/test/button.test.mjs';
  return fixture({ typeOnlyProjects: null, changedPaths: [file], packageTestFiles: { react: [file] } });
}

test('isolated package test reuse requires a matching receipt and complete producer provenance', () => {
  assert.equal(verifyReusable(packageFixture()), true);
  for (const mutate of [
    f => { f.plan.packageTestFiles.react.push(f.plan.changedPaths[0]); },
    f => { f.plan.changedPaths.push(f.plan.changedPaths[0]); },
    f => { f.plan.packageTestFiles.react = ['packages/vue/test/button.test.mjs']; },
    f => { f.plan.changedPaths.push('packages/react/test/helper.mjs'); },
    f => { f.plan.selectors.componentLintOnly = true; },
    f => { f.plan.ssrOnlyPackages = ['react']; },
    f => { f.receipt.compilerEnvironment = null; },
    f => { f.environment = { ...f.environment, node: 'v25.0.0' }; },
    f => { f.jobs[0].conclusion = 'cancelled'; },
    f => { f.artifacts[1].expired = true; },
    f => { f.main.tree = 'f'.repeat(40); },
  ]) {
    const f = packageFixture();
    mutate(f);
    assert.throws(() => verifyReusable(f));
  }
});
