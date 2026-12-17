import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { planFingerprint, validId, validSha, verifyArtifactInventory } from './integration-receipt.mjs';
import { createSemanticImpact } from '../impact/plan.mjs';
import { compilerEnvironment } from './compiler-environment.mjs';
import { changedPathsFromGit, modifiedPathsFromGit } from '../impact/git-changes.mjs';

// Reuse never applies to changes to the execution/trust policy, uncertain
// repository-wide inputs, or the cumulative recovery interval. Product
// and docs code may be reused only through exact full tree equivalence.
export function isolatedPackageEvidence(plan) {
  if (plan.selectors.componentLintOnly || plan.ssrOnlyPackages || plan.typeOnlyProjects) return false;
  const scope = plan.packageTestFiles;
  if (!scope || typeof scope !== 'object' || Array.isArray(scope)) return false;
  const entries = Object.entries(scope);
  if (!entries.length || !entries.every(([owner, files]) =>
    /^[a-z][a-z-]*$/.test(owner) && Array.isArray(files) && files.length > 0 &&
    files.every(file => typeof file === 'string' && file.startsWith('packages/' + owner + '/test/') && file.endsWith('.test.mjs')))) return false;
  const files = entries.flatMap(([, files]) => files);
  const selected = new Set(files);
  const changed = new Set(plan.changedPaths);
  return selected.size === files.length && changed.size === plan.changedPaths.length &&
    selected.size === changed.size && [...changed].every(file => selected.has(file));
}
export function reuseEligible(plan, parent, validatedBase) {
  return validSha(parent) && parent === validatedBase && plan.baseRevision === parent &&
    plan.mode === 'main' && !plan.repositoryWide && plan.changedPaths.length > 0 &&
    (Array.isArray(plan.typeOnlyProjects) && plan.typeOnlyProjects.length > 0 || isolatedPackageEvidence(plan)) && plan.selectors.componentsRequired === true &&
    ['packageArtifactsRequired', 'releaseRequired', 'docsRequired', 'browserRequired'].every(key => plan.selectors[key] === false) &&
    plan.changedPaths.every(file => /^(?:product\/|packages\/|apps\/docs\/|documentation\/|\.changeset\/)/.test(file));
}
export function verifyReusable({ plan, receipt, run, pr, jobs, candidate, main, repository, artifacts, environment }) {
  assert.ok(reuseEligible(plan, main.parent, main.validatedBase), 'cumulative or policy recovery required');
  assert.equal(receipt.schema, 1);
  assert.ok(environment && receipt.compilerEnvironment, 'missing compiler environment');
  assert.deepEqual(receipt.compilerEnvironment, environment, 'material compiler environment changed');
  assert.equal(receipt.repository, repository);
  assert.equal(receipt.number, pr.number);
  assert.equal(pr.merged, true);
  assert.equal(pr.merge_commit_sha, main.sha);
  assert.equal(pr.base.ref, 'main');
  assert.equal(pr.base.repo.full_name, repository);
  assert.equal(pr.head.repo.full_name, repository, 'fork evidence not admitted for reuse');
  assert.equal(pr.head.sha, receipt.prHead);
  assert.equal(run.path, '.github/workflows/ci.yml');
  assert.equal(run.event, 'pull_request');
  assert.equal(run.status, 'completed');
  assert.equal(run.conclusion, 'success');
  assert.equal(run.head_repository?.full_name, repository);
  assert.equal(run.head_sha, receipt.prHead);
  assert.equal(String(run.id), receipt.runId);
  assert.equal(run.run_attempt, receipt.attempt);
  // GitHub returns [] for closed/merged PRs (observed in actual successful
  // runs 49758052646 and 49760320215). An absent or contradictory association
  // remains invalid; empty is allowed only with the exact merged PR record,
  // same-repository head, immutable event receipt and candidate parents/tree
  // verified by the surrounding assertions.
  assert.ok(Array.isArray(run.pull_requests), 'missing run PR association inventory');
  if (run.pull_requests.length) {
    assert.ok(run.pull_requests.some(item => item.number === pr.number), 'run not associated with merged PR');
  }
  assert.equal(receipt.base, main.parent);
  assert.equal(receipt.tree, main.tree);
  assert.equal(candidate.sha, receipt.candidate);
  assert.equal(candidate.tree.sha, main.tree);
  assert.deepEqual(candidate.parents.map(parent => parent.sha), [main.parent, pr.head.sha]);
  assert.equal(receipt.planFingerprint, planFingerprint(plan));
  assert.deepEqual(receipt.artifacts, verifyArtifactInventory(plan, artifacts, run.run_attempt), 'retained artifact provenance mismatch');
  // Schema-1 receipts from earlier runs remain reusable only if the actual
  // consolidated admission already ran. Legacy-only runs recover independently.
  const admission = jobs.filter(job => job.name === 'pr-admission');
  assert.equal(admission.length, 1, 'missing or ambiguous pr-admission');
  assert.equal(admission[0].conclusion, 'success', 'failed pr-admission');
  assert.equal(admission[0].run_attempt, run.run_attempt, 'stale admission attempt');
  return true;
}
if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const env = process.env;
  const api = env.GITHUB_API_URL + '/repos/' + env.GITHUB_REPOSITORY;
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  const request = async endpoint => {
    const response = await fetch(api + endpoint, { headers: { Authorization: 'Bearer ' + env.GH_TOKEN, Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error('GitHub evidence lookup failed: ' + response.status);
    return response;
  };
  const get = async endpoint => (await request(endpoint)).json();
  let admitted = '';
  try {
    const sha = git('rev-parse', 'HEAD');
    assert.equal(sha, env.GITHUB_SHA);
    const main = { sha, parent: git('rev-parse', 'HEAD^1'), tree: git('rev-parse', 'HEAD^{tree}'), validatedBase: env.VALIDATED_BASE };
    const changed = changedPathsFromGit(main.parent, sha);
    const plan = createSemanticImpact(changed, { mode: 'main', modifiedPaths: modifiedPathsFromGit(main.parent, sha) });
    plan.baseRevision = main.parent;
    plan.headRevision = sha;
    assert.ok(reuseEligible(plan, main.parent, main.validatedBase));
    const prs = await get('/commits/' + sha + '/pulls?per_page=100');
    const matching = prs.filter(pr => pr.merged_at && pr.merge_commit_sha === sha && pr.base.ref === 'main');
    assert.equal(matching.length, 1, 'ambiguous or missing merged PR');
    const pr = await get('/pulls/' + matching[0].number);
    assert.ok(validSha(pr.head.sha));
    const runs = await get('/actions/workflows/ci.yml/runs?event=pull_request&status=success&head_sha=' + pr.head.sha + '&per_page=100');
    assert.ok(Array.isArray(runs.workflow_runs) && runs.total_count <= runs.workflow_runs.length, 'incomplete run inventory');
    for (const run of runs.workflow_runs) {
      try {
        assert.ok(validId(run.id) && validId(run.run_attempt));
        const inventory = await get('/actions/runs/' + run.id + '/artifacts?per_page=100');
        assert.ok(inventory.total_count <= inventory.artifacts.length);
        const matches = inventory.artifacts.filter(artifact => artifact.name === 'integration-receipt-pr-attempt-' + run.run_attempt);
        assert.equal(matches.length, 1);
        const artifact = matches[0];
        assert.ok(!artifact.expired && validId(artifact.id) && artifact.size_in_bytes > 0 && artifact.size_in_bytes < 65536);
        const bytes = Buffer.from(await (await request('/actions/artifacts/' + artifact.id + '/zip')).arrayBuffer());
        assert.equal(artifact.digest, 'sha256:' + createHash('sha256').update(bytes).digest('hex'), 'receipt digest missing or mismatched');
        // Read a single JSON member; never extract or execute PR artifacts.
        const dir = mkdtempSync(path.join(tmpdir(), 'vf-receipt-'));
        let receipt;
        try {
          const zip = path.join(dir, 'receipt.zip');
          const { writeFileSync } = await import('node:fs');
          writeFileSync(zip, bytes);
          const list = execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8', maxBuffer: 65536 }).trim();
          assert.equal(list, 'integration-receipt.json');
          receipt = JSON.parse(execFileSync('unzip', ['-p', zip, list], { encoding: 'utf8', maxBuffer: 65536 }));
        } finally { rmSync(dir, { recursive: true, force: true }); }
        assert.ok(validSha(receipt.candidate));
        // Independent immutable provenance lookups need not serialize network latency.
        const [candidate, jobList] = await Promise.all([
          get('/git/commits/' + receipt.candidate),
          get('/actions/runs/' + run.id + '/attempts/' + run.run_attempt + '/jobs?per_page=100'),
        ]);
        assert.ok(jobList.total_count <= jobList.jobs.length);
        verifyReusable({ plan, receipt, run, pr, jobs: jobList.jobs, candidate, main, repository: env.GITHUB_REPOSITORY, artifacts: inventory.artifacts, environment: compilerEnvironment() });
        admitted = String(run.id);
        break;
      } catch (error) { console.log('PR evidence not reusable: ' + error.message); }
    }
  } catch (error) { console.log('Independent Main execution required: ' + error.message); }
  appendFileSync(env.GITHUB_OUTPUT, 'reuse=' + Boolean(admitted) + '\nreceipt_run=' + admitted + '\n');
  console.log(admitted ? 'Reusing exact admission evidence from run ' + admitted : 'No exact receipt; executing independent Main evidence');
}
