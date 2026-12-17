// Approved architecture. Never derived from manifests under validation.
export const packagePolicy = Object.freeze({
  core: [],
  web: ['core'],
  icons: ['core'],
  elements: ['core', 'web'],
  react: ['core', 'web'],
  angular: ['core', 'web'],
  vue: ['core', 'web']
});
for (const dependencies of Object.values(packagePolicy)) Object.freeze(dependencies);
export const packageIds = Object.freeze(Object.keys(packagePolicy));
const ports = ['web', 'elements', 'react', 'angular', 'vue'];
export const browserPortNames = Object.freeze(ports);
export const frameworkPortNames = Object.freeze(ports.filter(port => port !== 'web'));
export const surfacePolicy = Object.freeze({
  component: Object.freeze([...ports]), pattern: Object.freeze([...ports]),
  capability: Object.freeze(['core', ...ports]), foundation: Object.freeze(['core', ...ports]),
  catalog: Object.freeze(['icons'])
});
export const unitKinds = Object.freeze({
  components: { kind: 'component', file: 'component.json' },
  patterns: { kind: 'pattern', file: 'pattern.json' },
  capabilities: { kind: 'capability', file: 'unit.json' },
  foundations: { kind: 'foundation', file: 'unit.json' },
  catalogs: { kind: 'catalog', file: 'unit.json' }
});
export const dependencyFields = ['dependencies', 'peerDependencies', 'optionalDependencies'];
export function approvedPackage(id) {
  if (!Object.hasOwn(packagePolicy, id)) throw new Error('Unapproved distribution package: ' + id);
  return '@vyrnforge/' + id;
}

export function packageIdFromSpecifier(specifier) {
  return /^@vyrnforge\/([^/]+)(?:\/|$)/.exec(specifier)?.[1] ?? null;
}
export function allowedInternal(from, to) {
  return from === to || (packagePolicy[from] ?? []).includes(to);
}

const framework = {
  react: /^(?:react(?:-dom)?)(?:\/|$)/,
  vue: /^(?:vue|@vue\/[^/]+)(?:\/|$)/,
  angular: /^@angular\/[^/]+(?:\/|$)/
};
export function assertExternalImport(port, name) {
  for (const [frameworkPort, pattern] of Object.entries(framework)) {
    if (pattern.test(name) && port !== frameworkPort) throw new Error('Framework import forbidden in ' + port + ': ' + name);
  }
  if (name.startsWith('@vyrnforge/')) {
    const target = packageIdFromSpecifier(name);
    approvedPackage(target);
    if (!allowedInternal(port, target)) throw new Error('Forbidden internal dependency: ' + port + ' -> ' + target);
  }
}
function map(value, label) {
  if (value === undefined) return {};
  if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error('Invalid ' + label);
  return value;
}

export function assertPackage(pkg) {
  if (pkg.manifest.name !== approvedPackage(pkg.id)) throw new Error('Package identity mismatch: ' + pkg.path);
  if (pkg.manifest.private !== undefined && typeof pkg.manifest.private !== 'boolean') throw new Error('Invalid private field: ' + pkg.id);
  for (const field of dependencyFields) {
    for (const dependency of Object.keys(map(pkg.manifest[field], pkg.id + '.' + field))) {
      assertExternalImport(pkg.id, dependency);
      if (dependency === pkg.manifest.name) throw new Error('Package cannot depend on itself: ' + pkg.id);
    }
  }
  const ownFramework = { react: 'react', angular: '@angular/core', vue: 'vue' }[pkg.id];
  if (ownFramework && !Object.hasOwn(pkg.manifest.peerDependencies ?? {}, ownFramework)) {
    throw new Error('Missing framework runtime peer for ' + pkg.id + ': ' + ownFramework);
  }
}

export function validateManifest(manifest, kind) {
  if (!manifest || Array.isArray(manifest) || typeof manifest !== 'object') throw new Error('Invalid product manifest');
  const allowed = new Set(['id', 'publish', 'dependsOn', 'title', 'description']);
  for (const name of Object.keys(manifest)) if (!allowed.has(name)) throw new Error('Unknown product field: ' + name);
  for (const field of ['title', 'description']) {
    if (manifest[field] !== undefined && (typeof manifest[field] !== 'string' || !manifest[field].trim())) throw new Error('Invalid ' + field);
  }
  for (const field of ['publish', 'dependsOn']) {
    const values = manifest[field] ?? [];
    if (!Array.isArray(values) || values.some(value => typeof value !== 'string') || new Set(values).size !== values.length) throw new Error('Invalid or duplicate ' + field);
  }
  for (const port of manifest.publish ?? []) if (!surfacePolicy[kind]?.includes(port)) throw new Error('Invalid publication surface: ' + kind + '/' + port);
  for (const target of manifest.dependsOn ?? []) if (!/^(component|capability|foundation|pattern|catalog):[a-z][a-z0-9-]*$/.test(target)) throw new Error('Invalid product relationship: ' + target);
}
