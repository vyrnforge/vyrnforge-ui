import { createHash } from 'node:crypto';
import { validateArtifactPayload } from './artifact-validation.mjs';

export const schemaVersion = 1;
const kinds = ['source', 'distribution', 'consumerBundle', 'change'];
const statuses = ['measured', 'partial', 'unsupported', 'notApplicable', 'failed', 'missing'];
const runtimeCategories = new Set([
  'foundation', 'tokens', 'styling', 'componentShared', 'framework',
  'behavior', 'catalog', 'packageRuntime', 'runtimeAsset',
]);
const categories = new Set([...runtimeCategories, 'contract', 'publicTypes', 'test',
  'documentation', 'example', 'referenceApp', 'tooling', 'generatedSource',
  'generatedProjection', 'buildArtifact', 'thirdParty', 'unknown']);

function requireCondition(condition, message) {
  if (!condition) throw new TypeError(message);
}

function plain(value) {
  return value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
}

function fields(value, expected, label) {
  requireCondition(plain(value) && Object.keys(value).length === expected.length && expected.every(key => Object.hasOwn(value, key)),
    'Invalid fields: ' + label);
}

const string = value => typeof value === 'string' && value.trim() === value && value.length > 0;
const count = value => Number.isSafeInteger(value) && value >= 0;
const sha = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const order = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const pathValid = value => string(value) && !value.includes('\\') &&
  !value.includes('\0') && value.split('/').every(part => part && part !== '.' && part !== '..');

// Git paths are POSIX-separated; literal whitespace and backslashes are valid path data.
const sourcePathValid = value => typeof value === 'string' && value.length > 0 &&
  !value.includes('\0') && value.split('/').every(part => part && part !== '.' && part !== '..');

function uniqueStrings(value, label) {
  requireCondition(Array.isArray(value) && value.every(string) &&
    new Set(value).size === value.length, 'Invalid set: ' + label);
}

function canonical(value) {
  if (Array.isArray(value)) return Array.from(value, canonical);
  if (plain(value)) return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  requireCondition(value === null || typeof value === 'boolean' || typeof value === 'string' ||
    Number.isSafeInteger(value), 'Non-JSON or non-integer value');
  return value;
}

export function canonicalJson(value) {
  return JSON.stringify(canonical(value));
}

function validateIdentity(value) {
  requireCondition(value.schemaVersion === schemaVersion && kinds.includes(value.measurementKind), 'Unsupported schema or kind');
  requireCondition(string(value.repository) && /^[^/\s]+\/[^/\s]+$/.test(value.repository) && sha(value.commitSha), 'Invalid repository or commit');
  requireCondition(value.baseSha === null || sha(value.baseSha), 'Invalid comparison base');
  requireCondition(value.baseSha === null ? value.comparisonMode === null :
    ['mergeBase', 'revision', 'release'].includes(value.comparisonMode), 'Invalid comparison mode');
  requireCondition(value.measurementKind !== 'change' || value.baseSha !== null, 'Change requires base SHA');
  fields(value.subject, ['kind', 'id'], 'subject');
  requireCondition(string(value.subject.kind) && string(value.subject.id) &&
    count(value.graphSchemaVersion) && value.graphSchemaVersion > 0, 'Invalid subject or graph schema');
  fields(value.scenario, ['id', 'version'], 'scenario');
  requireCondition(string(value.scenario.id) && count(value.scenario.version) && value.scenario.version > 0, 'Invalid scenario');
  requireCondition(plain(value.toolchain) && Object.keys(value.toolchain).length > 0 &&
    Object.entries(value.toolchain).every(([key, version]) => string(key) && string(version)), 'Invalid toolchain');
  requireCondition(digest(value.configurationSha256) && digest(value.lockfileSha256), 'Invalid configuration or lockfile digest');
}

function comparisonIdentity(value) {
  const { schemaVersion, measurementKind, repository, subject, graphSchemaVersion, scenario,
    toolchain, configurationSha256, lockfileSha256, comparisonMode } = value;
  return { schemaVersion, measurementKind, repository, subject, graphSchemaVersion, scenario,
    toolchain, configurationSha256, lockfileSha256, comparisonMode };
}

function artifactPayloadKey(value) {
  return ['distribution', 'consumerBundle'].includes(value.measurementKind) ? value.measurementKind : null;
}

export function measurementIdentity(value) {
  validateIdentity(value);
  return createHash('sha256').update(canonicalJson({
    ...comparisonIdentity(value), commitSha: value.commitSha, baseSha: value.baseSha,
    ...(artifactPayloadKey(value) ? { artifactSetSha256: value[artifactPayloadKey(value)]?.artifactSetSha256 } : {}),
  })).digest('hex');
}

function validateMetric(metric, kind) {
  fields(metric, ['name', 'unit', 'status', 'value'], 'metric');
  requireCondition(string(metric.name) && ['lines', 'files', 'bytes', 'entrypoints', 'lineDelta', 'byteDelta'].includes(metric.unit) &&
    statuses.includes(metric.status), 'Invalid metric');
  const signed = metric.unit === 'lineDelta' || metric.unit === 'byteDelta';
  requireCondition(!signed || kind === 'change', 'Signed units require change kind');
  requireCondition(metric.status === 'measured' ?
    (signed ? Number.isSafeInteger(metric.value) : count(metric.value)) : metric.value === null, 'Invalid metric value/status');
}

function validateEnvelope(value) {
  fields(value, ['schemaVersion', 'measurementKind', 'measurementId', 'repository', 'commitSha',
    'baseSha', 'comparisonMode', 'subject', 'graphSchemaVersion', 'scenario', 'toolchain',
    'configurationSha256', 'lockfileSha256', 'measuredAt', 'status', 'evidence', 'limitations',
    'metrics', 'source', ...(artifactPayloadKey(value) ? [artifactPayloadKey(value)] : [])], 'envelope');
  requireCondition(value.measurementId === measurementIdentity(value), 'Invalid measurement identity');
  requireCondition(typeof value.measuredAt === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value.measuredAt) &&
    !Number.isNaN(Date.parse(value.measuredAt)) &&
    new Date(value.measuredAt).toISOString() === value.measuredAt, 'Invalid UTC timestamp');
  requireCondition(statuses.includes(value.status), 'Invalid measurement status');
  uniqueStrings(value.limitations, 'limitations');
  requireCondition(value.status === 'measured' || value.limitations.length > 0, 'Incomplete measurement requires limitation');
  requireCondition(Array.isArray(value.evidence), 'Invalid evidence');
  for (const evidence of value.evidence) {
    fields(evidence, ['reference', 'sha256', 'runId', 'runAttempt'], 'evidence');
    requireCondition(pathValid(evidence.reference) && digest(evidence.sha256) &&
      (evidence.runId === null ? evidence.runAttempt === null :
        count(evidence.runId) && evidence.runId > 0 && count(evidence.runAttempt) && evidence.runAttempt > 0),
      'Invalid evidence reference, digest or run identity');
  }
  requireCondition(new Set(value.evidence.map(item => item.reference)).size === value.evidence.length, 'Duplicate evidence reference');
  requireCondition(!['measured', 'partial'].includes(value.status) || value.evidence.length > 0, 'Missing measurement evidence');
  requireCondition(Array.isArray(value.metrics) && value.metrics.length > 0, 'Missing metrics');
  for (const metric of value.metrics) validateMetric(metric, value.measurementKind);
  requireCondition(new Set(value.metrics.map(metric => metric.name)).size === value.metrics.length, 'Duplicate metric');
  if (value.status === 'measured') {
    requireCondition(value.metrics.every(metric => ['measured', 'notApplicable'].includes(metric.status)) &&
      value.metrics.some(metric => metric.status === 'measured'), 'Measured envelope has incomplete metrics');
  } else if (value.status !== 'partial') {
    requireCondition(value.metrics.every(metric => metric.status === value.status), 'Unavailable envelope has inconsistent metrics');
  } else {
    requireCondition(value.metrics.some(metric => !['measured', 'notApplicable'].includes(metric.status)), 'Partial envelope must expose incomplete metrics');
  }
}

function validateRecord(record) {
  fields(record, ['path', 'category', 'availability', 'language', 'owner', 'surface',
    'packageRefs', 'surfaceRefs', 'responsibility', 'family', 'classificationReason', 'lines'], 'source record');
  requireCondition(sourcePathValid(record.path) && categories.has(record.category) && string(record.language), 'Invalid source path/category/language');
  fields(record.owner, ['state', 'id', 'candidates', 'reason'], 'owner');
  const { state, id, candidates, reason } = record.owner;
  uniqueStrings(candidates, 'owner candidates');
  const ownerId = value => string(value) && (/^(component|capability|foundation|catalog|pattern|package):[^:\s]+$/.test(value) ||
    /^unit:[^:\s]+:(?:foundations|capabilities|accessibility):[^:\s]+$/.test(value));
  requireCondition(
    (state === 'owned' && ownerId(id) && candidates.length === 0 && reason === null) ||
    (state === 'notApplicable' && id === null && candidates.length === 0 && reason === null) ||
    (state === 'unowned' && id === null && candidates.length === 0 && string(reason)) ||
    (state === 'ambiguous' && id === null && candidates.length >= 2 && candidates.every(ownerId) && string(reason)),
    'Invalid or conflicting ownership');
  const runtime = runtimeCategories.has(record.category);
  requireCondition(runtime ? ['included', 'draft'].includes(record.availability) && state === 'owned' :
    record.availability === 'notApplicable', 'Invalid runtime availability/ownership');
  requireCondition(!['unowned', 'ambiguous'].includes(state) || record.category === 'unknown', 'Unresolved ownership requires unknown classification');
  requireCondition(record.category === 'unknown' ? string(record.classificationReason) : record.classificationReason === null,
    'Unknown classification requires a reason');
  requireCondition((record.responsibility === null || string(record.responsibility)) &&
    (record.family === null || (string(record.family) && string(record.responsibility))), 'Invalid responsibility/family');
  requireCondition(record.surface === null || ['shared', 'web', 'react', 'angular', 'vue', 'elements', 'core'].includes(record.surface), 'Invalid exclusive surface');
  uniqueStrings(record.packageRefs, 'package references');
  uniqueStrings(record.surfaceRefs, 'surface exposure');
  requireCondition(record.surfaceRefs.every(surface => ['web', 'react', 'angular', 'vue', 'elements', 'core'].includes(surface)), 'Invalid surface reference');
  requireCondition(record.category !== 'componentShared' || (record.surface === 'shared' && id.startsWith('component:')), 'Shared component must have component owner');
  requireCondition(record.category !== 'framework' || ['react', 'angular', 'vue', 'elements'].includes(record.surface), 'Framework implementation requires exclusive port');
  fields(record.lines, ['status', 'physical', 'blank', 'comment', 'sloc'], 'lines');
  const { status, physical, blank, comment, sloc } = record.lines;
  requireCondition(statuses.includes(status) && status !== 'partial', 'Invalid per-file line status');
  requireCondition(status === 'measured' ?
    [physical, blank, comment, sloc].every(count) && physical === blank + comment + sloc :
    [physical, blank, comment, sloc].every(value => value === null), 'Invalid line reconciliation');
  requireCondition(record.category !== 'unknown' || status !== 'measured', 'Unknown classification cannot contribute measured lines');
  requireCondition(!runtime || record.category === 'runtimeAsset' || status !== 'notApplicable', 'Authored runtime text requires a line measurement or explicit unavailable state');
}

function validateSource(value) {
  fields(value.source, ['coverage', 'records', 'coveredImplementationSloc'], 'source');
  const { coverage, records, coveredImplementationSloc } = value.source;
  fields(coverage, ['expectedPaths', 'observedPaths', 'coveredPaths', 'unknownPaths'], 'coverage');
  requireCondition((coverage.expectedPaths === null || count(coverage.expectedPaths)) &&
    [coverage.observedPaths, coverage.coveredPaths, coverage.unknownPaths].every(count) && Array.isArray(records), 'Invalid source coverage');
  for (const record of records) validateRecord(record);
  requireCondition(new Set(records.map(record => record.path)).size === records.length, 'Duplicate source path');
  const known = records.filter(record => record.category !== 'unknown' &&
    ['measured', 'notApplicable'].includes(record.lines.status));
  const implementation = records.filter(record => runtimeCategories.has(record.category) &&
    record.availability === 'included' && record.lines.status === 'measured');
  const complete = coverage.expectedPaths !== null && known.length === coverage.expectedPaths;
  requireCondition(coverage.observedPaths === records.length && (coverage.expectedPaths === null || coverage.observedPaths <= coverage.expectedPaths) &&
    coverage.coveredPaths === known.length &&
    coverage.unknownPaths === records.filter(record => record.category === 'unknown').length, 'Coverage does not reconcile');
  const subtotal = implementation.reduce((sum, record) => sum + record.lines.sloc, 0);
  requireCondition(count(subtotal) && coveredImplementationSloc ===
    (['measured', 'partial'].includes(value.status) && (complete || implementation.length > 0) ? subtotal : null), 'Implementation subtotal does not reconcile');
  requireCondition(value.status !== 'measured' || complete, 'Measured source requires full coverage');
  requireCondition(value.status !== 'partial' || (!complete && records.length > 0), 'Partial source requires incomplete observed coverage');
  requireCondition(['measured', 'partial'].includes(value.status) || records.length === 0, 'Unavailable source cannot carry observations');
  const metric = value.metrics.find(item => item.name === 'implementationSloc');
  requireCondition(metric?.unit === 'lines' && metric.status === value.status &&
    metric.value === (value.status === 'measured' ? subtotal : null), 'Implementation metric does not reconcile');
}

export function normalizeMeasurement(value) {
  validateEnvelope(value);
  if (value.measurementKind === 'source') validateSource(value);
  else requireCondition(value.source === null, 'Source payload only applies to source kind');
  const key = artifactPayloadKey(value);
  if (key) {
    fields(value[key], ['artifactSetSha256', 'data'], key + ' payload');
    requireCondition(digest(value[key].artifactSetSha256), 'Invalid artifact set digest');
    requireCondition(['measured', 'partial'].includes(value.status) ? plain(value[key].data) : value[key].data === null,
      'Invalid artifact payload status');
    validateArtifactPayload(key, value[key].data, value.status, value.metrics);
  }
  const normalized = {
    ...value,
    limitations: [...value.limitations].sort(),
    evidence: [...value.evidence].sort((a, b) => order(a.reference, b.reference)),
    metrics: [...value.metrics].sort((a, b) => order(a.name, b.name)),
    source: value.source === null ? null : {
      ...value.source,
      records: value.source.records.map(record => ({
        ...record, packageRefs: [...record.packageRefs].sort(), surfaceRefs: [...record.surfaceRefs].sort(),
        owner: { ...record.owner, candidates: [...record.owner.candidates].sort() },
      })).sort((a, b) => order(a.path, b.path)),
    },
  };
  return canonical(normalized);
}

export function serializeMeasurement(value) {
  return canonicalJson(normalizeMeasurement(value)) + '\n';
}

// Conservative compatibility: changing the lockfile or graph version requires remeasurement.
export function comparableMeasurements(left, right) {
  const a = normalizeMeasurement(left);
  const b = normalizeMeasurement(right);
  const metricShape = item => item.metrics.map(({ name, unit, status }) => ({ name, unit, status }));
  return a.status === 'measured' && b.status === 'measured' &&
    canonicalJson(comparisonIdentity(a)) === canonicalJson(comparisonIdentity(b)) &&
    canonicalJson(metricShape(a)) === canonicalJson(metricShape(b));
}
