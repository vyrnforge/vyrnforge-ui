import { createHash } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { canonicalJson, measurementIdentity, normalizeMeasurement } from './contract.mjs';
import { collectGitChanges } from './git-changes.mjs';
import { observeSourceRevision } from './source-collector.mjs';
import { changeAttribution, classifyComparison, physicalTotal } from './change-attribution.mjs';
import { compareSourceReports, compareArtifactReports, metricDelta } from './change-observations.mjs';
import { collectContractChanges } from './change-contract-evidence.mjs';
import { createSemanticImpact } from '../impact/plan.mjs';
import { git } from './inventory.mjs';

const repository = 'vyrnforge/vyrnforge-ui';
const defaultRoot = fileURLToPath(new URL('../../', import.meta.url));
const hash = value => createHash('sha256').update(canonicalJson(value)).digest('hex');
const same = (a, b) => canonicalJson(a) === canonicalJson(b);
const count = n => Number.isSafeInteger(n) && n >= 0;
const oid = value => /^[a-f0-9]{40}$/u.test(value ?? '');
const digest = value => /^[a-f0-9]{64}$/u.test(value ?? '');
const require = (condition, message) => { if (!condition) throw new Error(message); };

function observe(ref, root, measuredAt) {
  try { return observeSourceRevision(ref, root, measuredAt); }
  catch { return null; }
}

function validationSelection(root, evidence, observation) {
  // Existing planner has current-checkout filesystem dependencies. Never
  // represent a replay from a different checkout as historical selection.
  const unavailable = { status: 'missing', plan: null, reason: 'Exact clean head checkout required for validation-selection replay' };
  if (!observation) return unavailable;
  try {
    if (realpathSync(process.cwd()) !== realpathSync(root) ||
      git(root, ['rev-parse', 'HEAD']).toString().trim() !== evidence.provenance.headCommit ||
      git(root, ['status', '--porcelain', '--untracked-files=normal']).length) return unavailable;
    const paths = [...new Set(evidence.files.flatMap(file => [file.oldPath, file.newPath]).filter(Boolean))].sort();
    const mode = evidence.provenance.mode === 'mergeBase' ? 'pr' : 'main';
    const plan = createSemanticImpact(paths, { mode });
    return { status: 'measured', plan, reason: 'Replayed selector; not evidence of actual CI execution' };
  } catch { return { status: 'unsupported', plan: null, reason: 'Existing validation selector could not be replayed' }; }
}

function summaryMetrics(change) {
  const rows = change.attribution;
  const sloc = change.source.scopes.find(row => row.id === 'repository:implementation')?.metrics;
  const measured = (name, unit, value, available = true) => ({
    name, unit, status: available ? 'measured' : 'partial', value: available ? value : null,
  });
  const delta = (name, unit, metric) => measured(name, unit, metric?.delta ?? null, metric?.status === 'measured');
  return [
    measured('changedFiles', 'files', rows.files.length),
    measured('implementationPhysicalAdded', 'lines', rows.implementationChurn.added, rows.implementationChurn.status === 'measured'),
    measured('implementationPhysicalDeleted', 'lines', rows.implementationChurn.deleted, rows.implementationChurn.status === 'measured'),
    measured('implementationPhysicalNet', 'lineDelta', rows.implementationChurn.net, rows.implementationChurn.status === 'measured'),
    delta('implementationSlocDelta', 'lineDelta', sloc?.find(row => row.name === 'authoredSloc')),
    delta('implementationBytesDelta', 'byteDelta', sloc?.find(row => row.name === 'authoredBytes')),
    measured('completeChangeEvidence', 'files', rows.files.length, limitations(change).length === 0),
  ].sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
}

function limitations(change) {
  const reasons = [];
  if (!change.attribution.coverage.baseGraph || !change.attribution.coverage.headGraph) reasons.push('One or both revision graphs could not be established with the supported discovery engine');
  if (change.attribution.coverage.unknownChangedPaths || change.attribution.unchangedClassificationTransitions?.some(row => row.status !== 'measured')) reasons.push('Changed path classification or ownership is incomplete');
  if (change.attribution.dependencyExposure.status !== 'measured') reasons.push('Dependency exposure evidence is incomplete');
  if (change.source.status !== 'measured') reasons.push('Compatible source measurement coverage is incomplete');
  if ([change.attribution.coverage.baseLexical, change.attribution.coverage.headLexical].includes('unsupported')) reasons.push('Historical lexical toolchain provenance unavailable; revision-local ownership is separately observed');
  if (change.artifacts.status !== 'measured') reasons.push('Compatible observed distribution or consumer-bundle coverage is incomplete');
  if (change.contracts.status !== 'measured') reasons.push('Public contract or dependency evidence is incomplete');
  if (change.validationSelection.status !== 'measured') reasons.push('Historical validation selection is unavailable');
  return reasons.sort();
}

function configuration(change) {
  return { version: 1, git: change.git.configuration,
    sourceBase: change.source.base?.measurementId ?? null,
    sourceHead: change.source.head?.measurementId ?? null,
    artifactBase: change.artifacts.base ? { configuration: change.artifacts.base.configuration, artifactSetSha256: change.artifacts.base.artifactSetSha256 } : null,
    artifactHead: change.artifacts.head ? { configuration: change.artifacts.head.configuration, artifactSetSha256: change.artifacts.head.artifactSetSha256 } : null,
    artifactObservations: change.artifacts.observations.map(row => [row.id, row.baseMeasurementId, row.headMeasurementId]),
    sourcePolicy: 'lexical-v1; independently complete admitted scope',
    artifactPolicy: 'observed compatible pairs; no causal attribution',
    attributionPolicy: 'revision-local ownership; old and new physical diff sides',
  };
}

function validateDeltas(groups) {
  const ids = new Set();
  for (const group of groups) {
    require(typeof group.id === 'string' && !ids.has(group.id), 'Duplicate observation scope');
    ids.add(group.id);
    const names = new Set();
    for (const metric of group.metrics) {
      require(!names.has(metric.name), 'Duplicate observation metric');
      names.add(metric.name);
      require(same(metric, metricDelta(metric.name, metric.unit, metric.base, metric.head, metric.reason)), 'Delta does not reconcile');
    }
  }
}

export function validateChangeReport(report) {
  const { measurement, change } = report;
  const p = change.git.provenance;
  require([p.baseCommit, p.headCommit, p.comparisonBase, p.baseTree, p.headTree].every(oid) &&
    [p.baseInventorySha256, p.headInventorySha256].every(digest), 'Invalid revision provenance');
  require(p.mode === 'mergeBase' ? p.mergeBase === p.comparisonBase : p.mergeBase === null && p.comparisonBase === p.baseCommit, 'Invalid effective base');
  require(change.git.configuration.attributeTree === p.headTree, 'Diff attributes do not match head tree');
  const rows = change.attribution;
  const oldPaths = new Set(), newPaths = new Set();
  for (const row of rows.files) {
    require(['A', 'D', 'M', 'R', 'T'].includes(row.status), 'Unknown change kind');
    for (const [path, oidValue, side, seen] of [[row.oldPath, row.oldOid, row.before, oldPaths], [row.newPath, row.newOid, row.after, newPaths]]) {
      require(path === null ? oidValue === null && side.state === 'absent' && side.record === null :
        typeof path === 'string' && !seen.has(path) && oid(oidValue) && ['observed', 'unavailable'].includes(side.state) &&
        (side.record === null ? side.state === 'unavailable' : side.record.path === path), 'Invalid or duplicate changed path');
      if (path !== null) seen.add(path);
    }
    require(row.contentKind === 'text' ? row.physicalLines && count(row.physicalLines.added) && count(row.physicalLines.deleted) :
      row.physicalLines === null && ['binary', 'submodule', 'fileType'].includes(row.contentKind), 'Invalid physical churn evidence');
    require(row.oldOid !== row.newOid || !row.physicalLines || row.physicalLines.added === 0 && row.physicalLines.deleted === 0, 'Unchanged content cannot have churn');
  }
  require(same(rows.implementationChurn, physicalTotal(rows.files)), 'Implementation churn does not reconcile');
  require(rows.classification === classifyComparison(rows.files), 'Change classification does not reconcile');
  require(same(rows.counts, Object.fromEntries(['A', 'D', 'M', 'R', 'T'].map(status => [status, rows.files.filter(row => row.status === status).length]))), 'File counts do not reconcile');
  require(rows.nontextChanges === rows.files.filter(row => row.contentKind !== 'text').length &&
    rows.categoryTransitions === rows.files.filter(row => row.categoryTransition === true).length &&
    rows.ownershipTransitions === rows.files.filter(row => row.ownershipTransition === true).length, 'Change totals do not reconcile');
  require(rows.coverage.unknownChangedPaths === rows.files.filter(row => row.before.state === 'unavailable' || row.after.state === 'unavailable').length, 'Changed path coverage does not reconcile');
  require(rows.coverage.baseGraph === (rows.graphs.base !== null) && rows.coverage.headGraph === (rows.graphs.head !== null), 'Graph coverage does not reconcile');
  for (const [graph, lexical] of [[rows.coverage.baseGraph, rows.coverage.baseLexical], [rows.coverage.headGraph, rows.coverage.headLexical]]) require(graph ? ['observed', 'unsupported'].includes(lexical) : lexical === 'missing', 'Lexical and graph coverage do not reconcile');
  if (rows.unchangedClassificationTransitions !== null) {
    const seen = new Set();
    for (const row of rows.unchangedClassificationTransitions) {
      require(typeof row.path === 'string' && !seen.has(row.path) && !oldPaths.has(row.path) && !newPaths.has(row.path) &&
        !same(row.before, row.after) && row.status === (row.before.category === 'unknown' || row.after.category === 'unknown' ? 'partial' : 'measured'),
      'Invalid unchanged path classification transition');
      seen.add(row.path);
    }
  }
  for (const unit of rows.units) {
    const owned = rows.files.filter(row => row.before.record?.owner.id === unit.id || row.after.record?.owner.id === unit.id);
    require(unit.direct === (owned.length > 0) && same(unit.changedPaths, owned.map(row => ({ oldPath: row.oldPath, newPath: row.newPath }))), 'Direct owner evidence does not reconcile');
    require(same(unit.classificationChangedPaths, (rows.unchangedClassificationTransitions ?? []).filter(row => row.before.owner.id === unit.id || row.after.owner.id === unit.id).map(row => row.path)), 'Owner classification transition does not reconcile');
  }
  validateDeltas(change.source.scopes);
  validateDeltas(change.artifacts.observations);
  const normalized = normalizeMeasurement(measurement);
  require(measurement.measurementKind === 'change' && measurement.repository === repository &&
    measurement.commitSha === p.headCommit && measurement.baseSha === p.comparisonBase && measurement.comparisonMode === p.mode &&
    measurement.configurationSha256 === hash(configuration(change)) &&
    measurement.lockfileSha256 === change.contracts.lockfile.head.sha256, 'Measurement provenance mismatch');
  const reasons = limitations(change);
  require(measurement.status === (reasons.length ? 'partial' : 'measured') &&
    same(measurement.limitations, reasons) && same(measurement.metrics, summaryMetrics(change)), 'Measurement summary does not reconcile');
  require(same(normalized, measurement) && same(measurement.evidence, [{ reference: 'change.json', sha256: hash(change), runId: null, runAttempt: null }]), 'Change evidence digest mismatch');
  return report;
}

export function collectChangeReport({ base, head, mode = 'revision', baseSource = null, headSource = null,
  baseArtifacts = null, headArtifacts = null, root = defaultRoot, measuredAt = new Date().toISOString() }) {
  const evidence = collectGitChanges(root, base, head, mode);
  const p = evidence.provenance;
  const old = observe(p.comparisonBase, root, measuredAt);
  const next = p.comparisonBase === p.headCommit ? old : observe(p.headCommit, root, measuredAt);
  const change = {
    version: 1,
    git: { provenance: p, configuration: evidence.configuration },
    attribution: changeAttribution(evidence, old, next),
    source: compareSourceReports(baseSource ?? old?.report ?? null, headSource ?? next?.report ?? null, p),
    artifacts: compareArtifactReports(baseArtifacts, headArtifacts, p),
    contracts: collectContractChanges(root, evidence),
    validationSelection: validationSelection(root, evidence, next),
  };
  const reasons = limitations(change);
  if (!digest(change.contracts.lockfile.head.sha256)) throw new Error('Head lockfile provenance unavailable');
  const value = {
    schemaVersion: 1, measurementKind: 'change', repository, commitSha: p.headCommit, baseSha: p.comparisonBase,
    comparisonMode: p.mode, subject: { kind: 'repository', id: repository },
    graphSchemaVersion: next?.graph?.schemaVersion ?? old?.graph?.schemaVersion ?? 3,
    scenario: { id: 'committed-revision-change', version: 1 },
    toolchain: { git: evidence.configuration.git, node: process.version },
    configurationSha256: hash(configuration(change)), lockfileSha256: change.contracts.lockfile.head.sha256,
    measuredAt, status: reasons.length ? 'partial' : 'measured',
    evidence: [{ reference: 'change.json', sha256: hash(change), runId: null, runAttempt: null }],
    limitations: reasons, metrics: summaryMetrics(change), source: null,
  };
  return validateChangeReport({ measurement: normalizeMeasurement({ ...value, measurementId: measurementIdentity(value) }), change });
}

export function serializeChangeReport(report) {
  return canonicalJson(validateChangeReport(report)) + '\n';
}
