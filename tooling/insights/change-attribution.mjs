import { runtimeCategories } from './source-classification.mjs';
import { canonicalJson } from './contract.mjs';

const ordered = values => [...new Set(values)].sort();
const order = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const same = (a, b) => canonicalJson(a) === canonicalJson(b);
const implementation = row => row !== null && runtimeCategories.has(row.category);
const admitted = row => implementation(row) && row.availability === 'included';

function role(row) {
  if (!row) return 'unknown';
  if (row.category === 'documentation') {
    if (row.path.startsWith('.changeset/')) return 'releaseIntent';
    if (/^(?:apps|tooling)\/docs\//u.test(row.path) && !/\.(?:md|mdx|txt)$/iu.test(row.path)) return 'documentationTooling';
  }
  return row.category;
}

function sourceSide(file, side, records) {
  const name = file[side + 'Path'];
  if (name === null) return { state: 'absent', record: null, role: null };
  const record = records?.get(name);
  if (!record || record.category === 'unknown') return { state: 'unavailable', record: record ?? null, role: 'unknown' };
  return { state: 'observed', record, role: role(record) };
}

const observationRecords = observation => observation?.records ?? observation?.report?.measurement.source.records ?? null;

export function attributeChanges(gitEvidence, base, head) {
  const records = observation => observationRecords(observation) ? new Map(observationRecords(observation).map(row => [row.path, row])) : null;
  const old = records(base), next = records(head);
  return gitEvidence.files.map(file => {
    const before = sourceSide(file, 'old', old);
    const after = sourceSide(file, 'new', next);
    const comparable = before.state === 'observed' && after.state === 'observed';
    return { ...file, before, after,
      categoryTransition: comparable ?
        (before.record.category !== after.record.category || before.record.availability !== after.record.availability) : null,
      ownershipTransition: comparable ?
        before.record.owner.id !== after.record.owner.id : null,
      surfaceTransition: comparable ? before.record.surface !== after.record.surface : null,
    };
  });
}

export function physicalTotal(files, predicate = admitted) {
  let added = 0, deleted = 0, unavailable = false, nontext = 0;
  for (const file of files) {
    if (file.before.state === 'unavailable' || file.after.state === 'unavailable') unavailable = true;
    const before = file.before.state === 'observed' && predicate(file.before.record), after = file.after.state === 'observed' && predicate(file.after.record);
    if (!before && !after) continue;
    if (!file.physicalLines) { nontext++; continue; }
    if (before) deleted += file.physicalLines.deleted;
    if (after) added += file.physicalLines.added;
  }
  if (![added, deleted, added + deleted].every(Number.isSafeInteger)) throw new Error('Physical diff aggregate overflow');
  return { status: unavailable ? 'partial' : 'measured', added, deleted, net: added - deleted, churn: added + deleted, nontext };
}

export function classifyComparison(files) {
  if (!files.length) return 'noChange';
  const sides = files.flatMap(file => [file.before, file.after]).filter(side => side.state !== 'absent');
  if (sides.some(side => side.state !== 'observed')) return 'unknownOrIncomplete';
  if (sides.some(side => implementation(side.record))) return 'implementation';
  const roles = ordered(sides.map(side => side.role));
  const only = roles.length === 1 ? roles[0] : null;
  if (only === 'documentation') return 'documentationOnly';
  if (only === 'test') return 'testOnly';
  if (only === 'example') return 'examplesOnly';
  if (roles.every(name => ['tooling', 'documentationTooling'].includes(name))) return 'toolingOnly';
  if (roles.every(name => ['generatedSource', 'generatedProjection', 'buildArtifact'].includes(name))) return 'generatedOnly';
  return 'mixedNonimplementation';
}

// Compare classification of unchanged committed paths separately from Git churn.
// Availability/owner/projection changes can be caused by metadata alone.
export function unchangedClassificationTransitions(gitEvidence, base, head) {
  if (!base || !head) return null;
  const before = new Map(observationRecords(base).map(row => [row.path, row]));
  const after = new Map(observationRecords(head).map(row => [row.path, row]));
  const changed = new Set(gitEvidence.files.flatMap(file => [file.oldPath, file.newPath]));
  const shape = row => ({
    owner: row.owner, category: row.category, availability: row.availability,
    surface: row.surface, responsibility: row.responsibility ?? null, family: row.family ?? null,
    packageRefs: row.packageRefs ?? [], surfaceRefs: row.surfaceRefs ?? [],
  });
  return [...before.keys()].filter(path => !changed.has(path) && after.has(path))
    .sort().flatMap(path => {
      const old = shape(before.get(path)), next = shape(after.get(path));
      return same(old, next) ? [] : [{ path, before: old, after: next,
        status: old.category === 'unknown' || next.category === 'unknown' ? 'partial' : 'measured' }];
    });
}

function graphSnapshot(observation) {
  if (!observation) return null;
  const graph = observation.graph;
  const units = graph.units.map(unit => ({
    id: unit.id, kind: unit.kind, root: unit.facets?.canonicalRoot ?? unit.root ?? null,
    responsibility: unit.responsibility ?? null, family: unit.family ?? null,
    surfaces: Object.keys(unit.surfaces ?? {}).sort(), packages: ordered(unit.packages ?? []),
    dependencies: ordered(unit.dependencies ?? []),
    aliases: ordered((unit.legacyNodes ?? []).map(node => node.node)),
  }));
  for (const pkg of graph.packages) units.push({ id: 'package:' + pkg.id, kind: 'package',
    root: 'packages/' + pkg.id, responsibility: null, family: null, surfaces: [],
    packages: [], dependencies: [], aliases: [] });
  units.sort((a, b) => order(a.id, b.id));
  const aliases = new Map();
  for (const unit of units) for (const alias of [unit.id, ...unit.aliases]) {
    if (aliases.has(alias) && aliases.get(alias) !== unit.id) throw new Error('Conflicting graph dependency identity');
    aliases.set(alias, unit.id);
  }
  const edges = [], unresolved = [];
  const add = (consumer, dependency, relationship) => {
    if (consumer !== dependency) edges.push({ consumer, dependency, relationship });
  };
  for (const unit of units) {
    for (const dependency of unit.dependencies) {
      const resolved = aliases.get(dependency);
      if (!resolved) unresolved.push({ consumer: unit.id, dependency });
      else add(unit.id, resolved, 'productGraphDependency');
    }
    for (const pkg of unit.packages) {
      if (aliases.has('package:' + pkg)) add(unit.id, 'package:' + pkg, 'packageProjectionExposure');
      else unresolved.push({ consumer: unit.id, dependency: 'package:' + pkg });
    }
  }
  const packageNames = new Map(graph.packages.map(pkg => [pkg.name, 'package:' + pkg.id]));
  for (const pkg of graph.packages) for (const section of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
    for (const name of Object.keys(pkg.manifest[section] ?? {})) {
      if (packageNames.has(name)) add('package:' + pkg.id, packageNames.get(name), section);
    }
  }
  const dedup = rows => [...new Map(rows.map(row => [canonicalJson(row), row])).values()]
    .sort((a, b) => order(canonicalJson(a), canonicalJson(b)));
  return { schemaVersion: graph.schemaVersion, units, edges: dedup(edges), unresolved: dedup(unresolved) };
}

function directViews(files, base, head, transitions) {
  const oldUnits = new Map((base?.units ?? []).map(unit => [unit.id, unit]));
  const newUnits = new Map((head?.units ?? []).map(unit => [unit.id, unit]));
  const owners = new Set(files.flatMap(file => [file.before.record?.owner.id, file.after.record?.owner.id]).filter(Boolean));
  for (const row of transitions ?? []) for (const id of [row.before.owner.id, row.after.owner.id]) if (id) owners.add(id);
  for (const id of [...oldUnits.keys(), ...newUnits.keys()]) {
    if (base && head && (!oldUnits.has(id) || !newUnits.has(id) || !same(oldUnits.get(id), newUnits.get(id)))) owners.add(id);
  }
  return [...owners].sort().map(id => {
    const matches = files.filter(file => file.before.record?.owner.id === id || file.after.record?.owner.id === id);
    const owned = row => admitted(row) && row.owner.id === id;
    const byRole = [...new Set(matches.flatMap(file => [file.before, file.after].filter(side => side.record?.owner.id === id)
      .map(side => side.role)))].sort();
    const before = oldUnits.get(id) ?? null, after = newUnits.get(id) ?? null;
    const surfaces = ordered(matches.flatMap(file => [file.before, file.after]
      .filter(side => side.record?.owner.id === id && side.record.surface).map(side => side.record.surface)));
    return { id, baseExists: base ? oldUnits.has(id) : null, headExists: head ? newUnits.has(id) : null,
      oldRoot: before?.root ?? null, newRoot: after?.root ?? null,
      baseSurfaces: before?.surfaces ?? null, headSurfaces: after?.surfaces ?? null,
      responsibility: after?.responsibility ?? before?.responsibility ?? null,
      family: after?.family ?? before?.family ?? null,
      direct: matches.length > 0,
      classificationChangedPaths: (transitions ?? []).filter(row => row.before.owner.id === id || row.after.owner.id === id).map(row => row.path),
      directlyModifiedImplementation: matches.some(file => [file.before, file.after]
        .some(side => side.record?.owner.id === id && implementation(side.record))),
      roles: byRole, changedPaths: matches.map(file => ({ oldPath: file.oldPath, newPath: file.newPath })),
      implementationChurn: physicalTotal(matches, owned),
      surfaces: surfaces.map(surface => ({ surface, implementationChurn: physicalTotal(matches,
        row => owned(row) && row.surface === surface) })),
    };
  });
}

function exposure(snapshot, changed, side) {
  if (!snapshot) return [];
  const reverse = new Map();
  for (const edge of snapshot.edges) {
    if (!reverse.has(edge.dependency)) reverse.set(edge.dependency, []);
    reverse.get(edge.dependency).push(edge);
  }
  const rows = [];
  for (const seed of changed) {
    const visited = new Set([seed]), queue = [{ id: seed, relationshipPath: [] }];
    while (queue.length) {
      const item = queue.shift();
      for (const edge of reverse.get(item.id) ?? []) {
        if (visited.has(edge.consumer)) continue;
        visited.add(edge.consumer);
        const relationshipPath = [edge, ...item.relationshipPath];
        rows.push({ revision: side, consumer: edge.consumer, changedOwner: seed, relationshipPath });
        queue.push({ id: edge.consumer, relationshipPath });
      }
    }
  }
  return rows.sort((a, b) => order(canonicalJson(a), canonicalJson(b)));
}

function changedOwners(files, side) {
  return ordered(files.map(file => file[side].record).filter(row =>
    row?.owner.id && (implementation(row) || ['contract', 'publicTypes'].includes(row.category))).map(row => row.owner.id));
}

export function changeAttribution(gitEvidence, baseObservation, headObservation) {
  const files = attributeChanges(gitEvidence, baseObservation, headObservation);
  const base = graphSnapshot(baseObservation), head = graphSnapshot(headObservation);
  const transitions = unchangedClassificationTransitions(gitEvidence, baseObservation, headObservation);
  const previous = new Map((base?.edges ?? []).map(edge => [canonicalJson(edge), edge]));
  const current = new Map((head?.edges ?? []).map(edge => [canonicalJson(edge), edge]));
  return {
    files, classification: classifyComparison(files),
    unchangedClassificationTransitions: transitions,
    coverage: { baseGraph: base !== null, headGraph: head !== null,
      baseLexical: baseObservation?.lexicalStatus ?? (baseObservation ? 'observed' : 'missing'),
      headLexical: headObservation?.lexicalStatus ?? (headObservation ? 'observed' : 'missing'),
      unknownChangedPaths: files.filter(file => file.before.state === 'unavailable' || file.after.state === 'unavailable').length },
    implementationChurn: physicalTotal(files),
    draftImplementationChurn: physicalTotal(files, row => implementation(row) && row.availability === 'draft'),
    counts: Object.fromEntries(['A', 'D', 'M', 'R', 'T'].map(status => [status, files.filter(file => file.status === status).length])),
    nontextChanges: files.filter(file => file.contentKind !== 'text').length,
    categoryTransitions: files.filter(file => file.categoryTransition === true).length,
    ownershipTransitions: files.filter(file => file.ownershipTransition === true).length,
    graphs: { base, head },
    units: directViews(files, base, head, transitions),
    dependencyEdges: base && head ? {
      added: [...current].filter(([key]) => !previous.has(key)).map(([, value]) => value),
      removed: [...previous].filter(([key]) => !current.has(key)).map(([, value]) => value),
    } : null,
    dependencyExposure: {
      status: !base || !head || base.unresolved.length || head.unresolved.length ? 'partial' : 'measured',
      nonAdditive: true,
      relationships: [...exposure(base, changedOwners(files, 'before'), 'base'),
        ...exposure(head, changedOwners(files, 'after'), 'head')],
      limitation: 'Static graph and package-projection exposure, not proven behavioral impact or allocated implementation churn',
    },
  };
}
