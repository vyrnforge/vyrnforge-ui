import path from 'node:path';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { sha256 } from './package-archive.mjs';
import { canonicalJson } from './contract.mjs';

const sort = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const safe = name => /^(?:@[^/\s]+\/)?[^/\s]+$/u.test(name) && !name.includes('\\') &&
  name.split('/').every(part => part !== '.' && part !== '..');
const isPackagePath = key => key.startsWith('node_modules/') && key.split('/').every(part => part && part !== '..' && part !== '.');

function resolveInstance(instances, from, name) {
  if (!safe(name)) throw new Error('Invalid dependency name');
  let directory = from;
  for (;;) {
    if (!directory.endsWith('node_modules')) {
      const candidate = (directory ? directory + '/' : '') + 'node_modules/' + name;
      if (instances.has(candidate)) return candidate;
    }
    if (!directory) return null;
    directory = path.posix.dirname(directory);
    if (directory === '.') directory = '';
  }
}

// The npm lock describes the installed consumer, not the repository lock.
// Identity is the actual installed path, version, and manifest; nested peer
// variants remain distinct. No additive package-closure size is inferred.
export function installedDependencyEvidence(root, distributions, pins, frozenConsumer = null) {
  const lock = JSON.parse(readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
  if (lock.lockfileVersion < 2 || !lock.packages) throw new Error('Unsupported consumer lock');
  const instances = new Map();
  const absent = [];
  for (const [key, locked] of Object.entries(lock.packages)) {
    if (!key) continue;
    if (!isPackagePath(key) || locked.link) throw new Error('Unexpected consumer dependency location');
    const file = path.join(root, key, 'package.json');
    if (!existsSync(file)) {
      if (!locked.optional) throw new Error('Missing non-optional installed dependency');
      absent.push({ path: key, version: locked.version ?? null, status: 'missing' });
      continue;
    }
    if (realpathSync(file) !== file) throw new Error('Consumer dependency escapes isolated installation');
    const bytes = readFileSync(file);
    const manifest = JSON.parse(bytes.toString('utf8'));
    if (!safe(manifest.name) || manifest.version !== locked.version) throw new Error('Installed dependency identity mismatch');
    const name = manifest.name;
    const own = distributions.find(item => item.name === name);
    if (name.startsWith('@vyrnforge/') && (!own || key !== 'node_modules/' + name ||
        own.manifestSha256 !== sha256(bytes))) throw new Error('Unverified internal package instance');
    instances.set(key, {
      path: key, name, version: manifest.version, manifestSha256: sha256(bytes),
      integrity: own ? own.tarballSha256 : locked.integrity ?? null,
      dependencies: manifest.dependencies ?? {}, optionalDependencies: manifest.optionalDependencies ?? {},
      peerDependencies: manifest.peerDependencies ?? {}, peerDependenciesMeta: manifest.peerDependenciesMeta ?? {},
    });
  }
  const records = [...instances.values()].sort((a, b) => sort(a.path, b.path)).map(instance => {
    const edges = [];
    const fields = [['dependencies', 'runtime'], ['optionalDependencies', 'optional'], ['peerDependencies', 'peer']];
    for (const [field, kind] of fields) {
      for (const [name, range] of Object.entries(instance[field])) {
        if (kind === 'runtime' && Object.hasOwn(instance.optionalDependencies, name)) continue;
        const resolved = resolveInstance(instances, instance.path, name);
        const optional = kind === 'optional' || kind === 'peer' && instance.peerDependenciesMeta[name]?.optional === true;
        if (!resolved && !optional) throw new Error('Missing required installed dependency');
        edges.push({ name, range, kind, resolved, status: resolved ? 'measured' : 'missing' });
      }
    }
    return { ...instance, edges: edges.sort((a, b) => sort(a.kind + a.name, b.kind + b.name)) };
  });
  const peers = {};
  for (const name of new Set(distributions.flatMap(item => Object.keys(item.peerDependencies)))) {
    const instance = instances.get('node_modules/' + name);
    if (!instance || pins[name] !== instance.version) throw new Error('Installed framework peer does not match repository pin');
    peers[name] = instance.version;
  }
  const byPath = new Map(records.map(record => [record.path, record]));
  const closures = {};
  for (const item of distributions) {
    const seen = new Set();
    const visit = key => {
      if (!key || seen.has(key)) return;
      seen.add(key);
      for (const edge of byPath.get(key).edges) visit(edge.resolved);
    };
    visit('node_modules/' + item.name);
    closures[item.name] = [...seen].sort();
  }
  const evidence = { instances: records, absent: absent.sort((a, b) => sort(a.path, b.path)), peers, closures,
    policy: frozenConsumer ? 'isolated npm ci; integrity-pinned portable consumer lock' :
      'isolated npm install; direct peer versions pinned; transitive resolution recorded, not frozen across installations',
    ...(frozenConsumer ? { consumerLockSha256: frozenConsumer.sha256 } : {}) };
  return { ...evidence, sha256: sha256(canonicalJson(evidence)) };
}
