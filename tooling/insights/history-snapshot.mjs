import { createHash } from 'node:crypto';
import { canonicalJson } from './contract.mjs';
import { validateSourceReport } from './source-report.mjs';
import { validateArtifactReport } from './artifact-report.mjs';
import { validateChangeReport } from './change-report.mjs';

// Storage versions are independent of the measurement envelope version.
export const storageSchemaVersion = 1;
const epoch = '1970-01-01T00:00:00.000Z';
const hash = value => createHash('sha256').update(canonicalJson(value)).digest('hex');
const same = (a, b) => canonicalJson(a) === canonicalJson(b);
const order = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const oid = value => typeof value === 'string' && /^[a-f0-9]{40}$/u.test(value);
const uuid = value => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/u.test(value);
const utc = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
function require(condition, message) {
  if (!condition) throw new Error(message);
}
function keys(value, expected) {
  require(value && typeof value === 'object' && same(Object.keys(value).sort(), [...expected].sort()), 'Unexpected history report fields');
}

function inspect(kind, report) {
  let repository, commitSha, treeSha, baseSha = null, baseTreeSha = null, envelopes, clocks;
  if (kind === 'source') {
    keys(report, ['measurement', 'inventory', 'configuration', 'views']);
    const measurement = validateSourceReport(report);
    require(measurement.measurementKind === kind, 'Wrong report kind');
    ({ repository, commitSha, baseSha } = measurement);
    treeSha = report.inventory.treeSha;
    require(baseSha === null, 'Unexpected source comparison');
    envelopes = [report.measurement];
    clocks = envelopes;
  } else if (kind === 'change') {
    keys(report, ['measurement', 'change']);
    validateChangeReport(report);
    const { measurement } = report;
    const p = report.change.git.provenance;
    require(measurement.measurementKind === kind && measurement.commitSha === p.headCommit &&
      measurement.baseSha === p.comparisonBase, 'Change provenance mismatch');
    ({ repository, commitSha, baseSha } = measurement);
    treeSha = p.headTree;
    baseTreeSha = p.baseTree;
    envelopes = [measurement];
    clocks = envelopes;
  } else if (kind === 'distribution' || kind === 'consumerBundle') {
    keys(report, ['context', 'distributions', 'bundles', 'unavailable', 'componentInventory', 'selection', 'comparisons', 'status']);
    validateArtifactReport(report);
    require(report.selection.kind === (kind === 'distribution' ? 'packages' : 'bundles'), 'Wrong artifact report selection');
    ({ repository, commitSha, treeSha } = report.context);
    envelopes = [...report.distributions, ...report.bundles].map(entry => entry.measurement);
    require(envelopes.length > 0, 'Empty artifact report');
    clocks = [report.context, ...envelopes];
  } else {
    throw new Error('Unsupported history report kind');
  }
  require(typeof repository === 'string' && /^[^/\s]+\/[^/\s]+$/u.test(repository) &&
    oid(commitSha) && oid(treeSha) && (baseSha === null ? baseTreeSha === null : oid(baseSha) && oid(baseTreeSha)), 'Invalid history provenance');
  require(envelopes.every(m => m.repository === repository && m.commitSha === commitSha && m.baseSha === baseSha), 'Mixed report provenance');
  require(clocks.every(m => utc(m.measuredAt)), 'Invalid capture timestamp');
  const measurements = envelopes.map(m => ({
    measurementId: m.measurementId, kind: m.measurementKind, scenario: m.scenario, subject: m.subject, status: m.status,
  })).sort((a, b) => order(a.measurementId, b.measurementId));
  require(new Set(measurements.map(m => m.measurementId)).size === measurements.length, 'Duplicate measurement identity');
  return { repository, commitSha, treeSha, baseSha, baseTreeSha, measurements, clocks,
    status: report.measurement?.status ?? report.status };
}

// Only the explicitly known measurement clocks are normalized. Evidence,
// artifact identities, coverage, and every other report field stay intact.
export function createHistorySnapshot(kind, input, captureId) {
  require(uuid(captureId), 'Capture identity must be a stable UUID v4');
  const report = JSON.parse(canonicalJson(input));
  const { clocks, ...metadata } = inspect(kind, report);
  const timestamps = clocks.map(m => m.measuredAt);
  const reportSha256 = hash(report);
  for (const clock of clocks) clock.measuredAt = epoch;
  inspect(kind, report);
  const semanticId = hash({
    kind, repository: metadata.repository, commitSha: metadata.commitSha, baseSha: metadata.baseSha,
    measurementIds: metadata.measurements.map(m => m.measurementId),
    selection: report.selection ?? null,
  });
  const content = { storageSchemaVersion, kind, ...metadata, semanticId, report };
  const contentId = hash(content);
  const attempt = { storageSchemaVersion, contentId, captureId, timestamps, reportSha256 };
  return { contentId, content, attemptId: hash(attempt), attempt };
}

// Rehydrate the original report and recompute both identities and metadata.
// Unknown schemas fail closed; a future read adapter must preserve v1 bytes.
export function restoreHistoryReport(snapshot) {
  const { content, contentId, attempt, attemptId } = snapshot;
  require(content?.storageSchemaVersion === storageSchemaVersion &&
    attempt?.storageSchemaVersion === storageSchemaVersion, 'Unsupported history storage version');
  require(hash(content) === contentId && hash(attempt) === attemptId &&
    attempt.contentId === contentId, 'History integrity mismatch');
  const report = JSON.parse(canonicalJson(content.report));
  const { clocks } = inspect(content.kind, report);
  require(Array.isArray(attempt.timestamps) && clocks.length === attempt.timestamps.length &&
    clocks.every(m => m.measuredAt === epoch) && attempt.timestamps.every(utc), 'Invalid history clocks');
  clocks.forEach((clock, index) => { clock.measuredAt = attempt.timestamps[index]; });
  const rebuilt = createHistorySnapshot(content.kind, report, attempt.captureId);
  require(same(rebuilt, snapshot) && hash(report) === attempt.reportSha256, 'History reconstruction mismatch');
  return report;
}

// Failed collection is a diagnostic attempt, not a measurement. Preserve
// the requested revision and dispatch identity without inventing a tree,
// measurement ID, metric, report payload, or collector error text.
export function createHistoryFailureSnapshot(repository, failure, captureId) {
  keys(failure, ['input', 'stage', 'reason', 'failedAt']);
  keys(failure.input, ['source', 'base', 'runId', 'runAttempt']);
  const { source, base, runId, runAttempt } = failure.input;
  require(typeof repository === 'string' && /^[^/\s]+\/[^/\s]+$/u.test(repository) &&
    oid(source) && oid(base) && typeof runId === 'string' && /^[1-9][0-9]*$/u.test(runId) &&
    typeof runAttempt === 'string' && /^[1-9][0-9]*$/u.test(runAttempt) &&
    ['capture', 'replay'].includes(failure.stage) && failure.reason === 'capture-stage-failed' &&
    utc(failure.failedAt) && uuid(captureId), 'Invalid failed capture');
  const detail = JSON.parse(canonicalJson({ input: failure.input, stage: failure.stage, reason: failure.reason }));
  const kind = 'captureFailure';
  const semanticId = hash({ kind, repository, commitSha: source, baseSha: base, stage: failure.stage });
  const content = { storageSchemaVersion, kind, repository, commitSha: source, baseSha: base,
    treeSha: null, baseTreeSha: null, measurements: [], status: 'failed', semanticId, failure: detail };
  const contentId = hash(content);
  const attempt = { storageSchemaVersion, contentId, captureId, timestamps: [failure.failedAt], reportSha256: null };
  return { contentId, content, attemptId: hash(attempt), attempt };
}

export function restoreHistoryFailure(snapshot) {
  const { content, attempt } = snapshot;
  require(content?.kind === 'captureFailure' && Array.isArray(attempt?.timestamps) &&
    attempt.timestamps.length === 1, 'Not a failed capture');
  const failure = { ...content.failure, failedAt: attempt.timestamps[0] };
  const rebuilt = createHistoryFailureSnapshot(content.repository, failure, attempt.captureId);
  require(same(rebuilt, snapshot), 'Failed capture integrity mismatch');
  return failure;
}

// Generic verification preserves the distinct diagnostic and report contracts.
export function verifyHistorySnapshot(snapshot) {
  if (snapshot?.content?.kind === 'captureFailure') return restoreHistoryFailure(snapshot);
  return restoreHistoryReport(snapshot);
}

// Deterministic keys, not file mtimes or capture order. No storage I/O here.
export function historyPaths(snapshot) {
  verifyHistorySnapshot(snapshot);
  const prefix = 'v' + storageSchemaVersion;
  const contentId = snapshot.contentId;
  const attemptId = snapshot.attemptId;
  return {
    content: prefix + '/objects/' + contentId.slice(0, 2) + '/' + contentId + '.json',
    attempt: prefix + '/attempts/' + attemptId.slice(0, 2) + '/' + attemptId + '.json',
  };
}
