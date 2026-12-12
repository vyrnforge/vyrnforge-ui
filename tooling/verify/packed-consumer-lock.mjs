import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const directory = '.vyrnforge-tarballs';
const fail = () => { throw new Error('Frozen packed consumer lock rejected'); };
const plain = value => value && typeof value === 'object' && !Array.isArray(value);
const ordered = value => Array.isArray(value) ? value.map(ordered) : plain(value)
  ? Object.fromEntries(Object.keys(value).sort().map(key => [key, ordered(value[key])])) : value;
const canonical = value => JSON.stringify(ordered(value));
const hash = value => createHash('sha256').update(canonical(value)).digest('hex');
const packageName = /^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/u;
const packagePart = /^[a-z0-9._-]+$/u;
function validName(name) {
  return typeof name === 'string' && packageName.test(name) &&
    name.split('/').every(part => part !== '.' && part !== '..');
}
function pathName(key) {
  const parts = key.split('/');
  let name;
  while (parts.length) {
    if (parts.shift() !== 'node_modules') fail();
    const first = parts.shift();
    if (first?.startsWith('@') && !parts.length) fail();
    name = first?.startsWith('@') ? first + '/' + parts.shift() : first;
    if (!validName(name)) fail();
  }
  return name;
}
function registryResolution(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'registry.npmjs.org' &&
      !url.port && !url.username && !url.password && !url.search && !url.hash;
  } catch { return false; }
}
const integrity = value => typeof value === 'string' && /^sha512-[A-Za-z0-9+/]{86}==$/u.test(value);

export function stagePortableTarballs(consumerRoot, tarballs) {
  mkdirSync(path.join(consumerRoot, directory), { mode: 0o700 });
  const result = {};
  for (const [name, source] of tarballs) {
    if (!packagePart.test(name) || name === '.' || name === '..') fail();
    const relative = directory + '/' + name + '.tgz';
    cpSync(source, path.join(consumerRoot, relative), { errorOnExist: true, force: false });
    result['@vyrnforge/' + name] = 'file:' + relative;
  }
  return result;
}

// Deliberately admit only npm v3 locks with integrity-pinned public registry
// dependencies and the exact staged internal tarballs. No remote Git, links,
// absolute paths, unpinned external packages or alternate registry credentials.
export function validatePortableConsumerLock(lock, manifest) {
  if (!plain(lock) || lock.lockfileVersion !== 3 || !plain(lock.packages) ||
      !plain(lock.packages['']) || !plain(manifest.dependencies) ||
      canonical(lock.packages[''].dependencies) !== canonical(manifest.dependencies) ||
      lock.name !== manifest.name || lock.packages[''].name !== manifest.name ||
      Object.hasOwn(lock, 'dependencies')) fail();
  for (const [name, specifier] of Object.entries(manifest.dependencies)) {
    if (!validName(name) || typeof specifier !== 'string' || !Object.hasOwn(lock.packages, 'node_modules/' + name)) fail();
    if (name.startsWith('@vyrnforge/') && specifier !== 'file:' + directory + '/' + name.split('/')[1] + '.tgz') fail();
  }
  for (const [key, item] of Object.entries(lock.packages)) {
    if (!key) continue;
    const name = pathName(key);
    if (!plain(item) || item.link || item.inBundle || !integrity(item.integrity) || typeof item.version !== 'string' ||
        item.name && item.name !== name) fail();
    if (name.startsWith('@vyrnforge/')) {
      if (key !== 'node_modules/' + name || !Object.hasOwn(manifest.dependencies, name) ||
          item.resolved !== manifest.dependencies[name]) fail();
    } else if (!registryResolution(item.resolved)) fail();
  }
  return { lock, sha256: hash(lock) };
}

export function installFrozenConsumer({ consumerRoot, manifest, mode, run }) {
  if (!plain(mode) || !['capture', 'replay'].includes(mode.mode) ||
      (mode.mode === 'replay') !== Object.hasOwn(mode, 'lock')) fail();
  const lockFile = path.join(consumerRoot, 'package-lock.json');
  const read = () => JSON.parse(readFileSync(lockFile, 'utf8'));
  const flags = ['--ignore-scripts', '--no-audit', '--no-fund', '--registry=https://registry.npmjs.org'];
  if (mode.mode === 'capture') run('npm', ['install', '--package-lock-only', ...flags], { cwd: consumerRoot });
  else {
    validatePortableConsumerLock(mode.lock, manifest);
    writeFileSync(lockFile, canonical(mode.lock) + '\n', { flag: 'wx', mode: 0o600 });
  }
  const initial = validatePortableConsumerLock(read(), manifest);
  run('npm', ['ci', ...flags], { cwd: consumerRoot });
  const installed = validatePortableConsumerLock(read(), manifest);
  if (initial.sha256 !== installed.sha256) fail();
  return { ...installed, mode: mode.mode };
}
