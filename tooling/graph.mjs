import { scanImports } from './imports.mjs';
import { dependencyFields } from './policy.mjs';

const sorted = values => [...new Set(values)].sort();
function walk(seed, next) {
  const seen = new Set(seed);
  const queue = [...seed];
  while (queue.length) for (const value of next(queue.pop())) if (!seen.has(value)) { seen.add(value); queue.push(value); }
  return sorted(seen);
}

function detectRuntimeCycle(edges) {
  const adjacency = new Map();
  for (const edge of edges) if (edge.type === 'runtime' && !edge.from.startsWith('package:')) {
    const from = edge.from + '/' + edge.fromPort;
    const to = edge.to + '/' + edge.toPort;
    const targets = adjacency.get(from) ?? [];
    targets.push(to); adjacency.set(from, targets);
  }
  const active = new Set(), visited = new Set();
  const visit = node => {
    if (active.has(node)) throw new Error('Runtime product import cycle at ' + node);
    if (visited.has(node)) return;
    active.add(node);
    for (const target of adjacency.get(node) ?? []) visit(target);
    active.delete(node); visited.add(node);
  };
  for (const node of adjacency.keys()) visit(node);
}

export function graph(repository, { analysis = scanImports(repository) } = {}) {
  const units = new Map(repository.units.map(unit => [unit.id, unit]));
  const packages = new Map(repository.packages.map(pkg => [pkg.id, pkg]));
  const byName = new Map(repository.packages.map(pkg => [pkg.name, pkg.id]));
  const edges = [
    ...analysis.edges,
    ...repository.units.flatMap(unit => (unit.manifest.dependsOn ?? []).map(to => ({ from: unit.id, to, type: 'semantic', fromPort: null, toPort: null })))
  ];
  // Package edges have distinct semantics and include declared consumer/build
  // dependency scope for safe affected-package selection.
  const packageEdges = repository.packages.flatMap(pkg => [...dependencyFields, 'devDependencies'].flatMap(field =>
    Object.keys(pkg.manifest[field] ?? {}).filter(name => byName.has(name)).map(name => ({ from: pkg.id, to: byName.get(name), field }))));
  const issues = [...analysis.issues];
  try { detectRuntimeCycle(edges); } catch (error) { issues.push({ file: null, message: error.message }); }
  function related(key, direction, port, transitive) {
    if (!units.has(key)) throw new Error('Unknown product ID: ' + key);
    const forward = direction === 'dependencies';
    // Retain target surface throughout traversal; semantic edges fan out.
    const start = key + '|' + (port ?? '*');
    const next = state => {
      const [id, scope] = state.split('|');
      return edges.filter(edge => edge[forward ? 'from' : 'to'] === id)
        .filter(edge => scope === '*' || edge[forward ? 'fromPort' : 'toPort'] === null || edge[forward ? 'fromPort' : 'toPort'] === scope)
        .map(edge => edge[forward ? 'to' : 'from'] + '|' + (edge[forward ? 'toPort' : 'fromPort'] ?? '*'));
    };
    return sorted((transitive ? walk([start], next) : next(start)).map(state => state.split('|')[0]).filter(id => id !== key));
  }
  return {
    units, packages, edges, packageEdges, issues, unresolved: analysis.unresolved,
    complete: issues.length === 0 && analysis.unresolved.length === 0,
    dependenciesOf: (id, { port, transitive = false } = {}) => related(id, 'dependencies', port, transitive),
    dependentsOf: (id, { port, transitive = false } = {}) => related(id, 'dependents', port, transitive),
    affectedPackages: seeds => {
      for (const seed of seeds) if (!packages.has(seed)) throw new Error('Unknown package: ' + seed);
      return walk(seeds, id => packageEdges.filter(edge => edge.to === id).map(edge => edge.from));
    },
    // Reverse graph traversal carries surface scope through actual imports.
    affectedSurfaces: (id, port) => {
      if (!units.has(id)) throw new Error('Unknown product ID: ' + id);
      const seed = id + '|' + (port ?? '*');
      const next = state => {
        const [target, scope] = state.split('|');
        return edges.filter(edge => edge.to === target && (scope === '*' || !edge.toPort || edge.toPort === scope)).map(edge => edge.from + '|' + (edge.fromPort ?? '*'));
      };
      return walk([seed], next).flatMap(state => {
        const [owner, scope] = state.split('|');
        if (owner.startsWith('package:')) return scope !== '*' ? [scope] : [owner.slice(8)];
        return units.get(owner)?.surfaces.filter(surface => scope === '*' || surface.package === scope).map(surface => surface.package) ?? [];
      });
    },
    packagesFor: id => {
      if (!units.has(id)) throw new Error('Unknown product ID: ' + id);
      return units.get(id).surfaces.map(surface => surface.package);
    },
    ownerOf: relative => repository.units.find(unit => relative === unit.path || relative.startsWith(unit.path + '/')) ?? null
  };
}
