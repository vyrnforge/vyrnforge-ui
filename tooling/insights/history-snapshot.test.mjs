import assert from 'node:assert/strict';
import { test } from 'vitest';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createSourceReport } from './source-report.mjs';
import { canonicalJson } from './contract.mjs';
import { createSyntheticHistoryStore, openSyntheticHistoryBundle, openOwnerHistoryBundle, requireInitialHistoryAnchor, requireRetainedHistoryRecord } from './history-synthetic-git.mjs';
import { createHistorySnapshot, createHistoryFailureSnapshot, restoreHistoryFailure, restoreHistoryReport, historyPaths } from './history-snapshot.mjs';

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

test('synthetic Git transactions are idempotent, atomic, recoverable and pinned for readers', () => {
  const store = createSyntheticHistoryStore();
  try {
    const a = createHistorySnapshot('source', fixture(), captureA);
    const b = createHistorySnapshot('source', fixture(undefined, 3), captureB);
    assert.throws(() => store.write(a, { beforeUpdate() { throw new Error('synthetic interruption'); } }));
    assert.equal(store.head(), null);
    const initial = store.write(a);
    assert.equal(store.write(a).duplicate, true);
    assert.equal(store.head(), initial.at);
    assert.throws(() => store.write(createHistorySnapshot('source', fixture(undefined, 3), captureA)));
    const next = store.write(b);
    assert.notEqual(initial.at, next.at);
    assert.deepEqual(store.readSnapshot(a.attemptId, initial.at), a);
    assert.equal(store.readSnapshot(b.attemptId, initial.at), null);
    const page = store.lookup('semantic', a.content.semanticId, { limit: 1 });
    assert.equal(page.ids.length, 1);
    assert.ok(page.nextAfter);
    const tail = store.lookup('semantic', a.content.semanticId, { at: page.at, after: page.nextAfter, limit: 1 });
    assert.deepEqual([...page.ids, ...tail.ids].sort(), [a.attemptId, b.attemptId].sort());
    assert.deepEqual(store.lookup('revision', 'synthetic/example@' + sha).ids, [a.attemptId, b.attemptId].sort());
    assert.equal(store.verify(), true);
    assert.equal(store.verify(initial.at), true);
    assert.throws(() => store.lookup('revision', 'synthetic/example@' + sha, { limit: 101 }));
    assert.deepEqual(store.lookup('revision', 'synthetic/example@' + 'c'.repeat(40)).ids, []);
  } finally {
    store.close();
  }
});

test('compare-and-swap retries reconcile competing transactions without losing observations', () => {
  const store = createSyntheticHistoryStore();
  try {
    const a = createHistorySnapshot('source', fixture(), captureA);
    const b = createHistorySnapshot('source', fixture(undefined, 3), captureB);
    const result = store.write(a, { beforeUpdate(retry) { if (retry === 0) store.write(b); } });
    assert.equal(result.retries, 1);
    assert.deepEqual(store.readSnapshot(a.attemptId), a);
    assert.deepEqual(store.readSnapshot(b.attemptId), b);
    assert.equal(store.verify(), true);
  } finally {
    store.close();
  }
});

test('external history anchor refuses deletion, unexpected bootstrap and replaced heads', () => {
  const other = 'c'.repeat(40);
  requireInitialHistoryAnchor(null, null);
  requireInitialHistoryAnchor(sha, sha);
  assert.throws(() => requireInitialHistoryAnchor(sha, null));
  assert.throws(() => requireInitialHistoryAnchor(null, sha));
  assert.throws(() => requireInitialHistoryAnchor(sha, other));
  assert.throws(() => requireInitialHistoryAnchor('invalid', sha));
});

test('retention verification refuses mutation and loss, while indexes may append', () => {
  const other = 'c'.repeat(64);
  const object = { status: 'partial' };
  requireRetainedHistoryRecord('v1/objects/fixture.json', object, structuredClone(object));
  assert.throws(() => requireRetainedHistoryRecord('v1/objects/fixture.json', object, { status: 'measured' }));
  assert.throws(() => requireRetainedHistoryRecord('v1/attempts/fixture.json', object, null));
  requireRetainedHistoryRecord('v1/index/revision/fixture.json', [digest], [digest, other]);
  assert.throws(() => requireRetainedHistoryRecord('v1/index/revision/fixture.json', [digest, other], [digest]));
  const store = createSyntheticHistoryStore();
  try {
    const a = store.write(createHistorySnapshot('source', fixture(), captureA));
    const b = store.write(createHistorySnapshot('source', fixture(undefined, 3), captureB));
    assert.equal(store.verifyContinuity(a.at, b.at), true);
    assert.throws(() => store.verifyContinuity(b.at, a.at));
    assert.throws(() => store.verifyContinuity(a.at, null));
  } finally { store.close(); }
});

test('failed capture is an immutable diagnostic, never a zero or a successful measurement', () => {
  const failure = { input: { source: sha, base: 'c'.repeat(40), runId: '7', runAttempt: '1' },
    stage: 'replay', reason: 'capture-stage-failed', failedAt: '2026-01-02T00:00:00.000Z' };
  const diagnostic = createHistoryFailureSnapshot('synthetic/example', failure, captureB);
  assert.equal(diagnostic.content.status, 'failed');
  assert.deepEqual(diagnostic.content.measurements, []);
  assert.equal(diagnostic.attempt.reportSha256, null);
  assert.deepEqual(restoreHistoryFailure(diagnostic), failure);
  assert.throws(() => restoreHistoryReport(diagnostic));
  assert.throws(() => createHistoryFailureSnapshot('synthetic/example', { ...failure, reason: 'raw error' }, captureB));
  const modified = structuredClone(diagnostic);
  modified.content.failure.stage = 'capture';
  assert.throws(() => restoreHistoryFailure(modified));
  const store = createSyntheticHistoryStore();
  try {
    const good = createHistorySnapshot('source', fixture(), captureA);
    const initial = store.write(good);
    const next = store.write(diagnostic);
    assert.equal(store.write(diagnostic).duplicate, true);
    assert.deepEqual(store.lookup('kind', 'captureFailure').ids, [diagnostic.attemptId]);
    assert.deepEqual(store.lookup('kind', 'source').ids, [good.attemptId]);
    assert.equal(store.verifyContinuity(initial.at, next.at), true);
  } finally { store.close(); }
});

test('offline pinned bundle supports read-only retrieval and recovery with exact v1 identities', () => {
  const directory = realpathSync(mkdtempSync(path.join(tmpdir(), 'vf-history-bundle-')));
  const file = path.join(directory, 'history.bundle');
  const store = createSyntheticHistoryStore();
  let reader;
  try {
    const a = createHistorySnapshot('source', fixture(), captureA);
    const b = createHistorySnapshot('source', fixture(undefined, 3), captureB);
    store.write(a);
    const { at } = store.write(b);
    store.exportSyntheticBundle(file);
    assert.throws(() => openSyntheticHistoryBundle(file, sha));
    assert.throws(() => openOwnerHistoryBundle(file, at));
    reader = openSyntheticHistoryBundle(file, at);
    assert.equal(reader.at, at);
    assert.equal(reader.verify(), true);
    assert.equal(reader.write, undefined);
    assert.equal(reader.publish, undefined);
    assert.throws(() => reader.lookup('kind', 'source', { at: sha }));
    const first = reader.lookup('kind', 'source', { limit: 1 });
    const next = reader.lookup('kind', 'source', { after: first.nextAfter, limit: 1 });
    assert.deepEqual([...first.ids, ...next.ids].sort(), [a.attemptId, b.attemptId].sort());
    const recovered = createSyntheticHistoryStore();
    try {
      for (const id of [...first.ids, ...next.ids]) recovered.write(reader.readSnapshot(id));
      assert.deepEqual(recovered.readSnapshot(a.attemptId), a);
      assert.deepEqual(recovered.readSnapshot(b.attemptId), b);
      assert.equal(recovered.verify(), true);
    } finally { recovered.close(); }
  } finally { reader?.close(); store.close(); rmSync(directory, { recursive: true, force: true }); }
});

test('batch transaction publishes all observations once, supports partial recovery, and rejects conflicts atomically', () => {
  const store = createSyntheticHistoryStore();
  try {
    const a = createHistorySnapshot('source', fixture(), captureA);
    const b = createHistorySnapshot('source', fixture(undefined, 3), captureB);
    assert.throws(() => store.writeBatch([a, b], { beforeUpdate() { throw new Error('interrupted'); } }));
    assert.equal(store.head(), null);
    const initial = store.write(a);
    const conflicting = createHistorySnapshot('source', fixture(undefined, 4), captureA);
    assert.throws(() => store.writeBatch([b, conflicting]));
    assert.equal(store.head(), initial.at);
    assert.equal(store.readSnapshot(b.attemptId), null);
    const recovered = store.writeBatch([a, b]);
    assert.equal(recovered.duplicate, false);
    assert.equal(store.verifyContinuity(initial.at, recovered.at), true);
    assert.deepEqual(store.readSnapshot(a.attemptId), a);
    assert.deepEqual(store.readSnapshot(b.attemptId), b);
    assert.equal(store.writeBatch([a, b]).duplicate, true);
    assert.equal(store.head(), recovered.at);
    assert.throws(() => store.writeBatch([a, a]));
    assert.throws(() => store.writeBatch([]));
  } finally { store.close(); }
});
test('a new complete batch is one pinned commit and preserves distinct observations sharing content', () => {
  const store = createSyntheticHistoryStore();
  try {
    const a = createHistorySnapshot('source', fixture(), captureA);
    const b = createHistorySnapshot('source', fixture('2026-01-02T00:00:00.000Z'), captureB);
    const result = store.writeBatch([a, b]);
    assert.equal(store.head(), result.at);
    assert.deepEqual(store.lookup('revision', 'synthetic/example@' + sha).ids, [a.attemptId, b.attemptId].sort());
    assert.equal(store.verify(), true);
    assert.equal(a.contentId, b.contentId);
  } finally { store.close(); }
});
