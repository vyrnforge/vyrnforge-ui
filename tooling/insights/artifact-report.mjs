import { canonicalJson, measurementIdentity, normalizeMeasurement } from './contract.mjs';
import { sha256 } from './package-archive.mjs';
import { validateDistribution } from './distribution-collector.mjs';
import { bundleTotals } from './bundle-engine.mjs';

const hash = value => sha256(canonicalJson(value));
const sort = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const metric = (name, unit, value, status = 'measured') => ({ name, unit, status, value: status === 'measured' ? value : null });
const unavailableMetrics = (kind, status) => (kind === 'distribution' ? distributionMetrics(null) : bundleMetrics(null))
  .map(item => ({ ...item, status, value: null }));

function distributionMetrics(data) {
  return [
    metric('tarballBytes', 'bytes', data?.tarballBytes),
    metric('unpackedPayloadBytes', 'bytes', data?.payloadBytes),
    metric('uncompressedArchiveOverheadBytes', 'bytes', data?.archiveOverheadBytes),
    metric('fileCount', 'files', data?.fileCount),
    metric('publicEntrypointCount', 'files', data?.publicEntrypoints.length),
    ...['javascript', 'css', 'declarations', 'sourceMaps', 'assets', 'other'].map(category =>
      metric(category + 'Bytes', 'bytes', data?.byCategory[category])),
  ];
}

function bundleMetrics(data) {
  return ['javascript', 'css', 'assets', 'other'].flatMap(category =>
    ['bytes', 'gzipBytes', 'brotliBytes'].map(key => metric(category + key[0].toUpperCase() + key.slice(1),
      'bytes', data?.totals[category][key])));
}

function evidence(context, scenario, data) {
  return Object.entries({ 'artifact-context.json': context, 'scenario.json': scenario, 'payload.json': data })
    .map(([reference, content]) => ({ reference, sha256: hash(content), runId: null, runAttempt: null }));
}

export function createArtifactMeasurement(context, kind, subject, scenario, data, status = 'measured', limitations = []) {
  const value = {
    schemaVersion: 1, measurementKind: kind, repository: context.repository, commitSha: context.commitSha,
    baseSha: null, comparisonMode: null, subject, graphSchemaVersion: context.graphSchemaVersion,
    scenario: { id: scenario.id, version: scenario.version }, toolchain: context.toolchain,
    configurationSha256: hash({ build: context.configuration, scenario }), lockfileSha256: context.lockfileSha256,
    measuredAt: context.measuredAt, status, evidence: evidence(context, scenario, data),
    limitations, metrics: status === 'measured' ? (kind === 'distribution' ? distributionMetrics(data) : bundleMetrics(data))
      : unavailableMetrics(kind, status),
    source: null, [kind]: { artifactSetSha256: context.artifactSetSha256, data },
  };
  return normalizeMeasurement({ ...value, measurementId: measurementIdentity(value) });
}

function comparePair(root, subpath) {
  const a = root.measurement.consumerBundle.data;
  const b = subpath.measurement.consumerBundle.data;
  if (!a || !b || root.measurement.status !== 'measured' || subpath.measurement.status !== 'measured') {
    return { status: 'unsupported', reason: 'One or both public routes unavailable', deltas: null, retainedOnlyAtRoot: null, retainedOnlyAtSubpath: null };
  }
  const compareShape = entry => {
    const { id: _id, route: _route, imports, ...rest } = entry.scenario;
    return { ...rest, imports: imports.map(item => item.exports) };
  };
  if (canonicalJson(compareShape(root)) !== canonicalJson(compareShape(subpath)) ||
      root.measurement.consumerBundle.artifactSetSha256 !== subpath.measurement.consumerBundle.artifactSetSha256 ||
      root.measurement.commitSha !== subpath.measurement.commitSha) throw new Error('Incompatible root/subpath scenario');
  const retained = data => new Set(data.files.flatMap(file => file.retainedInputs.filter(input => input.bytesInOutput > 0)
    .map(input => file.category + ':' + input.path)));
  const left = retained(a);
  const right = retained(b);
  return { status: 'measured', deltas: Object.fromEntries(Object.entries(a.totals).map(([category, counts]) => [category,
    Object.fromEntries(Object.entries(counts).map(([key, number]) => [key, number - b.totals[category][key]]))])),
    retainedOnlyAtRoot: [...left].filter(input => !right.has(input)).sort(),
    retainedOnlyAtSubpath: [...right].filter(input => !left.has(input)).sort() };
}

export function rootSubpathComparisons(entries) {
  const byId = new Map(entries.map(entry => [entry.scenario.id, entry]));
  const comparisons = [];
  for (const entry of entries.filter(item => item.scenario.route === 'root')) {
    const subpathId = entry.scenario.id.replace(':root:', ':subpath:');
    const other = byId.get(subpathId);
    if (!other) throw new Error('Missing paired subpath scenario');
    comparisons.push({ root: entry.scenario.id, subpath: other.scenario.id, ...comparePair(entry, other) });
  }
  return comparisons.sort((a, b) => sort(a.root, b.root));
}

export function validateArtifactReport(report) {
  const { context, distributions, bundles, unavailable, selection, comparisons, status } = report;
  if (!/^[a-f0-9]{40}$/u.test(context.commitSha) || !/^[a-f0-9]{40}$/u.test(context.treeSha) ||
      !/^[a-f0-9]{64}$/u.test(context.lockfileSha256)) throw new Error('Invalid source provenance');
  const { sha256: dependencyDigest, ...dependencies } = context.dependencies;
  if (hash(dependencies) !== dependencyDigest || hash(context.artifacts) !== context.artifactSetSha256) {
    throw new Error('Artifact or dependency provenance mismatch');
  }
  const names = context.artifacts.map(item => item.name);
  if (new Set(names).size !== names.length || canonicalJson(names) !== canonicalJson([...names].sort())) {
    throw new Error('Artifact inventory mismatch');
  }
  for (const [kind, entries] of [['distribution', distributions], ['consumerBundle', bundles]]) {
    const ids = new Set();
    for (const { scenario, measurement } of entries) {
      const normalized = normalizeMeasurement(measurement);
      const data = normalized[kind].data;
      if (ids.has(normalized.measurementId) || normalized.measurementKind !== kind) throw new Error('Duplicate or invalid measurement');
      ids.add(normalized.measurementId);
      if (normalized.status === 'measured') {
        if (kind === 'distribution') {
          validateDistribution(data);
          const artifact = context.artifacts.find(item => item.name === data.name);
          if (!artifact || artifact.tarballSha256 !== data.tarballSha256 ||
              artifact.manifestSha256 !== data.manifestSha256 || artifact.version !== data.version) throw new Error('Distribution artifact mismatch');
        } else if (canonicalJson(bundleTotals(data.files, data.inputs)) !== canonicalJson(data.totals)) {
          throw new Error('Bundle output arithmetic mismatch');
        }
      }
      const expected = createArtifactMeasurement(context, kind, normalized.subject, scenario, data, normalized.status, normalized.limitations);
      if (canonicalJson(expected) !== canonicalJson(normalized)) throw new Error('Measurement identity, arithmetic or evidence mismatch');
    }
  }
  if (canonicalJson(rootSubpathComparisons(bundles)) !== canonicalJson(comparisons)) throw new Error('Comparison evidence mismatch');
  if (selection.kind === 'packages' && bundles.length || selection.kind === 'bundles' && distributions.length !== names.length ||
      selection.kind === 'packages' && distributions.length !== selection.packages.length) throw new Error('Incomplete selected distribution inventory');
  const expectedStatus = bundles.some(entry => entry.measurement.status !== 'measured') ||
    unavailable.some(entry => !['notApplicable'].includes(entry.status)) ? 'partial' : 'measured';
  if (status !== expectedStatus) throw new Error('Report status mismatch');
  return report;
}

export function serializeArtifactReport(report) {
  return canonicalJson(validateArtifactReport(report)) + '\n';
}

export function semanticArtifactReport(report) {
  const { measuredAt: _time, ...context } = report.context;
  const strip = entries => entries.map(entry => {
    const { measuredAt: _attempt, evidence: _evidence, ...measurement } = entry.measurement;
    return { ...entry, measurement };
  });
  return canonicalJson({ ...report, context, distributions: strip(report.distributions), bundles: strip(report.bundles) });
}
