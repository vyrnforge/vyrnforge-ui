import { appendFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const validSha = (sha) => /^[a-f0-9]{40}$/.test(sha ?? '');
const validId = (id) => /^\d+$/.test(String(id ?? ''));
const artifactName = (sha) => 'vyrnforge-docs-next-' + sha;
const legacyUploadStep = 'Upload validated documentation for promotion';
const attemptUploadStep = 'Upload validated documentation for promotion (attempt-scoped)';

export function requireMainRun(run, expectedHeadSha) {
  if (!validId(run.id) || !validSha(expectedHeadSha) ||
      run.path !== '.github/workflows/main.yml' || !['push', 'workflow_dispatch'].includes(run.event) ||
      run.status !== 'completed' || run.conclusion !== 'success' || run.head_branch !== 'main' ||
      run.head_sha !== expectedHeadSha) {
    throw new Error('Not an exact successful Main Validation run: ' + run.id);
  }
  return run;
}

const delay = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

async function exactArtifact(get, run, wait, log) {
  // A completed successful Main may briefly expose inconsistent step metadata.
  // Re-read the complete producer job, never infer success from artifact presence.
  // Partial reruns can retain a Pages job from an earlier workflow attempt.
  let page;
  let upload;
  let inconsistent = false;
  for (const pause of [0, 1000, 2000, 4000, 8000, 16000]) {
    if (pause) await wait(pause);
    const jobs = await get('/actions/runs/' + run.id + '/jobs?filter=latest&per_page=100');
    if (!Array.isArray(jobs.jobs) || jobs.total_count > jobs.jobs.length) throw new Error('Incomplete Main job inventory');
    const pages = jobs.jobs.filter((job) => job.name === 'targeted-validation / pages');
    if (pages.length !== 1) throw new Error('Cannot establish documentation selection for Main ' + run.id);
    [page] = pages;
    if (page.conclusion === 'skipped' && !inconsistent) return null;
    upload = page.steps?.filter((step) => [legacyUploadStep, attemptUploadStep].includes(step.name));
    if (page.conclusion !== 'success' || upload?.length !== 1) {
      throw new Error('Missing expected validated docs artifact or unproven skip: ' + run.id);
    }
    if (upload[0].conclusion === 'skipped' && !inconsistent) return null;
    if (upload[0].conclusion === 'success') break;
    inconsistent = true;
    log('Inconsistent successful Main Pages job/upload conclusion: ' + run.id + ' ' + String(upload[0].conclusion));
  }
  if (upload[0].conclusion !== 'success') {
    throw new Error('Missing expected validated docs artifact or unproven skip: ' + run.id);
  }
  const attempt = page.run_attempt;
  if (!Number.isSafeInteger(attempt) || attempt < 1 ||
      !Number.isSafeInteger(run.run_attempt) || attempt > run.run_attempt) {
    throw new Error('Cannot establish validated docs producer attempt: ' + run.id);
  }
  // Older workflow revisions cannot identify a re-executed producer's
  // artifact by attempt. Require a fresh Main run rather than guessing.
  const scoped = upload[0].name === attemptUploadStep;
  if (!scoped && attempt !== 1) {
    throw new Error('Legacy docs upload was rerun; fresh Main Validation required: ' + run.id);
  }
  const expectedName = artifactName(run.head_sha) + (scoped ? '-attempt-' + attempt : '');
  const result = await get('/actions/runs/' + run.id + '/artifacts?per_page=100');
  if (!Array.isArray(result.artifacts) || result.total_count > result.artifacts.length) {
    throw new Error('Incomplete artifact inventory for Main Validation ' + run.id);
  }
  const matches = result.artifacts.filter((artifact) => artifact.name === expectedName);
  if (matches.length > 1) throw new Error('Ambiguous validated docs artifact');
  const artifact = matches[0];
  if (!artifact) throw new Error('Missing expected validated docs artifact or unproven skip: ' + run.id);
  if (artifact.expired || !validId(artifact.id)) {
    throw new Error('Latest validated docs artifact expired or invalid: ' + run.id);
  }
  return artifact;
}

export async function resolvePromotion(get, { runId, expectedHeadSha, manual = false, probe = false }, { wait = delay, log = console.log } = {}) {
  if (!validId(runId) || !validSha(expectedHeadSha)) throw new Error('Invalid promotion request');
  const trigger = requireMainRun(await get('/actions/runs/' + runId), expectedHeadSha);
  if (String(trigger.id) !== String(runId)) throw new Error('Main run ID mismatch');
  const original = await exactArtifact(get, trigger, wait, log);
  if (probe) {
    if (manual && !original) throw new Error('Requested run has no validated docs artifact');
    return original ? { run: trigger, artifact: original } : null;
  }
  // Run only while holding the deployment concurrency group, after environment
  // admission. A superseded queued job can promote the newer artifact instead.
  const main = await get('/git/ref/heads/main');
  const head = main.object?.sha;
  if (!validSha(head)) throw new Error('Cannot establish current main');
  const isAncestor = async (sha, descendant) => {
    if (sha === descendant) return true;
    const comparison = await get('/compare/' + sha + '...' + descendant);
    return comparison.status === 'ahead' && comparison.merge_base_commit?.sha === sha;
  };
  if (!await isAncestor(trigger.head_sha, head)) throw new Error('Requested revision is not on current main history');
  const history = await get('/actions/workflows/main.yml/runs?branch=main&status=success&per_page=100');
  if (!Array.isArray(history.workflow_runs) || !history.workflow_runs.some((run) => String(run.id) === String(trigger.id))) {
    throw new Error('Cannot prove complete promotion history back to the triggering run');
  }
  const eligible = history.workflow_runs
    .filter((run) => run.run_number >= trigger.run_number)
    .sort((a, b) => b.run_number - a.run_number);
  for (const item of eligible) {
    const run = requireMainRun(item, item.head_sha);
    if (!await isAncestor(run.head_sha, head)) continue;
    if (!await isAncestor(trigger.head_sha, run.head_sha)) continue;
    const artifact = await exactArtifact(get, run, wait, log);
    if (!artifact) continue; // successful test/maintenance-only Main
    if (manual && String(run.id) !== String(trigger.id)) {
      throw new Error('Requested artifact is superseded by Main Validation ' + run.id);
    }
    return { run, artifact };
  }
  throw new Error('No current, unexpired, validated documentation artifact');
}

// Upload finalization can precede artifact-list visibility. Require two
// consecutive exact observations before invoking the official deployment
// action. REST visibility is a readiness signal, not a guarantee about the
// deployment action's separate internal artifact service.
export async function waitForPagesUpload(get, { runId, runAttempt, uploadedId, name }, {
  wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); }),
  log = console.log,
} = {}) {
  if (!validId(runId) || !validId(runAttempt) || Number(runAttempt) < 1 || !validId(uploadedId) ||
      name !== 'github-pages-' + runId + '-' + runAttempt) {
    throw new Error('Invalid Pages upload readiness request');
  }
  const endpoint = '/actions/runs/' + runId + '/artifacts?per_page=100&name=' + encodeURIComponent(name);
  let seen = false;
  for (const delay of [0, 1000, 2000, 4000, 8000, 16000, 16000, 16000]) {
    if (delay) await wait(delay);
    const result = await get(endpoint);
    if (!Array.isArray(result.artifacts) || !Number.isSafeInteger(result.total_count) ||
        result.total_count < 0 || result.total_count > 100 || result.artifacts.length > 100) {
      throw new Error('Malformed or oversized Pages upload artifact inventory');
    }
    const matches = result.artifacts.filter((item) => item.name === name);
    if (matches.length > 1) throw new Error('Ambiguous Pages upload artifact');
    const artifact = matches[0];
    if (artifact && (String(artifact.id) !== String(uploadedId) || artifact.expired !== false ||
        !Number.isSafeInteger(artifact.size_in_bytes) || artifact.size_in_bytes <= 0)) {
      throw new Error('Pages upload artifact identity, expiration or size mismatch: ' + name);
    }
    // A transient count/list disagreement is not a complete observation.
    // Discard it and require two fresh consecutive complete observations.
    if (result.total_count !== result.artifacts.length) {
      seen = false;
      log('Inconsistent Pages upload inventory: ' + name + ' count=' + result.total_count + ' listed=' + result.artifacts.length);
      continue;
    }
    if (!artifact) {
      seen = false;
      log('Pages upload not visible yet: ' + name);
      continue;
    }
    if (seen) {
      log('Exact Pages upload ready: ' + name + ' ' + uploadedId);
      return artifact;
    }
    seen = true;
    log('Pages upload visible; confirming stable identity: ' + name);
  }
  throw new Error('Pages upload did not become consistently visible: ' + name);
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const mode = process.argv[2];
  if (!['probe', 'promote', 'wait-for-upload'].includes(mode)) throw new Error('Expected probe, promote or wait-for-upload');
  const api = process.env.GITHUB_API_URL + '/repos/' + process.env.GITHUB_REPOSITORY;
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: 'Bearer ' + process.env.GH_TOKEN,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const request = async (path) => {
    const response = await fetch(api + path, { headers, signal: AbortSignal.timeout(mode === 'wait-for-upload' ? 10_000 : 60_000) });
    if (!response.ok) throw new Error(path + ' failed: ' + response.status);
    return response;
  };
  const get = async (path) => (await request(path)).json();
  if (mode === 'wait-for-upload') {
    await waitForPagesUpload(get, {
      runId: process.env.GITHUB_RUN_ID,
      runAttempt: process.env.GITHUB_RUN_ATTEMPT,
      uploadedId: process.env.UPLOADED_ARTIFACT_ID,
      name: process.env.PAGES_ARTIFACT_NAME,
    });
  } else {
    const selected = await resolvePromotion(get, {
      runId: process.env.RUN_ID,
      expectedHeadSha: process.env.EXPECTED_HEAD_SHA,
      manual: process.env.MANUAL === 'true',
      probe: mode === 'probe',
    });
    appendFileSync(process.env.GITHUB_OUTPUT, 'found=' + Boolean(selected) + '\n');
    if (selected) {
      const { run, artifact } = selected;
      console.log('Selected exact Main artifact: ' + run.id + ' ' + run.head_sha + ' ' + artifact.id);
      appendFileSync(process.env.GITHUB_OUTPUT, 'run_id=' + run.id + '\nhead_sha=' + run.head_sha + '\n');
      if (mode === 'promote') {
        const bytes = Buffer.from(await (await request('/actions/artifacts/' + artifact.id + '/zip')).arrayBuffer());
        if (artifact.digest && artifact.digest !== 'sha256:' + createHash('sha256').update(bytes).digest('hex')) {
          throw new Error('Validated documentation artifact digest mismatch');
        }
        writeFileSync('validated-docs.zip', bytes);
      }
    }
  }
}
