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
  return { schema: 1, repository, number: Number(number), runId: String(runId), attempt: Number(attempt), candidate, tree, base: currentBase, prHead, planFingerprint: planFingerprint(plan) };
}
if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  const env = process.env;
  const plan = JSON.parse(readFileSync('test-results/admission-plan/semantic-impact.json', 'utf8'));
  const report = JSON.parse(readFileSync('test-results/admission-summary/validation-summary.json', 'utf8'));
  const response = await fetch(env.GITHUB_API_URL + '/repos/' + env.GITHUB_REPOSITORY + '/git/ref/heads/' + env.BASE_REF.split('/').map(encodeURIComponent).join('/'), {
    headers: { Authorization: 'Bearer ' + env.GH_TOKEN, Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error('Cannot verify current target branch: ' + response.status);
  const currentBase = (await response.json()).object?.sha;
  const candidate = git('rev-parse', 'HEAD');
  assert.equal(candidate, env.GITHUB_SHA);
  const [commit, ...parents] = git('rev-list', '--parents', '-n', '1', candidate).split(' ');
  assert.equal(commit, candidate);
  const receipt = makeReceipt({ plan, report, candidate, tree: git('rev-parse', 'HEAD^{tree}'), parents, currentBase,
    prHead: env.PR_HEAD_SHA, number: env.PR_NUMBER, repository: env.GITHUB_REPOSITORY,
    runId: env.GITHUB_RUN_ID, attempt: env.GITHUB_RUN_ATTEMPT,
    results: [env.POLICY_RESULT, env.EVIDENCE_RESULT, env.TARGETED_RESULT] });
  writeFileSync('test-results/integration-receipt.json', JSON.stringify(receipt, null, 2) + '\n');
  console.log('Exact integration receipt issued: ' + candidate);
}
