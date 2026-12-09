import { expect, it } from 'vitest';
import { resolvePromotion, waitForPagesUpload } from './pages-promotion.mjs';

const sha = (letter) => letter.repeat(40);
const [old, latest, testOnly, divergent] = ['a', 'b', 'c', 'd'].map(sha);
const run = (id, head_sha) => ({
  id, run_number: id, run_attempt: 1, head_sha, path: '.github/workflows/main.yml',
  head_branch: 'main', event: 'push', status: 'completed', conclusion: 'success',
});
const original = run(1, old);
const newer = run(2, latest);
const tests = run(3, testOnly);
const artifact = (r) => ({ id: r.id + 100, name: 'vyrnforge-docs-next-' + r.head_sha, expired: false });

function fixture({ history = [tests, newer, original], artifacts = { 1: [artifact(original)], 2: [artifact(newer)], 3: [] }, trigger = original, skipped = [3], producerAttempts = {}, scoped = [], failed = [] } = {}) {
  return async (path) => {
    if (path === '/actions/runs/1') return trigger;
    if (path === '/git/ref/heads/main') return { object: { sha: testOnly } };
    if (path.startsWith('/actions/workflows/main.yml/runs?')) return { workflow_runs: history };
    const jobMatch = /^\/actions\/runs\/(\d+)\/jobs\?/.exec(path);
    if (jobMatch) return { total_count: 1, jobs: [{ name: 'targeted-validation / pages', conclusion: failed.includes(Number(jobMatch[1])) ? 'failure' : 'success', run_attempt: producerAttempts[Number(jobMatch[1])] ?? 1, steps: [{ name: scoped.includes(Number(jobMatch[1])) ? 'Upload validated documentation for promotion (attempt-scoped)' : 'Upload validated documentation for promotion', conclusion: skipped.includes(Number(jobMatch[1])) ? 'skipped' : 'success' }] }] };
    const match = /^\/actions\/runs\/(\d+)\/artifacts\?/.exec(path);
    if (match) return { artifacts: artifacts[match[1]] ?? [], total_count: (artifacts[match[1]] ?? []).length };
    const comparison = /^\/compare\/([a-f0-9]{40})\.\.\.([a-f0-9]{40})$/.exec(path);
    if (comparison) {
      const chain = [old, latest, testOnly];
      const [a, b] = comparison.slice(1);
      const ahead = chain.includes(a) && chain.indexOf(a) < chain.indexOf(b);
      return { status: ahead ? 'ahead' : 'diverged', merge_base_commit: { sha: ahead ? a : divergent } };
    }
    throw new Error('Unexpected API call: ' + path);
  };
}
const request = { runId: '1', expectedHeadSha: old };
it('selects the newest artifact-bearing successful ancestor even if a newer main has only test evidence', async () => {
  const selected = await resolvePromotion(fixture(), request);
  expect(selected.run.id).toBe(2);
  expect(selected.artifact.id).toBe(102);
});
it('rejects a stale manual promotion rather than silently changing the requested revision', async () => {
  await expect(resolvePromotion(fixture(), { ...request, manual: true })).rejects.toThrow(/superseded/);
});
it('does not allow a divergent or failed run to promote and fails closed on incomplete history', async () => {
  expect((await resolvePromotion(fixture({ history: [run(4, divergent), newer, original] }), request)).run.id).toBe(2);
  await expect(resolvePromotion(fixture({ trigger: { ...original, conclusion: 'failure' } }), request)).rejects.toThrow(/successful Main/);
  await expect(resolvePromotion(fixture({ history: [newer] }), request)).rejects.toThrow(/history/);
});
it('never falls back to an older artifact when a newer known artifact is expired', async () => {
  await expect(resolvePromotion(fixture({ artifacts: { 1: [artifact(original)], 2: [{ ...artifact(newer), expired: true }] } }), request)).rejects.toThrow(/expired/);
});
it('test-only automatic events do not enter the deployment queue; manual missing artifacts fail', async () => {
  const get = fixture({ artifacts: { 1: [] }, skipped: [1, 3] });
  expect(await resolvePromotion(get, { ...request, probe: true })).toBeNull();
  await expect(resolvePromotion(get, { ...request, probe: true, manual: true })).rejects.toThrow(/no validated docs/);
});

it('missing newer docs artifact must not be confused with a proven skipped upload', async () => {
  await expect(resolvePromotion(fixture({ artifacts: { 1: [artifact(original)], 2: [], 3: [] } }), request)).rejects.toThrow(/Missing expected/);
  await expect(resolvePromotion(fixture({ artifacts: { 1: [] } }), { ...request, probe: true })).rejects.toThrow(/Missing expected/);
});
it('accepts successful manually dispatched main recovery evidence', async () => {
  const recovery = { ...newer, event: 'workflow_dispatch' };
  expect((await resolvePromotion(fixture({ history: [tests, recovery, original] }), request)).run.id).toBe(2);
});

const attemptArtifact = (r, attempt) => ({ ...artifact(r), id: r.id * 100 + attempt, name: artifact(r).name + '-attempt-' + attempt });

it('selects the successful producer attempt rather than the latest workflow attempt or an old artifact', async () => {
  const rerun = { ...newer, run_attempt: 3 };
  const get = fixture({
    history: [tests, rerun, original],
    scoped: [2],
    producerAttempts: { 2: 2 },
    artifacts: { 1: [artifact(original)], 2: [attemptArtifact(newer, 1), attemptArtifact(newer, 2)], 3: [] },
  });
  const selected = await resolvePromotion(get, request);
  expect(selected.artifact.id).toBe(202);
  expect(selected.run.run_attempt).toBe(3);
});

it('fails closed if the selected producer artifact is absent or ambiguous', async () => {
  const rerun = { ...newer, run_attempt: 2 };
  for (const candidates of [[attemptArtifact(newer, 1)], [attemptArtifact(newer, 2), { ...attemptArtifact(newer, 2), id: 999 }]]) {
    const get = fixture({ history: [tests, rerun, original], scoped: [2], producerAttempts: { 2: 2 }, artifacts: { 1: [artifact(original)], 2: candidates } });
    await expect(resolvePromotion(get, request)).rejects.toThrow(/Missing expected|Ambiguous/);
  }
});

it('does not promote artifacts left by a failed or skipped producer and rejects ambiguous legacy reruns', async () => {
  const rerun = { ...newer, run_attempt: 2 };
  const history = [tests, rerun, original];
  const artifacts = { 1: [artifact(original)], 2: [artifact(newer)], 3: [] };
  const skipped = await resolvePromotion(fixture({ history, artifacts, skipped: [2, 3] }), request);
  expect(skipped.artifact.id).toBe(101);
  await expect(resolvePromotion(fixture({ history, artifacts, failed: [2] }), request)).rejects.toThrow(/unproven skip/);
  await expect(resolvePromotion(fixture({ history, artifacts, producerAttempts: { 2: 2 } }), request)).rejects.toThrow(/Legacy docs upload was rerun/);
  const retained = await resolvePromotion(fixture({ history, artifacts }), request);
  expect(retained.artifact.id).toBe(102);
});

it('re-reads inconsistent producer upload metadata without accepting an unproven skip or artifact alone', async () => {
  const get = fixture();
  const waits = [];
  const options = { wait: async (ms) => waits.push(ms), log: () => {} };
  const withConclusions = (conclusions) => async (path) => {
    const result = await get(path);
    if (path.startsWith('/actions/runs/1/jobs?')) {
      result.jobs[0].steps[0].conclusion = conclusions.shift();
    }
    return result;
  };
  const selected = await resolvePromotion(withConclusions([null, 'success']), { ...request, probe: true }, options);
  expect(selected.artifact.id).toBe(101);
  expect(waits).toEqual([1000]);
  waits.length = 0;
  for (const conclusion of ['failure', 'skipped']) {
    await expect(resolvePromotion(withConclusions([null, ...Array(5).fill(conclusion)]), { ...request, probe: true }, options)).rejects.toThrow(/unproven skip/);
  }
  expect(waits).toEqual([1000, 2000, 4000, 8000, 16000, 1000, 2000, 4000, 8000, 16000]);
});

const uploadRequest = { runId: '50', runAttempt: '2', uploadedId: '123', name: 'github-pages-50-2' };
const uploaded = { id: 123, name: uploadRequest.name, expired: false, size_in_bytes: 42 };
const inventory = (artifacts) => ({ artifacts, total_count: artifacts.length });
const quiet = { wait: async () => {}, log: () => {} };

it('waits for the exact freshly uploaded Pages artifact and confirms stable visibility', async () => {
  const responses = [[], [uploaded], [], [uploaded], [uploaded]];
  const waits = [];
  const seen = [];
  const selected = await waitForPagesUpload(async (path) => {
    expect(path).toBe('/actions/runs/50/artifacts?per_page=100&name=github-pages-50-2');
    seen.push(path);
    return inventory(responses.shift());
  }, uploadRequest, { ...quiet, wait: async (ms) => waits.push(ms) });
  expect(selected).toEqual(uploaded);
  expect(seen).toHaveLength(5);
  expect(waits).toEqual([1000, 2000, 4000, 8000]);
});

it('does not require a long fixed delay when Pages upload is already visible', async () => {
  const waits = [];
  await waitForPagesUpload(async () => inventory([uploaded]), uploadRequest, {
    ...quiet, wait: async (ms) => waits.push(ms),
  });
  expect(waits).toEqual([1000]);
});

it('bounds missing Pages upload polling and never accepts a previous attempt', async () => {
  const waits = [];
  let calls = 0;
  await expect(waitForPagesUpload(async () => {
    calls++;
    return inventory([{ ...uploaded, name: 'github-pages-50-1' }]);
  }, uploadRequest, { ...quiet, wait: async (ms) => waits.push(ms) })).rejects.toThrow(/consistently visible/);
  expect(calls).toBe(8);
  expect(waits.reduce((total, ms) => total + ms, 0)).toBe(63000);
});

it('retries count/list disagreement without counting incomplete observations toward readiness', async () => {
  const responses = [inventory([uploaded]), { artifacts: [uploaded], total_count: 2 }, { artifacts: [], total_count: 1 }, inventory([uploaded]), inventory([uploaded])];
  const waits = [];
  const logs = [];
  const selected = await waitForPagesUpload(async () => responses.shift(), uploadRequest, {
    wait: async (ms) => waits.push(ms),
    log: (message) => logs.push(message),
  });
  expect(selected).toEqual(uploaded);
  expect(responses).toHaveLength(0);
  expect(waits).toEqual([1000, 2000, 4000, 8000]);
  expect(logs.filter((message) => message.includes('Inconsistent Pages upload inventory'))).toHaveLength(2);
  let calls = 0;
  await expect(waitForPagesUpload(async () => {
    calls++;
    return { artifacts: [uploaded], total_count: 2 };
  }, uploadRequest, quiet)).rejects.toThrow(/consistently visible/);
  expect(calls).toBe(8);
});

it('fails immediately for wrong IDs, duplicate names, expired or empty artifacts, malformed inventory and API errors', async () => {
  for (const result of [
    inventory([{ ...uploaded, id: 456 }]),
    inventory([uploaded, uploaded]),
    inventory([{ ...uploaded, expired: true }]),
    inventory([{ ...uploaded, size_in_bytes: 0 }]),
    { artifacts: [uploaded], total_count: -1 },
    { artifacts: [uploaded], total_count: 101 },
    { artifacts: [uploaded], total_count: null },
    { artifacts: null, total_count: 1 },
    { artifacts: [{ ...uploaded, id: 456 }], total_count: 2 },
  ]) {
    let calls = 0;
    await expect(waitForPagesUpload(async () => { calls++; return result; }, uploadRequest, quiet)).rejects.toThrow();
    expect(calls).toBe(1);
  }
  await expect(waitForPagesUpload(async () => { throw new Error('403'); }, uploadRequest, quiet)).rejects.toThrow('403');
  await expect(waitForPagesUpload(async () => inventory([uploaded]), { ...uploadRequest, runAttempt: '1' }, quiet)).rejects.toThrow(/Invalid/);
});
