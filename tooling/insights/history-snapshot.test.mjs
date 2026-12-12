import assert from 'node:assert/strict';
import { test } from 'vitest';
import { createSourceReport } from './source-report.mjs';
import { canonicalJson } from './contract.mjs';
import { createHistorySnapshot, restoreHistoryReport, historyPaths } from './history-snapshot.mjs';

const sha = 'a'.repeat(40);
const digest = 'b'.repeat(64);
const captureA = '00000000-0000-4000-8000-000000000001';
const captureB = '00000000-0000-4000-8000-000000000002';
function fixture(measuredAt = '2026-01-01T00:00:00.000Z', sloc = 2) {
  const records = [{
    path: 'product/synthetic/shared.ts', owner: { state: 'owned', id: 'component:synthetic', candidates: [], reason: null },
    category: 'componentShared', availability: 'included', surface: 'shared', language: 'typescript',
    responsibility: 'interactive-controls', family: null, classificationReason: null,
    packageRefs: ['react'], surfaceRefs: ['react'],
    lines: { status: 'measured', physical: sloc, blank: 0, comment: 0, sloc },
  }, {
    path: 'pnpm-lock.yaml', owner: { state: 'notApplicable', id: null, candidates: [], reason: null },
    category: 'tooling', availability: 'notApplicable', surface: null, language: 'yaml',
    responsibility: null, family: null, classificationReason: null, packageRefs: [], surfaceRefs: [],
    lines: { status: 'unsupported', physical: null, blank: null, comment: null, sloc: null },
  }];
  const entries = records.map(row => ({
    path: row.path, oid: sha, kind: 'file', bytes: 12, contentSha256: digest,
  })).sort((a, b) => a.path < b.path ? -1 : 1);
  return createSourceReport({
    inventory: { commitSha: sha, treeSha: sha, treeListingSha256: digest, entries },
    records, configuration: { fixture: true }, toolchain: { parser: 'synthetic' },
    graphSchemaVersion: 3, lockfileSha256: digest, measuredAt, repository: 'synthetic/example',
  });
}

test('identical writes are idempotent; repeated attempts share immutable content', () => {
  const first = fixture();
  const second = fixture('2026-01-02T00:00:00.000Z');
  const a = createHistorySnapshot('source', first, captureA);
  const b = createHistorySnapshot('source', second, captureB);
  assert.equal(a.contentId, b.contentId);
  assert.equal(a.content.semanticId, b.content.semanticId);
  assert.notEqual(a.attemptId, b.attemptId);
  assert.deepEqual(a, createHistorySnapshot('source', first, captureA));
  assert.equal(historyPaths(a).content, historyPaths(b).content);
  assert.notEqual(historyPaths(a).attempt, historyPaths(b).attempt);
  assert.equal(canonicalJson(restoreHistoryReport(a)), canonicalJson(first));
  assert.equal(canonicalJson(restoreHistoryReport(b)), canonicalJson(second));
  assert.equal(a.content.status, 'partial');
  assert.equal(a.content.report.views.includedRuntime.lineStatus, 'measured');
});

test('conflicting observations preserve distinct content under the same semantic identity', () => {
  const a = createHistorySnapshot('source', fixture(), captureA);
  const b = createHistorySnapshot('source', fixture(undefined, 3), captureB);
  assert.equal(a.content.semanticId, b.content.semanticId);
  assert.notEqual(a.contentId, b.contentId);
});

test('rejects malformed, corrupted, or unsupported snapshots and invalid report wrappers', () => {
  const a = createHistorySnapshot('source', fixture(), captureA);
  for (const mutate of [
    value => { value.content.storageSchemaVersion = 2; },
    value => { value.content.report.views.includedRuntime.coveredSloc++; },
    value => { value.attempt.timestamps[0] = 'invalid'; },
    value => { value.contentId = digest; },
    value => { value.attemptId = digest; },
    value => { value.content.commitSha = 'c'.repeat(40); },
  ]) {
    const altered = structuredClone(a);
    mutate(altered);
    assert.throws(() => restoreHistoryReport(altered));
  }
  assert.throws(() => createHistorySnapshot('unknown', fixture(), captureA));
  assert.throws(() => createHistorySnapshot('source', { ...fixture(), extra: true }, captureA));
  assert.throws(() => createHistorySnapshot('source', fixture(), '../escape'));
});
