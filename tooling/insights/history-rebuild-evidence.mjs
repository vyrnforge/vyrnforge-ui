import { canonicalJson } from './contract.mjs';
import { validateArtifactReport } from './artifact-report.mjs';

const same = (a, b) => canonicalJson(a) === canonicalJson(b);
const ordered = values => [...values].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const observation = (id, equal) => ({ id, status: equal ? 'equal' : 'different' });

// Evidence comparison only: equality cannot prove independent execution.
// A trusted orchestrator must establish distinct clean checkouts and executions.
export function compareRebuildObservations(first, second) {
  validateArtifactReport(first);
  validateArtifactReport(second);
  const a = first.context, b = second.context;
  const comparable = a.repository === b.repository && a.commitSha === b.commitSha &&
    a.treeSha === b.treeSha && a.lockfileSha256 === b.lockfileSha256 &&
    a.graphSchemaVersion === b.graphSchemaVersion && same(a.toolchain, b.toolchain) &&
    same(a.configuration, b.configuration) && same(first.selection, second.selection);
  if (!comparable) return { status: 'incompatible', reason: 'Revision, method, toolchain or selection differs', checks: [] };
  if (!a.frozenConsumer || !b.frozenConsumer || a.frozenConsumer.mode !== 'capture' ||
      b.frozenConsumer.mode !== 'replay' || a.frozenConsumer.sha256 !== b.frozenConsumer.sha256) {
    return { status: 'unavailable', reason: 'Capture and frozen consumer replay evidence required', checks: [] };
  }
  const payloads = report => ordered(report.distributions.map(({ measurement: m }) => ({
    id: m.subject.id,
    records: m.distribution.data.records,
    publicEntrypoints: m.distribution.data.publicEntrypoints,
  })));
  const bundles = report => ordered(report.bundles.map(({ measurement: m }) => ({
    id: m.scenario.id, status: m.status, data: m.consumerBundle.data, limitations: m.limitations,
  })));
  const checks = [
    observation('archive-identities', same(a.artifacts, b.artifacts)),
    observation('unpacked-payloads', same(payloads(first), payloads(second))),
    observation('resolved-dependencies', a.dependencies.sha256 === b.dependencies.sha256 &&
      a.resolvedExternalDependenciesSha256 === b.resolvedExternalDependenciesSha256),
    ...(first.selection.kind === 'bundles' ? [
      observation('bundle-outputs', same(bundles(first), bundles(second))),
      observation('scenario-coverage', same(first.componentInventory, second.componentInventory) && same(first.unavailable, second.unavailable)),
    ] : []),
  ];
  const complete = first.status === 'measured' && second.status === 'measured';
  return { status: checks.some(check => check.status === 'different') ? 'different' : complete ? 'equal' : 'partial',
    reason: complete ? null : 'One or both reports have unavailable scenario evidence', checks,
    independentExecution: 'not established by report comparison' };
}
