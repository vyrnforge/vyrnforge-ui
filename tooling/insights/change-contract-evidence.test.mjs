import { test } from 'vitest';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { collectGitChanges } from './git-changes.mjs';
import { collectContractChanges } from './change-contract-evidence.mjs';

test('accepted API report and export-map evidence records exact revisions without semver inference', () => {
  const root = mkdtempSync(join(tmpdir(), 'vf-insights-contract-synthetic-'));
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
  const write = (path, text) => { const target = join(root, path); mkdirSync(dirname(target), { recursive: true }); writeFileSync(target, text); };
  const commit = message => { git('add', '-A'); git('commit', '-qm', message); return git('rev-parse', 'HEAD'); };
  const manifest = (extra = {}) => ({ name: '@vyrnforge/synthetic', types: './dist/index.d.ts',
    exports: { '.': { types: './dist/index.d.ts', import: './dist/index.js', default: './dist/index.js' }, ...extra },
    dependencies: { example: '1.0.0' }, peerDependencies: { peer: '1.0.0' } });
  const api = names => ['# API Report', '', '~~~ts', ...names.map(name => 'export declare const ' + name + ': number;'), '~~~', ''].join('\n').replaceAll('~~~', String.fromCharCode(96,96,96));
  try {
    git('init', '-q'); git('config', 'user.email', 'synthetic@example.invalid');
    git('config', 'user.name', 'Synthetic'); git('config', 'commit.gpgsign', 'false');
    write('package.json', JSON.stringify({ name: 'synthetic-root' }));
    write('packages/synthetic/package.json', JSON.stringify(manifest()));
    write('packages/synthetic/etc/synthetic.api.md', api(['Before', 'Shared']));
    write('pnpm-lock.yaml', 'lockfileVersion: 9\n');
    const base = commit('base');
    const next = manifest({ './extra': { types: './dist/extra.d.ts', import: './dist/extra.js', default: './dist/extra.js' } });
    next.dependencies.example = '2.0.0';
    write('packages/synthetic/package.json', JSON.stringify(next));
    write('packages/synthetic/etc/synthetic.api.md', api(['After', 'Shared']));
    write('.changeset/synthetic.md', '---\n"@vyrnforge/synthetic": minor\n---\nSynthetic intent\n');
    write('pnpm-lock.yaml', 'lockfileVersion: 9\n# changed\n');
    const head = commit('head');
    const result = collectContractChanges(root, collectGitChanges(root, base, head));
    assert.equal(result.status, 'measured');
    const pkg = result.manifests[0];
    assert.deepEqual(pkg.exports.map(row => [row.key, row.status]), [['./extra', 'added']]);
    assert.deepEqual(pkg.declarationEntrypoints.map(row => [row.key, row.status]), [['./extra', 'added']]);
    assert.deepEqual(pkg.dependencies.map(row => [row.key, row.section, row.base, row.head]), [['example', 'dependencies', '1.0.0', '2.0.0']]);
    assert.deepEqual(result.apiReports[0].symbols, { added: ['After'], removed: ['Before'] });
    assert.equal(result.apiReports[0].reviewRequired, true);
    assert.ok(result.apiReports[0].baseEvidence.includes('/blob/' + base + '/'));
    assert.ok(result.apiReports[0].headEvidence.includes('/blob/' + head + '/'));
    assert.equal(result.lockfile.changed, true);
    assert.equal(result.lockfile.resolvedTransitiveChanges, null);
    assert.equal(result.releaseIntent.length, 1);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
