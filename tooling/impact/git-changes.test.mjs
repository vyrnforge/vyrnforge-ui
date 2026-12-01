import { test } from 'vitest';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { changedPathsFromGit, changedPathsFromLocal } from './git-changes.mjs';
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
    rmSync(path.join(root, newPath));
    git('add', '-A');
    git('commit', '-qm', 'delete');
    assert.deepEqual(changedPathsFromGit(head, git('rev-parse', 'HEAD'), root), [newPath]);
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
