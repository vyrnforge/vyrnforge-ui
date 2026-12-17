import { test } from 'vitest';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { changedPathsFromGit, changedPathsFromLocal, modifiedPathsFromGit, resolvePrValidationBase, resolveMergeGroupValidationBase, hasExactPrHistory } from './git-changes.mjs';
import { selectMainBaseline } from './main-baseline.mjs';

test('committed and staged ownership renames include both deletion and addition', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'vf-impact-rename-'));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const oldPath = 'product/components/complex-ui/app-shell/component.json';
  const newPath = 'product/components/application-structures/app-shell/component.json';
  try {
    git('init', '-q');
    git('config', 'user.name', 'VyrnForge test');
    git('config', 'user.email', 'test@example.invalid');
    mkdirSync(path.dirname(path.join(root, oldPath)), { recursive: true });
    writeFileSync(path.join(root, oldPath), '{}\n');
    git('add', '.');
    git('commit', '-qm', 'baseline');
    const base = git('rev-parse', 'HEAD');
    mkdirSync(path.dirname(path.join(root, newPath)), { recursive: true });
    renameSync(path.join(root, oldPath), path.join(root, newPath));
    git('add', '-A');
    assert.deepEqual(changedPathsFromLocal(base, root), [newPath, oldPath].sort());
    git('commit', '-qm', 'move');
    const head = git('rev-parse', 'HEAD');
    assert.deepEqual(changedPathsFromGit(base, head, root).sort(), [newPath, oldPath].sort());
    assert.deepEqual(modifiedPathsFromGit(base, head, root), []);
    rmSync(path.join(root, newPath));
    git('add', '-A');
    git('commit', '-qm', 'delete');
    assert.deepEqual(changedPathsFromGit(head, git('rev-parse', 'HEAD'), root), [newPath]);
    assert.deepEqual(modifiedPathsFromGit(head, git('rev-parse', 'HEAD'), root), []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});


test('main baseline selects the nearest successful strict first-parent ancestor, never a canceled run or future SHA', () => {
  const [head, recent, prior, older, divergent] = ['a', 'b', 'c', 'd', 'e'].map((ch) => ch.repeat(40));
  const run = (sha, overrides = {}) => ({ head_sha: sha, head_branch: 'main', event: 'push', path: '.github/workflows/main.yml', status: 'completed', conclusion: 'success', ...overrides });
  const history = [head, recent, prior, older];
  const trusted = () => true;
  assert.equal(selectMainBaseline([run(older), run(divergent), run(head), run(recent, { conclusion: 'cancelled' }), run(prior)], history, trusted), prior);
  assert.equal(selectMainBaseline([run(recent, { conclusion: 'failure' }), run(prior, { head_branch: 'other' }), run(older, { event: 'pull_request' }), run(divergent), run(head)], history, trusted), null);
  assert.equal(selectMainBaseline([run(older), run(recent)], history, trusted), recent);
  assert.equal(selectMainBaseline([], history, trusted), null);
});

test('pre-epoch main successes cannot hide unvalidated changes and manual broad recovery can establish the baseline', () => {
  const [head, prior, older] = ['a', 'b', 'c'].map((ch) => ch.repeat(40));
  const run = (sha, event) => ({ head_sha: sha, head_branch: 'main', event, path: '.github/workflows/main.yml', status: 'completed', conclusion: 'success' });
  const history = [head, prior, older];
  assert.equal(selectMainBaseline([run(prior, 'push'), run(older, 'push')], history, () => false), null);
  assert.equal(selectMainBaseline([run(prior, 'workflow_dispatch'), run(older, 'push')], history, (sha) => sha === prior), prior);
});

test('Git change discovery retains exact committed, staged, unstaged and untracked paths', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'vf-impact-paths-'));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const [committed, staged, unstaged, untracked] = [
    'café.mjs',
    ' leading.mjs',
    '日本語.mjs',
    process.platform === 'win32' ? 'space in name.mjs' : 'line\nbreak\t.mjs ',
  ];
  try {
    git('init', '-q');
    git('config', 'user.name', 'VyrnForge test');
    git('config', 'user.email', 'test@example.invalid');
    git('config', 'core.quotePath', 'true');
    writeFileSync(path.join(root, unstaged), 'baseline');
    git('add', '.');
    git('commit', '-qm', 'baseline');
    const base = git('rev-parse', 'HEAD');
    writeFileSync(path.join(root, committed), 'committed');
    git('add', '.');
    git('commit', '-qm', 'committed path');
    const head = git('rev-parse', 'HEAD');
    assert.deepEqual(changedPathsFromGit(base, head, root), [committed]);
    writeFileSync(path.join(root, staged), 'staged');
    git('add', '--', staged);
    writeFileSync(path.join(root, unstaged), 'modified');
    writeFileSync(path.join(root, untracked), 'untracked');
    assert.deepEqual(changedPathsFromLocal(base, root), [committed, staged, unstaged, untracked].sort());
    git('add', '-A');
    git('commit', '-qm', 'remaining paths');
    assert.deepEqual(changedPathsFromGit(base, git('rev-parse', 'HEAD'), root).sort(), [committed, staged, unstaged, untracked].sort());
    assert.deepEqual(modifiedPathsFromGit(base, git('rev-parse', 'HEAD'), root), [unstaged]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('PR validation selects the actual synthetic merge target, not a stale event base', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'vf-impact-pr-base-'));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  try {
    git('init', '-q', '-b', 'main');
    git('config', 'user.name', 'VyrnForge test');
    git('config', 'user.email', 'test@example.invalid');
    writeFileSync(path.join(root, 'baseline.mjs'), 'baseline');
    git('add', '.');
    git('commit', '-qm', 'baseline');
    const eventBase = git('rev-parse', 'HEAD');
    git('checkout', '-qb', 'candidate');
    writeFileSync(path.join(root, 'component.test.mjs'), 'candidate test');
    git('add', '.');
    git('commit', '-qm', 'candidate');
    const prHead = git('rev-parse', 'HEAD');
    git('checkout', '-q', 'main');
    writeFileSync(path.join(root, 'unrelated-runtime.mjs'), 'new main');
    git('add', '.');
    git('commit', '-qm', 'independent main update');
    const actualBase = git('rev-parse', 'HEAD');
    git('merge', '--no-ff', '-qm', 'synthetic PR merge', 'candidate');
    const mergeHead = git('rev-parse', 'HEAD');
    assert.deepEqual(changedPathsFromGit(eventBase, mergeHead, root).sort(), ['component.test.mjs', 'unrelated-runtime.mjs']);
    assert.equal(resolvePrValidationBase(eventBase, mergeHead, prHead, root), actualBase);
    assert.equal(resolvePrValidationBase(actualBase, mergeHead, prHead, root), actualBase);
    assert.deepEqual(changedPathsFromGit(actualBase, mergeHead, root), ['component.test.mjs']);
    assert.throws(() => resolvePrValidationBase(eventBase, mergeHead, actualBase, root), /two-parent synthetic merge/);
    assert.throws(() => resolvePrValidationBase(prHead, mergeHead, prHead, root), /not an ancestor/);
    assert.throws(() => resolvePrValidationBase('main', mergeHead, prHead, root), /exact event base/);
    assert.throws(() => resolvePrValidationBase(eventBase, prHead, prHead, root), /checkout does not match/);
    git('checkout', '--detach', '-q', prHead);
    assert.throws(() => resolvePrValidationBase(eventBase, prHead, prHead, root), /two-parent synthetic merge/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('queued candidate scope includes earlier queued changes and rejects stale or divergent Git lineage', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'vf-merge-group-'));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  try {
    git('init', '-q', '-b', 'main');
    git('config', 'user.name', 'VyrnForge test');
    git('config', 'user.email', 'test@example.invalid');
    writeFileSync(path.join(root, 'a.ts'), 'base');
    writeFileSync(path.join(root, 'b.ts'), 'base');
    git('add', '.'); git('commit', '-qm', 'base');
    const base = git('rev-parse', 'HEAD');
    git('checkout', '-qb', 'unrelated');
    writeFileSync(path.join(root, 'other.ts'), 'unrelated');
    git('add', '.'); git('commit', '-qm', 'divergent');
    const divergent = git('rev-parse', 'HEAD');
    git('checkout', '-q', 'main');
    writeFileSync(path.join(root, 'a.ts'), 'queued A');
    git('add', '.'); git('commit', '-qm', 'queued A');
    const earlier = git('rev-parse', 'HEAD');
    writeFileSync(path.join(root, 'b.ts'), 'queued B');
    git('add', '.'); git('commit', '-qm', 'queued B');
    const head = git('rev-parse', 'HEAD');
    assert.equal(resolveMergeGroupValidationBase(base, head, root), base);
    assert.deepEqual(changedPathsFromGit(base, head, root), ['a.ts', 'b.ts']);
    assert.deepEqual(modifiedPathsFromGit(base, head, root), ['a.ts', 'b.ts']);
    assert.throws(() => resolveMergeGroupValidationBase(divergent, head, root), /not an ancestor/);
    assert.throws(() => resolveMergeGroupValidationBase(base, earlier, root), /checkout does not match/);
    assert.throws(() => resolveMergeGroupValidationBase(head, head, root), /distinct exact/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('depth-two ordinary PR history proves exact parents and identical path evidence; stale events recover', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'vf-shallow-pr-'));
  const repo = path.join(root, 'repo');
  const shallow = path.join(root, 'shallow');
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  try {
    mkdirSync(repo);
    const g = (...args) => git(repo, ...args);
    g('init', '-q', '-b', 'main');
    g('config', 'user.name', 'VyrnForge test');
    g('config', 'user.email', 'test@example.invalid');
    writeFileSync(path.join(repo, 'README.md'), 'original');
    g('add', '.');
    g('commit', '-qm', 'baseline');
    const staleBase = g('rev-parse', 'HEAD');
    g('checkout', '-qb', 'candidate');
    writeFileSync(path.join(repo, 'README.md'), 'modified');
    g('commit', '-qam', 'candidate');
    const prHead = g('rev-parse', 'HEAD');
    g('checkout', '-q', 'main');
    writeFileSync(path.join(repo, 'base.txt'), 'new base');
    g('add', '.');
    g('commit', '-qm', 'base advance');
    const base = g('rev-parse', 'HEAD');
    g('merge', '--no-ff', '-qm', 'synthetic candidate', 'candidate');
    const head = g('rev-parse', 'HEAD');
    git(root, 'clone', '-q', '--depth=2', '--branch', 'main', pathToFileURL(repo).href, shallow);
    assert.equal(git(shallow, 'rev-parse', '--is-shallow-repository'), 'true');
    assert.equal(hasExactPrHistory(base, head, prHead, shallow), true);
    assert.equal(hasExactPrHistory(staleBase, head, prHead, shallow), false);
    assert.equal(hasExactPrHistory(base, head, base, shallow), false);
    assert.equal(hasExactPrHistory(base, prHead, prHead, shallow), false);
    assert.deepEqual(changedPathsFromGit(base, head, shallow), changedPathsFromGit(base, head, repo));
    assert.deepEqual(modifiedPathsFromGit(base, head, shallow), ['README.md']);
    git(shallow, 'fetch', '--unshallow');
    assert.equal(resolvePrValidationBase(staleBase, head, prHead, shallow), base);
    assert.equal(hasExactPrHistory(staleBase, head, prHead, shallow), false);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
