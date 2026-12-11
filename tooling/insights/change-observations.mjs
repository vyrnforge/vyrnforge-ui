import { canonicalJson } from './contract.mjs';
import { validateSourceReport } from './source-report.mjs';
import { validateArtifactReport } from './artifact-report.mjs';
import { runtimeCategories } from './source-classification.mjs';

const order = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const same = (a, b) => canonicalJson(a) === canonicalJson(b);
const ordered = values => [...new Set(values)].sort(order);
const requiredAnalyzerPaths = [
  'tooling/package-model.mjs', 'tooling/product/component-paths.mjs',
  'tooling/product/discover-product-graph.mjs', 'tooling/product/package-layout.mjs',
  'tooling/product/package-projection.mjs', 'tooling/testing/discover-product-units.mjs',
  'tooling/testing/workspace-import-evidence.mjs', 'tooling/insights/source-classification.mjs',
  'tooling/insights/source-lines.mjs',
];

function measured(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid observation value');
  return value;
}
export function metricDelta(name, unit, base, head, reason = null) {
  if (base !== null) measured(base);
  if (head !== null) measured(head);
  return { name, unit, base, head,
    status: reason || base === null || head === null ? 'unavailable' : 'measured',
    delta: reason || base === null || head === null ? null : head - base,
    reason: reason ?? (base === null || head === null ? 'Measurement unavailable' : null) };
}

function assertRevision(repository, commit, tree, expected, side) {
  const sha = side === 'base' ? expected.comparisonBase : expected.headCommit;
  const treeSha = side === 'base' ? expected.baseTree : expected.headTree;
  if (repository !== 'vyrnforge/vyrnforge-ui' || commit !== sha || tree !== treeSha) {
    throw new Error('Observation does not belong to the compared repository revision');
  }
}

function sourceIdentity(report, revision, side) {
  validateSourceReport(report);
  const { measurement, inventory } = report;
  assertRevision(measurement.repository, measurement.commitSha, inventory.treeSha, revision, side);
  if (inventory.treeListingSha256 !== revision[side === 'base' ? 'baseInventorySha256' : 'headInventorySha256']) {
    throw new Error('Source report inventory differs from comparison inventory');
  }
  return {
    measurementId: measurement.measurementId, commitSha: measurement.commitSha,
    treeSha: inventory.treeSha, inventorySha256: inventory.treeListingSha256,
    configurationSha256: measurement.configurationSha256, lockfileSha256: measurement.lockfileSha256,
    graphSchemaVersion: measurement.graphSchemaVersion, toolchain: measurement.toolchain,
    status: measurement.status, evidence: measurement.evidence,
  };
}

function analyzerIdentity(report) {
  const entries = report.configuration.analyzer;
  if (!Array.isArray(entries)) return null;
  const result = requiredAnalyzerPaths.map(path => entries.filter(item => item.path === path));
  if (result.some(matches => matches.length !== 1 || !/^[a-f0-9]{64}$/u.test(matches[0].contentSha256))) return null;
  return result.map(matches => matches[0]);
}

function sourceIncompatibility(base, head) {
  const a = base.measurement, b = head.measurement;
  const left = analyzerIdentity(base), right = analyzerIdentity(head);
  if (!left || !right || !same(left, right) || a.schemaVersion !== b.schemaVersion ||
    a.graphSchemaVersion !== b.graphSchemaVersion || !same(a.scenario, b.scenario) ||
    !same(a.subject, b.subject) || base.configuration.parserPolicy !== 'lexical-v1' ||
    head.configuration.parserPolicy !== 'lexical-v1' || !same(a.toolchain, b.toolchain)) {
    return 'Source measurement method or toolchain compatibility not established';
  }
  if (a.lockfileSha256 !== b.lockfileSha256) return 'Source parser dependency resolution may differ (lockfile changed)';
  return null;
}

function scopes(report) {
  const result = new Map([['repository:implementation', []], ['shared:implementation', []]]);
  const add = (name, row) => {
    if (!result.has(name)) result.set(name, []);
    result.get(name).push(row);
  };
  for (const row of report.measurement.source.records) {
    if (!runtimeCategories.has(row.category) || row.availability !== 'included') continue;
    add('repository:implementation', row);
    if (row.surface === 'shared') add('shared:implementation', row);
    add('owner:' + row.owner.id, row);
    add('surface:' + (row.surface ?? 'notApplicable'), row);
    add('category:' + row.category, row);
    add('language:' + row.language, row);
    add('responsibility:' + (row.responsibility ?? 'notApplicable'), row);
    if (row.family !== null) add('family:' + row.responsibility + '/' + row.family, row);
    for (const pkg of row.packageRefs) add('packageContribution:' + pkg, row);
    for (const surface of [row.surface ?? 'notApplicable']) add('ownerSurface:' + row.owner.id + '/' + surface, row);
  }
  return result;
}

function sourceScope(report, records) {
  const rows = report.measurement.source.records;
  // Unknown classifications may conceal admitted source in any scope.
  // Unavailable YAML lexical measurements do not invalidate fully classified
  // and covered admitted runtime source observations.
  if (rows.some(row => row.category === 'unknown') || report.measurement.source.coverage.expectedPaths !== rows.length) {
    return { files: null, bytes: null, sloc: null };
  }
  const entries = new Map(report.inventory.entries.map(entry => [entry.path, entry]));
  const bytesKnown = records.every(row => entries.get(row.path)?.contentSha256 !== null &&
    Number.isSafeInteger(entries.get(row.path)?.bytes));
  const linesKnown = records.every(row => row.lines.status === 'measured' ||
    row.category === 'runtimeAsset' && row.lines.status === 'notApplicable');
  return {
    files: records.length,
    bytes: bytesKnown ? measured(records.reduce((sum, row) => sum + entries.get(row.path).bytes, 0)) : null,
    sloc: linesKnown ? measured(records.reduce((sum, row) => sum + (row.lines.sloc ?? 0), 0)) : null,
  };
}

export function compareSourceReports(base, head, revision) {
  const baseIdentity = base ? sourceIdentity(base, revision, 'base') : null;
  const headIdentity = head ? sourceIdentity(head, revision, 'head') : null;
  if (!base || !head) return { status: 'missing', base: baseIdentity, head: headIdentity, reason: 'Source report pair unavailable', scopes: [] };
  const reason = sourceIncompatibility(base, head);
  const a = scopes(base), b = scopes(head);
  const rows = ordered([...a.keys(), ...b.keys()]).map(id => {
    const left = sourceScope(base, a.get(id) ?? []);
    const right = sourceScope(head, b.get(id) ?? []);
    return { id, nonAdditive: id.startsWith('packageContribution:'),
      metrics: [metricDelta('authoredFiles', 'files', left.files, right.files, reason),
        metricDelta('authoredBytes', 'bytes', left.bytes, right.bytes, reason),
        metricDelta('authoredSloc', 'lines', left.sloc, right.sloc, reason)] };
  });
  return { status: reason ? 'confounded' : rows.some(row => row.metrics.some(metric => metric.status !== 'measured')) ? 'partial' : 'measured',
    base: baseIdentity, head: headIdentity, reason, scopes: rows };
}

function artifactIdentity(report, revision, side) {
  validateArtifactReport(report);
  const c = report.context;
  assertRevision(c.repository, c.commitSha, c.treeSha, revision, side);
  return { commitSha: c.commitSha, treeSha: c.treeSha, artifactSetSha256: c.artifactSetSha256,
    lockfileSha256: c.lockfileSha256, resolvedExternalDependenciesSha256: c.resolvedExternalDependenciesSha256,
    dependencyEvidenceSha256: c.dependencies.sha256, toolchain: c.toolchain,
    configuration: c.configuration, status: report.status };
}

function artifactEntries(report) {
  const entries = [...report.distributions, ...report.bundles];
  const result = new Map(entries.map(entry => {
    const m = entry.measurement;
    return [canonicalJson([m.measurementKind, m.subject, m.scenario.id]), entry];
  }));
  if (result.size !== entries.length) throw new Error('Ambiguous artifact scenario identity');
  return result;
}

function artifactReasons(a, b, base, head) {
  const reasons = [];
  if (base.lockfileSha256 !== head.lockfileSha256) reasons.push('Committed lockfile changed');
  if (base.resolvedExternalDependenciesSha256 !== head.resolvedExternalDependenciesSha256) reasons.push('Resolved external dependency identity changed');
  if (!same(base.configuration, head.configuration)) reasons.push('Build, optimization or measurement configuration changed');
  if (!same(base.toolchain, head.toolchain)) reasons.push('Artifact toolchain changed');
  if (!same(a.scenario, b.scenario)) reasons.push('Scenario, selected exports, peer or CSS policy changed');
  if (a.measurement.schemaVersion !== b.measurement.schemaVersion ||
    a.measurement.graphSchemaVersion !== b.measurement.graphSchemaVersion) reasons.push('Artifact schema changed');
  return reasons;
}

function retained(entry) {
  const files = entry?.measurement.consumerBundle?.data?.files;
  return files ? ordered(files.flatMap(file => file.retainedInputs.filter(input => input.bytesInOutput > 0)
    .map(input => file.category + ':' + input.path))) : null;
}

export function compareArtifactReports(base, head, revision) {
  const baseIdentity = base ? artifactIdentity(base, revision, 'base') : null;
  const headIdentity = head ? artifactIdentity(head, revision, 'head') : null;
  if (!base || !head) return { status: 'missing', base: baseIdentity, head: headIdentity, reason: 'Compatible observed artifact report pair unavailable', observations: [] };
  const a = artifactEntries(base), b = artifactEntries(head);
  const observations = ordered([...a.keys(), ...b.keys()]).map(id => {
    const left = a.get(id), right = b.get(id);
    const reasons = !left || !right ? ['Observation absent at one revision'] : artifactReasons(left, right, baseIdentity, headIdentity);
    if (left?.measurement.status !== 'measured' || right?.measurement.status !== 'measured') reasons.push('One or both observations are unavailable');
    const ma = new Map((left?.measurement.metrics ?? []).map(metric => [metric.name, metric]));
    const mb = new Map((right?.measurement.metrics ?? []).map(metric => [metric.name, metric]));
    const metrics = ordered([...ma.keys(), ...mb.keys()]).map(name => {
      const x = ma.get(name), y = mb.get(name);
      const reason = !x || !y || x.unit !== y.unit ? 'Metric shape changed or is unavailable' : reasons.join('; ') || null;
      return metricDelta(name, x?.unit ?? y.unit, x?.value ?? null, y?.value ?? null, reason);
    });
    const lr = retained(left), rr = retained(right);
    return { id, baseMeasurementId: left?.measurement.measurementId ?? null,
      headMeasurementId: right?.measurement.measurementId ?? null,
      baseScenario: left?.scenario ?? null, headScenario: right?.scenario ?? null,
      status: !left || !right ? 'missing' : reasons.length ? 'confounded' : metrics.some(metric => metric.status !== 'measured') ? 'partial' : 'measured',
      reasons, metrics,
      retainedOnlyAtBase: !reasons.length && lr && rr ? lr.filter(input => !rr.includes(input)) : null,
      retainedOnlyAtHead: !reasons.length && lr && rr ? rr.filter(input => !lr.includes(input)) : null };
  });
  return { status: observations.length > 0 && observations.every(row => row.status === 'measured') && base.status === 'measured' && head.status === 'measured' ? 'measured' : 'partial',
    base: baseIdentity, head: headIdentity, reason: null, observations,
    limitations: ['Observed artifact deltas are not causal source attribution', 'Independent clean rebuild reproducibility is not established',
      'Consumer transitive dependency resolution is recorded, not independently frozen'] };
}
