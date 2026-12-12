import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, renameSync, rmSync, writeFileSync, unlinkSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'vitest';
import { collectGitChanges, parseGitChanges } from './git-changes.mjs';
import { collectInventory } from './inventory.mjs';

function fixture(callback) {
  const root = mkdtempSync(join(tmpdir(), 'vf-insights-change-synthetic-'));
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
  const write = (name, content) => writeFileSync(join(root, name), content);
  const commit = name => { git('add', '-A'); git('commit', '-qm', name); return git('rev-parse', 'HEAD'); };
  try {
    git('init', '-q');
    git('config', 'user.email', 'synthetic@example.invalid');
    git('config', 'user.name', 'Synthetic fixture');
    git('config', 'commit.gpgsign', 'false');
    callback({ root, git, write, commit });
  } finally { rmSync(root, { recursive: true, force: true }); }
}

test('exact revisions retain unique paths, mode, binary and physical churn independently of the checkout', () => {
  fixture(({ root, git, write, commit }) => {
    write('old name.ts', 'export const renamed = 123456;\n');
    write('removed.ts', 'old\n');
    write('modified.ts', 'before\nkeep\n');
    write('binary.bin', Buffer.from([0, 1, 2]));
    write('mode.sh', 'echo synthetic\n');
    const base = commit('base');
    const odd = ' new\tΩ\\name.ts';
    renameSync(join(root, 'old name.ts'), join(root, odd));
    unlinkSync(join(root, 'removed.ts'));
    write('modified.ts', 'after\nkeep\nextra\n');
    write('binary.bin', Buffer.from([0, 3, 4]));
    write('added.ts', 'new\n');
    git('add', '-A');
    git('update-index', '--chmod=+x', 'mode.sh');
    git('commit', '-qm', 'head');
    const head = git('rev-parse', 'HEAD');
    write('modified.ts', 'dirty\n');
    write('untracked.ts', 'not in a revision\n');
    const report = collectGitChanges(root, base, head);
    assert.deepEqual(report, collectGitChanges(root, base, head));
    assert.equal(report.provenance.comparisonBase, base);
    assert.equal(report.provenance.headCommit, head);
    assert.equal(report.provenance.baseTree, git('rev-parse', base + '^{tree}'));
    assert.equal(report.provenance.headTree, git('rev-parse', head + '^{tree}'));
    assert.equal(collectInventory(root, base).readBlob('modified.ts').toString(), 'before\nkeep\n');
    const byPath = new Map(report.files.map(row => [row.oldPath ?? row.newPath, row]));
    assert.equal(byPath.size, 6);
    const rename = byPath.get('old name.ts');
    assert.equal(rename.newPath, odd);
    assert.equal(rename.status, 'R');
    assert.equal(rename.similarity, 100);
    assert.deepEqual(rename.physicalLines, { added: 0, deleted: 0 });
    assert.equal(rename.oldOid, rename.newOid);
    assert.deepEqual(byPath.get('modified.ts').physicalLines, { added: 2, deleted: 1 });
    assert.equal(byPath.get('binary.bin').contentKind, 'binary');
    assert.equal(byPath.get('binary.bin').physicalLines, null);
    assert.equal(byPath.get('added.ts').oldPath, null);
    assert.equal(byPath.get('removed.ts').newPath, null);
    assert.equal(byPath.get('mode.sh').oldMode, '100644');
    assert.equal(byPath.get('mode.sh').newMode, '100755');
    assert.deepEqual(collectGitChanges(root, head, head).files, []);
    assert.throws(() => collectGitChanges(root, 'invalid-revision', head));
    assert.throws(() => collectGitChanges(root, '--help', head));
  });
});

test('merge-base mode resolves the common ancestor, not the requested divergent base', () => {
  fixture(({ root, git, write, commit }) => {
    write('common.ts', 'base\n');
    const common = commit('common');
    git('checkout', '-qb', 'left');
    write('left.ts', 'left\n');
    const left = commit('left');
    git('checkout', '-qb', 'right', common);
    write('right.ts', 'right\n');
    const right = commit('right');
    const exact = collectGitChanges(root, left, right);
    assert.deepEqual(exact.files.map(row => row.status), ['D', 'A']);
    const merge = collectGitChanges(root, 'left', 'right', 'mergeBase');
    assert.equal(merge.provenance.baseCommit, left);
    assert.equal(merge.provenance.headCommit, right);
    assert.equal(merge.provenance.mergeBase, common);
    assert.equal(merge.provenance.comparisonBase, common);
    assert.deepEqual(merge.files.map(row => row.newPath), ['right.ts']);
    git('tag', 'synthetic-release', common);
    assert.equal(collectGitChanges(root, 'synthetic-release', right, 'release').provenance.comparisonBase, common);
  });
});

test('file type changes and gitlinks do not claim text churn', () => {
  fixture(({ root, git, write, commit }) => {
    write('link', 'content\n');
    const base = commit('base');
    unlinkSync(join(root, 'link'));
    symlinkSync('target', join(root, 'link'));
    git('add', 'link');
    git('update-index', '--add', '--cacheinfo', '160000,' + base + ',submodule');
    git('commit', '-qm', 'special');
    const head = git('rev-parse', 'HEAD');
    const report = collectGitChanges(root, base, head);
    assert.equal(report.files.find(row => row.newPath === 'link').status, 'T');
    assert.equal(report.files.find(row => row.newPath === 'link').physicalLines, null);
    assert.equal(report.files.find(row => row.newPath === 'submodule').contentKind, 'submodule');
    assert.equal(report.files.find(row => row.newPath === 'submodule').physicalLines, null);
  });
});

test('malformed, unsupported or incomplete diff evidence fails closed', () => {
  const oid = 'a'.repeat(40);
  const row = ':100644 100644 ' + oid + ' ' + oid + ' M\0path\0';
  assert.throws(() => parseGitChanges(Buffer.from(row)));
  assert.throws(() => parseGitChanges(Buffer.from(row + '1\t0\tpath\0')));
  assert.throws(() => parseGitChanges(Buffer.from(row + '0\t0\tother\0')));
  assert.throws(() => parseGitChanges(Buffer.from('0\t0\tpath\0')));
  assert.throws(() => parseGitChanges(Buffer.from(row.slice(0, -1))));
});
