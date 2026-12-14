import { sourceViews } from '../../tooling/insights/source-report.mjs';
import { runtimeCategories } from '../../tooling/insights/source-classification.mjs';

const metric = (label, value, unit, status = 'measured') => ({ label, value: value ?? null, unit, status });
const row = (key, values, detail = null) => ({ key, values, detail });
const table = (key, title, columns, rows) => ({ key, title, columns, rows });
const aggregateCells = data => [data.coveredSloc, data.files, data.coveredBytes, data.lineStatus, data.byteStatus];
const aggregateColumns = ['Scope', 'Covered lexical SLOC', 'Files', 'Covered bytes', 'Line coverage', 'Byte coverage'];
const groups = (key, title, values) => table(key, title, aggregateColumns,
  Object.entries(values).map(([id, data]) => row(id, [id, ...aggregateCells(data)])));
const view = (title, description, metrics = [], tables = []) => ({ title, description, metrics, tables });
const stringList = values => values?.join(', ') || null;
const admitted = record => runtimeCategories.has(record.category) && record.availability === 'included';

function source(report, page, detail) {
  const { views, measurement, inventory } = report;
  const records = measurement.source.records;
  if (page === 'overview') {
    const runtime = views.includedRuntime;
    return view('Overview', 'Admitted implementation scope; covered observations, not an overall quality score. Shared source is counted once. The report envelope may be partial even when admitted runtime is covered.',
      [metric('Admitted lexical SLOC', runtime.coveredSloc, 'lines', runtime.lineStatus),
        metric('Known admitted implementation files', runtime.files, 'files', measurement.source.coverage.unknownPaths ? 'partial' : 'measured'),
        metric('Covered implementation bytes', runtime.coveredBytes, 'bytes', runtime.byteStatus),
        metric('Shared implementation SLOC', views.sharedImplementation.coveredSloc, 'lines', views.sharedImplementation.lineStatus),
        metric('Components with known admitted source', Object.keys(views.byComponent).length, 'components', measurement.source.coverage.unknownPaths ? 'partial' : 'measured')],
      [groups('surfaces', 'Exclusive source by surface', views.byExclusiveSurface),
        groups('kinds', 'Product-unit kinds with admitted source', views.byUnitKind),
        groups('categories', 'Source roles (whole inventory, including excluded and draft)', views.byCategory)]);
  }
  const byOwner = new Map();
  for (const record of records) if (admitted(record) && record.owner.id?.startsWith('component:')) {
    const list = byOwner.get(record.owner.id) ?? [];
    list.push(record);
    byOwner.set(record.owner.id, list);
  }
  const tables = [table('components', 'Components with admitted source',
    ['Component identity', 'Responsibility', 'Family', 'Exclusive surfaces present', ...aggregateColumns.slice(1)],
    Object.entries(views.byComponent).map(([id, data]) => {
      const owned = byOwner.get(id) ?? [];
      return row(id, [id, stringList([...new Set(owned.map(x => x.responsibility).filter(Boolean))]),
        stringList([...new Set(owned.map(x => x.family).filter(Boolean))]),
        stringList([...new Set(owned.map(x => x.surface).filter(Boolean))]), ...aggregateCells(data)], id);
    }))];
  if (detail !== null && Object.hasOwn(views.byComponent, detail)) {
    const owned = byOwner.get(detail) ?? [];
    const bytes = new Map(inventory.entries.map(item => [item.path, item.bytes]));
    // Reuse the source collector's grouping semantics; scope is explicitly the
    // known admitted files of the selected owner, not all potentially unknown files.
    const scoped = sourceViews(owned, inventory);
    tables.push(groups('component-surfaces', 'Selected component — known exclusive source by surface', scoped.byExclusiveSurface));
    tables.push(table('component-files', 'Selected component — known admitted files',
      ['Path', 'Role', 'Surface', 'Lexical SLOC', 'Line status', 'Authored bytes'],
      owned.map(item => row(item.path, [item.path, item.category, item.surface, item.lines.sloc, item.lines.status, bytes.get(item.path) ?? null]))));
  }
  return view('Component Explorer', 'Source ownership only. The component inventory here is limited to admitted source. Dependent exposure and consumer bundle observations have distinct views.', [], tables);
}

function packages(report, detail) {
  const tables = [table('packages', 'Measured distribution observations',
    ['Package', 'Version', 'Status', 'Tarball bytes', 'Unpacked payload bytes', 'Files', 'JavaScript bytes', 'CSS bytes', 'Declarations bytes', 'Source map bytes', 'Assets bytes', 'Other bytes'],
    report.distributions.map(({ measurement: m }) => {
      const d = m.distribution.data;
      return row(m.measurementId, [m.subject.id, d?.version, m.status, d?.tarballBytes, d?.payloadBytes,
        d?.fileCount, d?.byCategory.javascript, d?.byCategory.css, d?.byCategory.declarations,
        d?.byCategory.sourceMaps, d?.byCategory.assets, d?.byCategory.other].map(x => x ?? null), m.measurementId);
    }))];
  const selected = report.distributions.find(x => x.measurement.measurementId === detail)?.measurement.distribution.data;
  if (selected) {
    tables.push(table('entrypoints', 'Selected package — public entrypoints', ['Entrypoint'],
      selected.publicEntrypoints.map(value => row(value, [value]))));
    tables.push(table('dependencies', 'Selected package — declared dependencies', ['Policy', 'Dependency', 'Range'],
      ['dependencies', 'optionalDependencies', 'peerDependencies'].flatMap(policy =>
        Object.entries(selected[policy]).map(([name, range]) => row(policy + ':' + name, [policy, name, range])))));
    tables.push(table('payload', 'Selected package — individual file payloads (compression is per file, not total transfer)',
      ['File', 'Category', 'Raw bytes', 'Individual gzip bytes', 'Individual Brotli bytes'],
      selected.records.map(x => row(x.path, [x.path, x.category, x.bytes, x.gzipBytes, x.brotliBytes]))));
  }
  tables.push(table('installed', 'Installed dependency evidence (whole observed consumer)', ['Path', 'Name', 'Version', 'Integrity'],
    report.context.dependencies.instances.map(x => row(x.path, [x.path, x.name, x.version, x.integrity ?? null]))));
  return view('Package Explorer', 'Tarball bytes and unpacked file payload bytes are distinct observations. Never add separately compressed files to infer tarball or combined transfer cost.', [], tables);
}

function bundles(report, detail) {
  const tables = [table('scenarios', 'Consumer bundle scenarios',
    ['Scenario', 'Component', 'Surface', 'Import route', 'Selection', 'CSS policy', 'Peer policy', 'Minified', 'Status', 'JS raw bytes', 'JS gzip bytes', 'JS Brotli bytes', 'CSS raw bytes', 'CSS gzip bytes', 'CSS Brotli bytes'],
    report.bundles.map(({ scenario: s, measurement: m }) => {
      const t = m.consumerBundle.data?.totals;
      return row(s.id, [s.id, s.component, s.surface, s.route, s.selection, s.cssPolicy, s.peerPolicy, s.minify,
        m.status, t?.javascript.bytes, t?.javascript.gzipBytes, t?.javascript.brotliBytes,
        t?.css.bytes, t?.css.gzipBytes, t?.css.brotliBytes].map(x => x ?? null), s.id);
    })),
    table('comparisons', 'Compatible root minus subpath observations',
      ['Root scenario', 'Subpath scenario', 'Status', 'Reason', 'JS raw delta (bytes)', 'JS gzip delta (bytes)', 'JS Brotli delta (bytes)', 'CSS raw delta (bytes)'],
      report.comparisons.map(x => row(x.root, [x.root, x.subpath, x.status, x.reason ?? null,
        x.deltas?.javascript.bytes ?? null, x.deltas?.javascript.gzipBytes ?? null,
        x.deltas?.javascript.brotliBytes ?? null, x.deltas?.css.bytes ?? null]))),
    table('unavailable', 'Unavailable component surfaces', ['Component', 'Surface', 'Status', 'Reason'],
      report.unavailable.map(x => row(x.component + ':' + x.surface, [x.component, x.surface, x.status, x.reason])))];
  const selected = report.bundles.find(x => x.scenario.id === detail);
  if (selected) {
    tables.push(table('imports', 'Selected scenario — named imports', ['Specifier', 'Exports'],
      selected.scenario.imports.map((x, i) => row(String(i), [x.specifier, stringList(x.exports)]))));
    const data = selected.measurement.consumerBundle.data;
    if (data) {
      tables.push(table('outputs', 'Selected scenario — emitted output files', ['Output', 'Category', 'Raw bytes', 'Gzip bytes', 'Brotli bytes', 'External imports'],
        data.files.map(x => row(x.path, [x.path, x.category, x.bytes, x.gzipBytes, x.brotliBytes, stringList(x.externalImports)]))));
      tables.push(table('retained', 'Selected scenario — retained input evidence', ['Output', 'Input', 'Bytes in output'],
        data.files.flatMap(x => x.retainedInputs.map(y => row(x.path + ':' + y.path, [x.path, y.path, y.bytesInOutput])))));
    }
  }
  return view('Bundle Analyzer', 'Compare like-for-like scenarios only. Raw, gzip and Brotli are separate observed emitted-file measures; CSS and JavaScript are distinct. No additive component costs or inferred tree shaking.', [], tables);
}

function history(report) {
  const c = report.change, a = c.attribution;
  const physical = a.implementationChurn;
  const deltas = (key, title, scopes) => table(key, title,
    ['Scope or scenario', 'Metric', 'Unit', 'Base', 'Head', 'Delta', 'Status', 'Reason'],
    scopes.flatMap(x => x.metrics.map(m => row(x.id + ':' + m.name, [x.id, m.name, m.unit, m.base, m.head, m.delta, m.status, m.reason]))));
  return view('History & Revisions', 'Selected stored comparison. Physical Git diff lines are not lexical SLOC. Indirect exposure is static graph evidence, not proof of behavioral impact. No trends are interpolated.',
    [metric('Physical additions', physical.added, 'lines', physical.status), metric('Physical deletions', physical.deleted, 'lines', physical.status),
      metric('Net physical diff', physical.net, 'lines', physical.status), metric('Physical code churn', physical.churn, 'lines', physical.status)],
    [table('direct', 'Change attribution by product unit', ['Unit', 'Direct change', 'Direct implementation change', 'Added lines', 'Deleted lines', 'Physical churn', 'Status'],
      a.units.map(x => row(x.id, [x.id, x.direct, x.directlyModifiedImplementation, x.implementationChurn.added, x.implementationChurn.deleted,
        x.implementationChurn.churn, x.implementationChurn.status]))),
      table('exposure', 'Indirect dependency exposure — ' + a.dependencyExposure.status, ['Revision side', 'Consumer', 'Changed owner', 'Relationship path'],
        a.dependencyExposure.relationships.map((x,i) => row(String(i), [x.revision, x.consumer, x.changedOwner,
          x.relationshipPath.map(y => y.consumer + ' → ' + y.dependency + ' (' + y.relationship + ')').join('; ')]))),
      deltas('source-deltas', 'Lexical source observations — ' + c.source.status + (c.source.reason ? ': ' + c.source.reason : ''), c.source.scopes),
      deltas('artifact-deltas', 'Artifact observations — ' + c.artifacts.status + (c.artifacts.reason ? ': ' + c.artifacts.reason : ''), c.artifacts.observations),
      table('changed-paths', 'Changed paths', ['Old path', 'New path', 'Git status', 'Added physical lines', 'Deleted physical lines', 'Before classification', 'After classification'],
        a.files.map((x,i) => row(String(i), [x.oldPath, x.newPath, x.status, x.physicalLines?.added ?? null, x.physicalLines?.deleted ?? null, x.before.state, x.after.state])))]);
}

function evidence(record) {
  const { info, report, failure } = record;
  const identity = table('identity', 'Verified stored attempt', ['Property', 'Observation'],
    Object.entries({ 'Attempt identity': info.attemptId, 'Content identity': info.contentId, 'Stored report kind': info.kind,
      'Source commit': info.commitSha, 'Git tree': info.treeSha, 'Base commit': info.baseSha, 'Base tree': info.baseTreeSha,
      'Measurement timestamps': stringList(info.timestamps), 'Storage schema': info.storageSchemaVersion,
      'Measurement status': info.status, 'Pinned history integrity': 'Verified at session open',
      'Remote freshness': 'Unknown offline', 'Programme acceptance': 'Separate Control Center decision' }).map(([k,v]) => row(k, [k,v])));
  if (failure) return view('Evidence & Diagnostics', 'Failed capture is not a measurement. No metric values were fabricated.', [],
    [identity, table('failure', 'Capture failure', ['Stage', 'Reason', 'Failed at'], [row('failure', [failure.stage, failure.reason, failure.failedAt])])]);
  const measurements = report.measurement ? [report.measurement] : [...report.distributions, ...report.bundles].map(x => x.measurement);
  return view('Evidence & Diagnostics', 'Validated snapshot identity, method and limitations. Successful capture and storage do not establish complete coverage, historical compatibility or independent rebuild execution.', [],
    [identity, table('measurements', 'Measurement envelopes', ['Identity', 'Kind', 'Subject', 'Schema', 'Scenario', 'Scenario version', 'Status', 'Measured at', 'Limitations'],
      measurements.map(m => row(m.measurementId, [m.measurementId, m.measurementKind, m.subject.id, m.schemaVersion, m.scenario.id, m.scenario.version, m.status, m.measuredAt, stringList(m.limitations)]))),
      table('metrics', 'Normalized observations', ['Measurement identity', 'Metric', 'Unit', 'Value', 'Status'],
        measurements.flatMap(m => m.metrics.map(x => row(m.measurementId + ':' + x.name, [m.measurementId, x.name, x.unit, x.value, x.status])))),
      table('provenance', 'Artifact and method provenance', ['Measurement identity', 'Configuration SHA-256', 'Lockfile SHA-256', 'Graph schema', 'Toolchain'],
        measurements.map(m => row(m.measurementId, [m.measurementId, m.configurationSha256, m.lockfileSha256, m.graphSchemaVersion, JSON.stringify(m.toolchain)]))),
      table('references', 'Evidence references', ['Measurement identity', 'Reference', 'SHA-256'],
        measurements.flatMap(m => m.evidence.map(x => row(m.measurementId + ':' + x.reference, [m.measurementId, x.reference, x.sha256]))))]);
}

export const pageKinds = Object.freeze({overview: 'source', components: 'source', packages: 'distribution',
  bundles: 'consumerBundle', history: 'change', evidence: null});

// Internal presentation projections accept only a record restored by the
// pinned history session. They never invoke collectors or compare unrelated revisions.
export function projectReport(record, page, detail = null) {
  if (!Object.hasOwn(pageKinds, page)) throw new Error('Unknown view');
  if (record === null) return null;
  if (page === 'evidence') return evidence(record);
  if (record.failure || (record.info.kind !== pageKinds[page] &&
    !(page === 'packages' && record.info.kind === 'consumerBundle'))) return null;
  const report = record.report;
  if (page === 'overview' || page === 'components') return source(report, page, detail);
  if (page === 'packages') return packages(report, detail);
  if (page === 'bundles') return bundles(report, detail);
  return history(report);
}
