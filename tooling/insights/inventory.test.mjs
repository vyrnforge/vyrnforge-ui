import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'vitest';
import { collectInventory, decodeText, parseTree } from './inventory.mjs';

const oid = 'a'.repeat(40);
function fixture(callback) {
  const root = mkdtempSync(join(tmpdir(), 'vf-insights-synthetic-'));
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
  try {
    git('init', '-q');
    git('config', 'user.email', 'synthetic@example.invalid');
    git('config', 'user.name', 'Synthetic fixture');
    git('config', 'commit.gpgsign', 'false');
    callback(root, git);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('committed bytes and identity are independent of dirty, staged and untracked changes', () => {
  fixture((root, git) => {
    writeFileSync(join(root, 'source.ts'), 'export const value = 1;\n');
    writeFileSync(join(root, 'empty.ts'), '');
    writeFileSync(join(root, '.gitignore'), 'ignored/\n');
    git('add', '.');
    git('commit', '-qm', 'synthetic');
    const expected = git('rev-parse', 'HEAD');
    const before = collectInventory(root);
    writeFileSync(join(root, 'source.ts'), 'staged');
    git('add', 'source.ts');
    writeFileSync(join(root, 'source.ts'), 'dirty');
    writeFileSync(join(root, 'untracked.ts'), 'untracked');
    const after = collectInventory(root);
    assert.equal(after.commitSha, expected);
    assert.equal(after.treeSha, before.treeSha);
    assert.equal(after.inventorySha256, before.inventorySha256);
    assert.deepEqual(after.entries.map(entry => entry.path), ['.gitignore', 'empty.ts', 'source.ts']);
    assert.equal(after.readBlob('source.ts').toString(), 'export const value = 1;\n');
    assert.equal(after.readBlob('empty.ts').length, 0);
    assert.throws(() => after.readBlob('../outside'), /no inventoried blob/);
  });
});

test('tree parser keeps unusual path names and identifies links without dereferencing them', () => {
  const entries = parseTree(Buffer.from('100644 blob ' + oid + '  4\t unusual\tname\n.ts\0' +
    '120000 blob ' + oid + '  9\tlink\0' +
    '160000 commit ' + oid + '  -\tsubmodule\0'));
  assert.deepEqual(entries.map(entry => [entry.path, entry.kind, entry.bytes]), [
    [' unusual\tname\n.ts', 'file', 4], ['link', 'symlink', 9], ['submodule', 'submodule', null],
  ]);
});

test('tree parser rejects malformed, duplicate, traversal and undecodable paths', () => {
  const prefix = '100644 blob ' + oid + ' 1\t';
  for (const input of [prefix + 'x', prefix + 'x\0' + prefix + 'x\0', prefix + '../x\0']) {
    assert.throws(() => parseTree(Buffer.from(input)));
  }
  assert.throws(() => parseTree(Buffer.concat([Buffer.from(prefix), Buffer.from([255, 0])])));
});

test('text decoding distinguishes empty and valid text from binary and invalid UTF-8', () => {
  assert.deepEqual(decodeText(Buffer.alloc(0)), { status: 'measured', text: '' });
  assert.equal(decodeText(Buffer.from('a\r\nb\tc')).status, 'measured');
  assert.equal(decodeText(Buffer.from([0])).status, 'notApplicable');
  assert.equal(decodeText(Buffer.from([255])).status, 'notApplicable');
});
