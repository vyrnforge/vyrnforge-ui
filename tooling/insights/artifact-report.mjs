import { canonicalJson, measurementIdentity, normalizeMeasurement } from './contract.mjs';
import { sha256 } from './package-archive.mjs';
import { validatePortableConsumerLock } from '../verify/packed-consumer-lock.mjs';
import { validateDistribution, bundleTotals, distributionMetrics, bundleMetrics, unavailableMetrics } from './artifact-validation.mjs';

const hash = value => sha256(canonicalJson(value));
const sort = (a, b) => a < b ? -1 : a > b ? 1 : 0;
function evidence(context, scenario, data) {
  const { measuredAt: _attempt, ...semanticContext } = context;
  return Object.entries({ 'artifact-context.json': semanticContext, 'scenario.json': scenario, 'payload.json': data })
    .map(([reference, content]) => ({ reference, sha256: hash(content), runId: null, runAttempt: null }));
}

export function createArtifactMeasurement(context, kind, subject, scenario, data, status = 'measured', limitations = []) {
  if (status === 'notApplicable' && !(kind === 'consumerBundle' && scenario.surface === 'web' &&
      scenario.route === 'root' && scenario.imports?.length === 1 &&
      scenario.imports[0].specifier === '@vyrnforge/web' && data === null)) {
    throw new Error('Inapplicable bundle measurement must be a Web root route');
  }
  const value = {
    schemaVersion: 1, measurementKind: kind, repository: context.repository, commitSha: context.commitSha,
    baseSha: null, comparisonMode: null, subject, graphSchemaVersion: context.graphSchemaVersion,
    scenario: { id: scenario.id, version: scenario.version }, toolchain: context.toolchain,
    configurationSha256: hash({ build: context.configuration, scenario, resolvedExternalDependencies: context.resolvedExternalDependenciesSha256 }), lockfileSha256: context.lockfileSha256,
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
  if (root.measurement.status === 'notApplicable' && subpath.measurement.status === 'measured') {
    return { status: 'notApplicable', reason: 'Installed Web root has no named runtime exports', deltas: null, retainedOnlyAtRoot: null, retainedOnlyAtSubpath: null };
  }
  if (!a || !b || root.measurement.status !== 'measured' || subpath.measurement.status !== 'measured') {
    return { status: 'unsupported', reason: 'One or both public routes unavailable', deltas: null, retainedOnlyAtRoot: null, retainedOnlyAtSubpath: null };
  }
  if (root.scenario.imports.length !== 1 || subpath.scenario.imports.length !== 1 ||
      !subpath.scenario.imports[0].specifier.startsWith(root.scenario.imports[0].specifier + '/')) throw new Error('Invalid public import pair');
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
  const { context, distributions, bundles, unavailable, componentInventory, selection, comparisons, status } = report;
  if (!/^[a-f0-9]{40}$/u.test(context.commitSha) || !/^[a-f0-9]{40}$/u.test(context.treeSha) ||
      !/^[a-f0-9]{64}$/u.test(context.lockfileSha256)) throw new Error('Invalid source provenance');
  const { sha256: dependencyDigest, ...dependencies } = context.dependencies;
  if (hash(dependencies) !== dependencyDigest || hash({ artifacts: context.artifacts, installationSha256: dependencyDigest }) !== context.artifactSetSha256) {
    throw new Error('Artifact or dependency provenance mismatch');
  }
  const externalIdentity = context.dependencies.instances.filter(item => !item.name.startsWith('@vyrnforge/'))
    .map(({ path, name, version, integrity }) => ({ path, name, version, integrity }));
  if (hash(externalIdentity) !== context.resolvedExternalDependenciesSha256) throw new Error('Resolved dependency identity mismatch');
  if (context.frozenConsumer) {
    const { lock, sha256: lockDigest, mode } = context.frozenConsumer;
    const root = lock?.packages?.[''];
    if (!root || !['capture', 'replay'].includes(mode) ||
      validatePortableConsumerLock(lock, { name: root.name, dependencies: root.dependencies }).sha256 !== lockDigest ||
      context.dependencies.consumerLockSha256 !== lockDigest ||
      context.dependencies.policy !== 'isolated npm ci; integrity-pinned portable consumer lock') {
      throw new Error('Frozen consumer evidence mismatch');
    }
    const internal = Object.keys(root.dependencies).filter(name => name.startsWith('@vyrnforge/')).sort();
    if (canonicalJson(internal) !== canonicalJson(context.artifacts.map(item => item.name).sort())) {
      throw new Error('Frozen consumer package inventory mismatch');
    }
    for (const instance of context.dependencies.instances) {
      const row = lock.packages[instance.path];
      if (!row || row.version !== instance.version ||
          !instance.name.startsWith('@vyrnforge/') && row.integrity !== instance.integrity) {
        throw new Error('Frozen consumer installed dependency mismatch');
      }
    }
    for (const absent of context.dependencies.absent ?? []) {
      const row = lock.packages[absent.path];
      if (!row?.optional || row.version !== absent.version) throw new Error('Frozen consumer missing dependency mismatch');
    }
    const observed = new Set([...context.dependencies.instances, ...(context.dependencies.absent ?? [])].map(item => item.path));
    if (Object.keys(lock.packages).filter(Boolean).some(key => !observed.has(key))) {
      throw new Error('Incomplete frozen consumer resolution evidence');
    }
  } else if (context.dependencies.consumerLockSha256) throw new Error('Missing frozen consumer lock');
  const names = context.artifacts.map(item => item.name);
  if (new Set(names).size !== names.length || canonicalJson(names) !== canonicalJson([...names].sort())) {
    throw new Error('Artifact inventory mismatch');
  }
  const byPackage = new Map(distributions.filter(item => item.measurement.status === 'measured')
    .map(item => [item.measurement.distribution.data.name, item.measurement.distribution.data]));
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
        } else {
          if (canonicalJson(bundleTotals(data.files, data.inputs)) !== canonicalJson(data.totals)) throw new Error('Bundle output arithmetic mismatch');
          for (const input of data.inputs.filter(item => item.path !== 'insights-consumer.mjs')) {
            const instance = context.dependencies.instances.filter(item => input.path.startsWith(item.path + '/'))
              .sort((a, b) => b.path.length - a.path.length)[0];
            if (!instance) throw new Error('Bundle input is not an installed package instance');
            if (instance.name.startsWith('@vyrnforge/')) {
              const artifact = byPackage.get(instance.name);
              const file = artifact?.records.find(item => item.path === input.path.slice(instance.path.length + 1));
              if (!file || file.bytes !== input.bytes || file.sha256 !== input.sha256) throw new Error('Bundle input differs from exact packed payload');
            }
          }
        }
      }
      const expected = createArtifactMeasurement(context, kind, normalized.subject, scenario, data, normalized.status, normalized.limitations);
      if (canonicalJson(expected) !== canonicalJson(normalized)) throw new Error('Measurement identity, arithmetic or evidence mismatch');
    }
  }
  if (canonicalJson(rootSubpathComparisons(bundles)) !== canonicalJson(comparisons)) throw new Error('Comparison evidence mismatch');
  const expectedNames = selection.kind === 'packages' ? selection.packages.map(name => '@vyrnforge/' + name).sort() : names;
  if (selection.kind === 'packages' && bundles.length || canonicalJson([...byPackage.keys()].sort()) !== canonicalJson(expectedNames)) {
    throw new Error('Incomplete selected distribution inventory');
  }
  if (selection.kind === 'bundles') {
    const keys = new Set();
    for (const item of componentInventory) {
      const key = item.component + ':' + item.surface;
      if (keys.has(key) || !Array.isArray(item.publicEntrypoints)) throw new Error('Invalid component inventory');
      keys.add(key);
      const scenarios = bundles.filter(entry => entry.scenario.component === item.component && entry.scenario.surface === item.surface);
      const states = unavailable.filter(entry => entry.component === item.component && entry.surface === item.surface);
      if (!scenarios.length && !states.length || !item.publicEntrypoints.length &&
          (scenarios.length || states.length !== 1 || states[0].status !== 'notApplicable')) {
        throw new Error('Component coverage does not reconcile');
      }
    }
    for (const item of unavailable) {
      if (!keys.has(item.component + ':' + item.surface) || !['notApplicable', 'unsupported', 'failed'].includes(item.status) ||
          typeof item.reason !== 'string' || !item.reason) throw new Error('Invalid unavailable scenario');
    }
    for (const { scenario } of bundles) {
      for (const specifier of [...scenario.imports.map(item => item.specifier), ...scenario.css]) {
        const parts = specifier.split('/');
        const packageName = parts.slice(0, 2).join('/');
        const exportKey = parts.length === 2 ? '.' : './' + parts.slice(2).join('/');
        if (!byPackage.get(packageName)?.publicEntrypoints.includes(exportKey)) throw new Error('Scenario does not select a public entrypoint');
      }
    }
  } else if (componentInventory.length || unavailable.length) throw new Error('Unexpected component coverage in package report');
  const expectedStatus = bundles.some(entry => !['measured', 'notApplicable'].includes(entry.measurement.status)) ||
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
    const { measuredAt: _attempt, ...measurement } = entry.measurement;
    return { ...entry, measurement };
  });
  return canonicalJson({ ...report, context, distributions: strip(report.distributions), bundles: strip(report.bundles) });
}
