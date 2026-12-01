import { expect, it } from 'vitest';
import { resolvePromotion } from './pages-promotion.mjs';

const sha = (letter) => letter.repeat(40);
const [old, latest, testOnly, divergent] = ['a', 'b', 'c', 'd'].map(sha);
const run = (id, head_sha) => ({
  id, run_number: id, head_sha, path: '.github/workflows/main.yml',
  head_branch: 'main', event: 'push', status: 'completed', conclusion: 'success',
});
const original = run(1, old);
const newer = run(2, latest);
const tests = run(3, testOnly);
const artifact = (r) => ({ id: r.id + 100, name: 'vyrnforge-docs-next-' + r.head_sha, expired: false });

function fixture({ history = [tests, newer, original], artifacts = { 1: [artifact(original)], 2: [artifact(newer)], 3: [] }, trigger = original, skipped = [3] } = {}) {
  return async (path) => {
    if (path === '/actions/runs/1') return trigger;
    if (path === '/git/ref/heads/main') return { object: { sha: testOnly } };
    if (path.startsWith('/actions/workflows/main.yml/runs?')) return { workflow_runs: history };
    const jobMatch = /^\/actions\/runs\/(\d+)\/jobs\?/.exec(path);
    if (jobMatch) return { total_count: 1, jobs: [{ name: 'targeted-validation / pages', conclusion: 'success', steps: [{ name: 'Upload validated documentation for promotion', conclusion: skipped.includes(Number(jobMatch[1])) ? 'skipped' : 'success' }] }] };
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
  expect((await resolvePromotion(fixture(), request)).run.id).toBe(2);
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
