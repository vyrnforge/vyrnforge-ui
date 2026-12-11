import { createHash } from 'node:crypto';
import { canonicalJson, measurementIdentity, normalizeMeasurement } from './contract.mjs';
import { runtimeCategories } from './source-classification.mjs';

const hash = value => createHash('sha256').update(canonicalJson(value)).digest('hex');
const order = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/u.test(value);
const oid = value => typeof value === 'string' && /^[a-f0-9]{40}$/u.test(value);
const count = value => Number.isSafeInteger(value) && value >= 0;
const measured = record => record.lines.status === 'measured';
const covered = record => record.category !== 'unknown' && ['measured', 'notApplicable'].includes(record.lines.status);
const included = record => runtimeCategories.has(record.category) && record.availability === 'included';
const draft = record => runtimeCategories.has(record.category) && record.availability === 'draft';
const unitKind = id => {
  const [kind, , legacyKind] = id.split(':');
  if (kind !== 'unit') return kind;
  return legacyKind === 'foundations' ? 'foundation' : legacyKind === 'capabilities' ? 'capability' : 'legacy-unit';
};
const sum = (items, select) => {
  const value = items.reduce((total, item) => total + select(item), 0);
  if (!count(value)) throw new Error('Aggregate exceeds safe integer range');
  return value;
};

function aggregate(records, entries, uncertain = false) {
  const lines = records.filter(measured);
  const bytes = records.map(record => entries.get(record.path)).filter(entry => entry.bytes !== null);
  const unavailableLineFiles = records.filter(record => !covered(record)).length;
  const counts = Object.fromEntries(['physical', 'blank', 'comment', 'sloc'].map(key =>
    [key, lines.length ? sum(lines, record => record.lines[key]) : null]));
  return {
    files: records.length,
    measuredLineFiles: lines.length,
    notApplicableLineFiles: records.filter(record => record.lines.status === 'notApplicable').length,
    unavailableLineFiles,
    lineStatus: uncertain || unavailableLineFiles ? 'partial' : lines.length ? 'measured' : 'notApplicable',
    coveredPhysical: counts.physical, coveredBlank: counts.blank,
    coveredComment: counts.comment, coveredSloc: counts.sloc,
    byteStatus: bytes.length === records.length ? 'measured' : 'partial',
    coveredBytes: sum(bytes, entry => entry.bytes),
    unknownByteFiles: records.length - bytes.length,
  };
}

function group(records, entries, keys, uncertain = false) {
  const groups = new Map();
  for (const record of records) for (const key of new Set(keys(record))) {
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(record);
  }
  return Object.fromEntries([...groups].sort(([a], [b]) => order(a, b)).map(([key, rows]) =>
    [key, aggregate(rows, entries, uncertain)]));
}

export function sourceViews(records, inventory) {
  const entries = new Map(inventory.entries.map(entry => [entry.path, entry]));
  const runtime = records.filter(included);
  const unknown = records.some(record => record.category === 'unknown');
  const exclusive = key => record => [record[key] ?? 'notApplicable'];
  return {
    repository: aggregate(records, entries),
    includedRuntime: aggregate(runtime, entries, unknown),
    draftRuntime: aggregate(records.filter(draft), entries, unknown),
    excluded: aggregate(records.filter(record => !runtimeCategories.has(record.category)), entries),
    sharedImplementation: aggregate(runtime.filter(record => record.surface === 'shared'), entries, unknown),
    byCategory: group(records, entries, exclusive('category')),
    byLanguage: group(records, entries, exclusive('language')),
    runtimeByLanguage: group(runtime, entries, exclusive('language'), unknown),
    byComponent: group(runtime.filter(record => record.owner.id?.startsWith('component:')), entries, record => [record.owner.id], unknown),
    byUnitKind: group(runtime, entries, record => [unitKind(record.owner.id)], unknown),
    byResponsibility: group(runtime, entries, exclusive('responsibility'), unknown),
    byFamily: group(runtime, entries, record => [record.family === null ? 'notApplicable' : record.responsibility + '/' + record.family], unknown),
    byExclusiveSurface: group(runtime, entries, exclusive('surface'), unknown),
    packageSourceContribution: { nonAdditive: true, groups: group(runtime, entries, record => record.packageRefs, unknown) },
    dependentSurfaceExposure: { nonAdditive: true, groups: group(runtime, entries, record => record.surfaceRefs, unknown) },
  };
}

function metric(name, unit, status, value) {
  return { name, unit, status, value: status === 'measured' ? value : null };
}

function metricsFor(records, inventory, status) {
  const all = sourceViews(records, inventory).repository;
  return [
    metric('implementationSloc', 'lines', status, sum(records.filter(record => included(record) && measured(record)), record => record.lines.sloc)),
    metric('repositoryFileCount', 'files', 'measured', records.length),
    metric('repositorySloc', 'lines', all.lineStatus, all.coveredSloc),
    metric('repositoryBytes', 'bytes', all.byteStatus, all.coveredBytes),
  ];
}

function evidenceFor(inventory, records, configuration) {
  return Object.entries({ 'inventory.json': inventory, 'records.json': records, 'configuration.json': configuration })
    .map(([reference, content]) => ({ reference, sha256: hash(content), runId: null, runAttempt: null }));
}

export function createSourceReport({ inventory, records, configuration, toolchain, graphSchemaVersion,
  lockfileSha256, measuredAt, repository, limitations = [] }) {
  const ordered = [...records].sort((a, b) => order(a.path, b.path)).map(record => ({
    ...record, packageRefs: [...record.packageRefs].sort(), surfaceRefs: [...record.surfaceRefs].sort(),
    owner: { ...record.owner, candidates: [...record.owner.candidates].sort() },
  }));
  const coverage = {
    expectedPaths: inventory.entries.length, observedPaths: ordered.length,
    coveredPaths: ordered.filter(covered).length, unknownPaths: ordered.filter(record => record.category === 'unknown').length,
  };
  const status = coverage.expectedPaths === coverage.coveredPaths ? 'measured' : 'partial';
  const implementation = ordered.filter(record => included(record) && measured(record));
  const value = {
    schemaVersion: 1, measurementKind: 'source', repository, commitSha: inventory.commitSha,
    baseSha: null, comparisonMode: null, subject: { kind: 'repository', id: repository },
    graphSchemaVersion, scenario: { id: 'committed-source', version: 1 }, toolchain,
    configurationSha256: hash(configuration), lockfileSha256, measuredAt, status,
    evidence: evidenceFor(inventory, ordered, configuration),
    limitations: [...new Set([...limitations, ...(status === 'partial' ? ['Incomplete classification or line measurement coverage'] : [])])],
    metrics: metricsFor(ordered, inventory, status),
    source: { coverage, records: ordered, coveredImplementationSloc: status === 'measured' || implementation.length
      ? sum(implementation, record => record.lines.sloc) : null },
  };
  const measurement = normalizeMeasurement({ ...value, measurementId: measurementIdentity(value) });
  const result = { measurement, inventory, configuration, views: sourceViews(measurement.source.records, inventory) };
  validateSourceReport(result);
  return result;
}

export function validateSourceReport(report) {
  const { measurement, inventory, configuration, views } = report;
  const normalized = normalizeMeasurement(measurement);
  if (canonicalJson(normalized) !== canonicalJson(measurement)) throw new Error('Noncanonical measurement');
  if (inventory.commitSha !== normalized.commitSha || !oid(inventory.treeSha) || !digest(inventory.treeListingSha256) ||
    !Array.isArray(inventory.entries)) throw new Error('Inventory provenance mismatch');
  const records = normalized.source.records;
  if (inventory.entries.length !== records.length ||
    normalized.source.coverage.expectedPaths !== inventory.entries.length) throw new Error('Incomplete tracked inventory');
  for (let i = 0; i < records.length; i++) {
    const entry = inventory.entries[i];
    if (entry.path !== records[i].path || !oid(entry.oid) || !['file', 'symlink', 'submodule'].includes(entry.kind) ||
      !(entry.kind === 'submodule' ? entry.bytes === null && entry.contentSha256 === null :
        count(entry.bytes) && (entry.contentSha256 === null || digest(entry.contentSha256))) ||
      (entry.contentSha256 === null && covered(records[i]))) throw new Error('Inventory record mismatch');
  }
  const lock = inventory.entries.find(entry => entry.path === 'pnpm-lock.yaml');
  if (lock?.contentSha256 !== normalized.lockfileSha256 || hash(configuration) !== normalized.configurationSha256) {
    throw new Error('Configuration or lockfile evidence mismatch');
  }
  const expectedEvidence = evidenceFor(inventory, records, configuration).sort((a, b) => order(a.reference, b.reference));
  if (canonicalJson(expectedEvidence) !== canonicalJson(normalized.evidence)) throw new Error('Evidence digest mismatch');
  if (canonicalJson(sourceViews(records, inventory)) !== canonicalJson(views)) throw new Error('Source views do not reconcile');
  const expectedMetrics = metricsFor(records, inventory, normalized.status).sort((a, b) => order(a.name, b.name));
  if (canonicalJson(expectedMetrics) !== canonicalJson(normalized.metrics)) throw new Error('Source metrics do not reconcile');
  return normalized;
}

export const serializeSourceReport = report => {
  validateSourceReport(report);
  return canonicalJson(report) + '\n';
};
