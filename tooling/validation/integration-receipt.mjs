import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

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
  const required = [
    'semantic-impact-pr-attempt-' + attempt,
    'validation-summary-pr-attempt-' + attempt,
  ];
  if (plan.selectors.docsBrowserRequired) required.push('docs-browser-pr-attempt-' + attempt);
  if (plan.selectors.packageArtifactsRequired) required.push('package-validation-pr-attempt-' + attempt);
  if (plan.selectors.browserRequired) {
    if (plan.browserExecution === 'grouped') {
      required.push('browser-evidence-grouped-pr-attempt-' + attempt, 'validation-metrics-browser-grouped-pr-attempt-' + attempt);
    } else {
      required.push('validation-metrics-browser-prerequisites-pr-attempt-' + attempt);
      for (const scope of plan.browserScopes) {
        required.push('browser-evidence-' + scope.port + '-pr-attempt-' + attempt, 'validation-metrics-browser-' + scope.port + '-pr-attempt-' + attempt);
      }
    }
  }
  for (const name of required) {
    const matches = artifacts.filter(item => item.name === name);
    assert.equal(matches.length, 1, 'missing or ambiguous evidence artifact: ' + name);
    const artifact = matches[0];
    assert.ok(validId(artifact.id) && artifact.expired === false && artifact.size_in_bytes > 0 && /^sha256:[a-f0-9]{64}$/.test(artifact.digest ?? ''), 'invalid evidence artifact: ' + name);
  }
  return required.map(name => {
    const artifact = artifacts.find(item => item.name === name);
    return { id: artifact.id, name, digest: artifact.digest };
  });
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
  const pr = await get('/pulls/' + Number(env.PR_NUMBER));
  assert.equal(pr.state, 'open');
  assert.equal(pr.head.sha, env.PR_HEAD_SHA, 'PR head changed during execution');
  assert.equal(pr.base.ref, env.BASE_REF);
  const currentBase = (await get('/git/ref/heads/' + env.BASE_REF.split('/').map(encodeURIComponent).join('/'))).object?.sha;
  const candidate = git('rev-parse', 'HEAD');
  assert.equal(candidate, env.GITHUB_SHA);
  const [commit, ...parents] = git('rev-list', '--parents', '-n', '1', candidate).split(' ');
  assert.equal(commit, candidate);
  const receipt = makeReceipt({ plan, report, candidate, tree: git('rev-parse', 'HEAD^{tree}'), parents, currentBase,
    prHead: env.PR_HEAD_SHA, number: env.PR_NUMBER, repository: env.GITHUB_REPOSITORY,
    runId: env.GITHUB_RUN_ID, attempt: env.GITHUB_RUN_ATTEMPT,
    results: [env.POLICY_RESULT, env.EVIDENCE_RESULT, env.TARGETED_RESULT] });
  const inventory = await get('/actions/runs/' + Number(env.GITHUB_RUN_ID) + '/artifacts?per_page=100');
  assert.ok(inventory.total_count <= inventory.artifacts.length, 'incomplete evidence artifact inventory');
  receipt.artifacts = verifyArtifactInventory(plan, inventory.artifacts, env.GITHUB_RUN_ATTEMPT);
  writeFileSync('test-results/integration-receipt.json', JSON.stringify(receipt, null, 2) + '\n');
  console.log('Exact integration receipt issued: ' + candidate);
}
