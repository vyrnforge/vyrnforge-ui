import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'vitest';
import { installFrozenConsumer, stagePortableTarballs, validatePortableConsumerLock } from './packed-consumer-lock.mjs';

const manifest = { name: 'synthetic-consumer', dependencies: { '@vyrnforge/synthetic': 'file:.vyrnforge-tarballs/synthetic.tgz', external: '1.0.0' } };
const integrity = 'sha512-' + 'A'.repeat(86) + '==';
const lock = { name: manifest.name, lockfileVersion: 3, packages: {
  '': { name: manifest.name, dependencies: manifest.dependencies },
  'node_modules/@vyrnforge/synthetic': { version: '0.0.0', resolved: manifest.dependencies['@vyrnforge/synthetic'], integrity },
  'node_modules/external': { version: '1.0.0', resolved: 'https://registry.npmjs.org/external/-/external-1.0.0.tgz', integrity },
} };

test('portable lock identity rejects unpinned, linked, credentialed and escaping dependencies', () => {
  assert.equal(validatePortableConsumerLock(lock, manifest).sha256.length, 64);
  for (const change of [
    { resolved: 'file:../../external.tgz' }, { resolved: 'http://registry.npmjs.org/external.tgz' },
    { resolved: 'https://user:pass@registry.npmjs.org/external.tgz' },
    { resolved: 'https://other.invalid/external.tgz' }, { integrity: null }, { link: true },
  ]) {
    const modified = structuredClone(lock);
    Object.assign(modified.packages['node_modules/external'], change);
    assert.throws(() => validatePortableConsumerLock(modified, manifest));
  }
  const modified = structuredClone(lock);
  modified.packages['node_modules/../escape'] = modified.packages['node_modules/external'];
  assert.throws(() => validatePortableConsumerLock(modified, manifest));
});

test('capture and independent replay select npm ci and retain the identical portable lock', () => {
  const a = mkdtempSync(path.join(tmpdir(), 'vf-consumer-lock-a-'));
  const b = mkdtempSync(path.join(tmpdir(), 'vf-consumer-lock-b-'));
  try {
    const calls = [];
    const run = (command, args, options) => {
      assert.equal(command, 'npm');
      calls.push(args[0]);
      if (args[0] === 'install') {
        assert.ok(args.includes('--package-lock-only'));
        writeFileSync(path.join(options.cwd, 'package-lock.json'), JSON.stringify(lock));
      }
      assert.ok(args.includes('--ignore-scripts'));
    };
    const first = installFrozenConsumer({ consumerRoot: a, manifest, mode: { mode: 'capture' }, run });
    const second = installFrozenConsumer({ consumerRoot: b, manifest, mode: { mode: 'replay', lock: first.lock }, run });
    assert.deepEqual(calls, ['install', 'ci', 'ci']);
    assert.equal(first.sha256, second.sha256);
    assert.deepEqual(JSON.parse(readFileSync(path.join(b, 'package-lock.json'), 'utf8')), lock);
  } finally { rmSync(a, { recursive: true, force: true }); rmSync(b, { recursive: true, force: true }); }
});

test('local package staging never embeds a temporary absolute path', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'vf-portable-tarballs-'));
  try {
    const source = path.join(root, 'fixture.tgz');
    writeFileSync(source, 'synthetic');
    assert.deepEqual(stagePortableTarballs(root, new Map([['synthetic', source]])), {
      '@vyrnforge/synthetic': 'file:.vyrnforge-tarballs/synthetic.tgz',
    });
    assert.equal(readFileSync(path.join(root, '.vyrnforge-tarballs/synthetic.tgz'), 'utf8'), 'synthetic');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('real offline npm capture and replay in separate synthetic consumer directories', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'vf-portable-real-lock-'));
  try {
    const pkg = path.join(root, 'package');
    const a = path.join(root, 'consumer-a');
    const b = path.join(root, 'consumer-b');
    for (const dir of [pkg, a, b]) mkdirSync(dir);
    writeFileSync(path.join(pkg, 'package.json'), JSON.stringify({ name: '@vyrnforge/synthetic', version: '0.0.0', main: 'index.js' }));
    writeFileSync(path.join(pkg, 'index.js'), 'module.exports = 1;');
    const npm = (args, cwd) => execFileSync('npm', [...args, '--offline'], {
      cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    });
    const packed = npm(['pack', '--ignore-scripts', '--pack-destination', root, '--silent'], pkg).trim();
    const tarballs = new Map([['synthetic', path.join(root, path.basename(packed))]]);
    const prepare = dir => {
      const dependencies = stagePortableTarballs(dir, tarballs);
      const result = { name: 'synthetic-consumer', private: true, dependencies };
      writeFileSync(path.join(dir, 'package.json'), JSON.stringify(result));
      return result;
    };
    const run = (command, args, options) => {
      assert.equal(command, 'npm');
      return npm(args, options.cwd);
    };
    const first = installFrozenConsumer({ consumerRoot: a, manifest: prepare(a), mode: { mode: 'capture' }, run });
    const second = installFrozenConsumer({ consumerRoot: b, manifest: prepare(b), mode: { mode: 'replay', lock: first.lock }, run });
    assert.equal(first.sha256, second.sha256);
    assert.deepEqual(readFileSync(path.join(a, 'node_modules/@vyrnforge/synthetic/index.js')),
      readFileSync(path.join(b, 'node_modules/@vyrnforge/synthetic/index.js')));
  } finally { rmSync(root, { recursive: true, force: true }); }
}, 30000);
