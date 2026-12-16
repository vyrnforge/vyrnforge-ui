import { strict as assert } from 'node:assert';
import { test } from 'vitest';
import { cases, fullDocsShards, verifyDocsCoverage } from './docs-shards.mjs';

test('full suite collection and execution retain exact case identities', () => {
  const report = { suites: [{ title: 'suite', specs: [{ title: 'case', file: 'test.spec.mjs', tests: [{ projectName: 'chromium', expectedStatus: 'passed', status: 'expected', results: [{ status: 'passed' }] }] }] }], stats: { expected: 1, unexpected: 0, flaky: 0, skipped: 0 } };
  assert.deepEqual(cases(report), cases(report, true));
  report.suites[0].specs[0].tests[0].results[0].status = 'skipped';
  assert.throws(() => cases(report, true));
  assert.equal(fullDocsShards({ selectors: { docsBrowserRequired: true }, docsBrowserFiles: null }), true);
  assert.equal(fullDocsShards({ selectors: { docsBrowserRequired: true }, docsBrowserFiles: ['focused.spec.mjs'] }), false);
});

test('shards must cover every collected case exactly once with one exact fixture and attempt', () => {
  const ctx = { revision: 'a'.repeat(40), runId: '12', runAttempt: '1' };
  const base = { ...ctx, fixtureId: '34', fixtureDigest: 'b'.repeat(64), packageFixtureId: '56', packageFixtureDigest: 'e'.repeat(64) };
  const report = (shard, ids) => ({ ...base, shard, cases: ids, reportDigest: 'c'.repeat(64), counts: { expected: ids.length, unexpected: 0, flaky: 0, skipped: 0 } });
  const evidence = { inventory: { ...base, cases: ['A', 'B'] }, reports: [report(1, ['A']), report(2, ['B'])] };
  verifyDocsCoverage(evidence, ctx);
  for (const mutate of [
    e => { e.reports.pop(); },
    e => { e.reports[1].cases = ['A']; },
    e => { e.reports[1].cases = ['C']; },
    e => { e.reports[1].runAttempt = '2'; },
    e => { e.reports[1].fixtureId = '35'; },
    e => { e.reports[1].fixtureDigest = 'd'.repeat(64); },
    e => { e.reports[1].packageFixtureId = '57'; },
    e => { e.reports[1].packageFixtureDigest = 'f'.repeat(64); },
    e => { e.reports[1].counts.skipped = 1; },
    e => { e.reports[1].shard = 1; },
  ]) {
    const copy = structuredClone(evidence);
    mutate(copy);
    assert.throws(() => verifyDocsCoverage(copy, ctx));
  }
});
