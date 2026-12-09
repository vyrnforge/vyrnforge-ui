import { allowedInternalDependencies } from '../package-model.mjs';

function internalDependencies(manifest, field) {
  return Object.keys(manifest[field] ?? {})
    .filter((dependency) => dependency.startsWith('@vyrnforge/'))
    .sort();
}

// Source and distribution checks enforce the same approved dependency graph.
// Internal runtime dependencies are ordinary dependencies; peer and optional
// fields must not introduce a parallel internal graph. Dev-only declarations
// cannot authorize imports in projected public runtime source.
export function assertInternalPackageDependencies(name, manifest) {
  const approved = allowedInternalDependencies[name];
  if (!approved) throw new Error(`Unknown public package ${name}`);
  const expected = [...approved].sort();
  const declared = internalDependencies(manifest, 'dependencies');
  if (JSON.stringify(declared) !== JSON.stringify(expected)) {
    throw new Error(`${manifest.name} internal dependencies must be ${expected.join(', ') || '<none>'}`);
  }
  for (const field of ['peerDependencies', 'optionalDependencies']) {
    const internal = internalDependencies(manifest, field);
    if (internal.length) {
      throw new Error(`${manifest.name} must not declare internal ${field}: ${internal.join(', ')}`);
    }
  }
  const forbiddenDev = internalDependencies(manifest, 'devDependencies')
    .filter((dependency) => !approved.includes(dependency));
  if (forbiddenDev.length) {
    throw new Error(`${manifest.name} has forbidden internal devDependencies: ${forbiddenDev.join(', ')}`);
  }
  return new Set(declared);
}
