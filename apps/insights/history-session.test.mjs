import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createSourceReport } from '../../tooling/insights/source-report.mjs';
import { createHistorySnapshot, createHistoryFailureSnapshot } from '../../tooling/insights/history-snapshot.mjs';
import { createSyntheticHistoryStore, openSyntheticHistoryBundle } from '../../tooling/insights/history-synthetic-git.mjs';
import { createInsightsHistorySession, openInsightsOwnerSession } from './history-session.mjs';
import { projectReport } from './presentation.mjs';

const repository = 'synthetic/example';
const sha = 'a'.repeat(40);
const base = 'c'.repeat(40);
const hash = 'b'.repeat(64);
const measuredAt = '2026-01-01T00:00:00.000Z';
const capture = '00000000-0000-4000-8000-000000000001';
const failedCapture = '00000000-0000-4000-8000-000000000002';

function fixture() {
  const records = [{
    path: 'product/synthetic/shared.ts', owner: { state: 'owned', id: 'component:synthetic', candidates: [], reason: null },
    category: 'componentShared', availability: 'included', surface: 'shared', language: 'typescript',
    responsibility: 'interactive-controls', family: null, classificationReason: null,
    packageRefs: ['react'], surfaceRefs: ['react'],
    lines: { status: 'measured', physical: 2, blank: 0, comment: 0, sloc: 2 },
  }, {
    path: 'pnpm-lock.yaml', owner: { state: 'notApplicable', id: null, candidates: [], reason: null },
    category: 'tooling', availability: 'notApplicable', surface: null, language: 'yaml',
    responsibility: null, family: null, classificationReason: null, packageRefs: [], surfaceRefs: [],
    lines: { status: 'unsupported', physical: null, blank: null, comment: null, sloc: null },
  }];
  const entries = records.map(row => ({
    path: row.path, oid: sha, kind: 'file', bytes: 12, contentSha256: hash,
  })).sort((a, b) => a.path < b.path ? -1 : 1);
  return createSourceReport({
    inventory: { commitSha: sha, treeSha: sha, treeListingSha256: hash, entries },
    records, configuration: { fixture: true }, toolchain: { parser: 'synthetic' },
    graphSchemaVersion: 3, lockfileSha256: hash, measuredAt, repository,
  });
}

test('pinned history metadata, bounded pagination, exact selection and failure separation', () => {
  const directory = realpathSync(mkdtempSync(path.join(tmpdir(), 'vf-insights-session-')));
  const file = path.join(directory, 'history.bundle');
  const store = createSyntheticHistoryStore();
  let session;
  try {
    const report = fixture();
    const good = createHistorySnapshot('source', report, capture);
    const failed = createHistoryFailureSnapshot(repository, {
      input: { source: sha, base, runId: '7', runAttempt: '1' },
      stage: 'capture', reason: 'capture-stage-failed', failedAt: measuredAt,
    }, failedCapture);
    store.write(good);
    const { at } = store.write(failed);
    store.exportSyntheticBundle(file);
    session = createInsightsHistorySession(openSyntheticHistoryBundle(file, at), repository);
    assert.equal(session.at, at);
    const first = session.listRevision(sha, { limit: 1 });
    assert.equal(first.entries.length, 1);
    assert.ok(first.nextAfter);
    const second = session.listRevision(sha, { limit: 1, after: first.nextAfter });
    assert.equal(second.nextAfter, null);
    assert.deepEqual([...first.entries, ...second.entries].map(row => row.attemptId).sort(),
      [good.attemptId, failed.attemptId].sort());
    assert.equal(first.entries[0].report, undefined);
    assert.equal(session.listKind('source').entries[0].status, 'partial');
    assert.deepEqual(session.readAttempt(good.attemptId).report, report);
    const failure = session.readAttempt(failed.attemptId);
    assert.equal(failure.report, null);
    assert.equal(failure.failure.reason, 'capture-stage-failed');
    assert.equal(session.listComparison(base, sha).entries[0].attemptId, failed.attemptId);
    assert.deepEqual(session.listRevision('d'.repeat(40)).entries, []);
    assert.equal(session.readAttempt('d'.repeat(64)), null);
    assert.throws(() => session.listKind('../objects'));
    assert.throws(() => session.listRevision('main'));
    assert.throws(() => session.listRevision(sha, { limit: 101 }));
    assert.throws(() => session.listRevision(sha, { after: '../objects' }));
    assert.throws(() => session.readAttempt('../objects'));
    assert.equal(session.write, undefined);
    session.close();
    assert.throws(() => session.readAttempt(good.attemptId));
    assert.throws(() => openInsightsOwnerSession(file, at));
  } finally {
    session?.close();
    store.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test('refuses unverified reader and closes it without returning a session', () => {
  let closed = false;
  assert.throws(() => createInsightsHistorySession({
    at: sha, verify: () => false, close: () => { closed = true; },
  }, repository));
  assert.equal(closed, true);
});

test('source presentation preserves scoped coverage, component ownership and absent observations', () => {
  const report = fixture();
  const stored = createHistorySnapshot('source', report, capture);
  const store = createSyntheticHistoryStore();
  const directory = realpathSync(mkdtempSync(path.join(tmpdir(), 'vf-insights-projection-')));
  const file = path.join(directory, 'history.bundle');
  let session;
  try {
    const { at } = store.write(stored);
    store.exportSyntheticBundle(file);
    session = createInsightsHistorySession(openSyntheticHistoryBundle(file, at), repository);
    const restored = session.readAttempt(stored.attemptId);
    const overview = projectReport(restored, 'overview');
    assert.equal(overview.metrics[0].value, report.views.includedRuntime.coveredSloc);
    assert.equal(overview.metrics[0].status, report.views.includedRuntime.lineStatus);
    const components = projectReport(restored, 'components', 'component:synthetic');
    assert.deepEqual(components.tables[0].rows[0].values.slice(-5),
      [2, 1, 12, 'measured', 'measured']);
    assert.equal(components.tables.find(x => x.key === 'component-files').rows.length, 1);
    assert.equal(projectReport(restored, 'packages'), null);
    assert.equal(projectReport(null, 'overview'), null);
    const diagnostics = projectReport(restored, 'evidence');
    assert.ok(diagnostics.tables.find(x => x.key === 'measurements').rows[0].values.includes('partial'));
    assert.ok(diagnostics.tables.find(x => x.key === 'metrics').rows.some(x => x.values.includes(null)));
  } finally { session?.close(); store.close(); rmSync(directory, { recursive: true, force: true }); }
});
