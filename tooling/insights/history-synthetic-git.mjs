import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { canonicalJson } from './contract.mjs';
import { restoreHistoryReport, historyPaths } from './history-snapshot.mjs';

const ref = 'refs/heads/history';
const zero = '0'.repeat(40);
const sha = value => typeof value === 'string' && /^[a-f0-9]{40}$/u.test(value);
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/u.test(value);
const hash = value => createHash('sha256').update(canonicalJson(value)).digest('hex');
const json = value => canonicalJson(value) + '\n';
const kinds = ['revision', 'kind', 'measurement', 'scenario', 'subject', 'comparison', 'capture', 'semantic'];
function require(condition, message) {
  if (!condition) throw new Error(message);
}
function indexPath(type, value) {
  require(kinds.includes(type) && typeof value === 'string' && value.length > 0 && value.length <= 1024, 'Invalid history lookup');
  const key = hash({ type, value });
  return 'v1/index/' + type + '/' + key.slice(0, 2) + '/' + key + '.json';
}
function indexKeys(snapshot) {
  const { content, attempt } = snapshot;
  const keys = [
    ['revision', content.repository + '@' + content.commitSha],
    ['kind', content.kind], ['capture', attempt.captureId], ['semantic', content.semanticId],
  ];
  if (content.baseSha) keys.push(['comparison', content.repository + '@' + content.baseSha + '..' + content.commitSha]);
  for (const m of content.measurements) keys.push(['kind', m.kind], ['measurement', m.measurementId],
    ['scenario', m.scenario.id + '@' + m.scenario.version], ['subject', m.subject.kind + ':' + m.subject.id]);
  return [...new Set(keys.map(([type, value]) => indexPath(type, value)))].sort();
}

function runGit(directory, args, { input, index, allowFailure = false } = {}) {
  // Disposable local Git only. Never inherit Git repository/config/credential overrides.
  const env = {
    PATH: process.env.PATH, HOME: directory, USERPROFILE: directory, GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Synthetic History', GIT_AUTHOR_EMAIL: 'fixture@example.invalid',
    GIT_COMMITTER_NAME: 'Synthetic History', GIT_COMMITTER_EMAIL: 'fixture@example.invalid',
    GIT_TERMINAL_PROMPT: '0', ...(index ? { GIT_INDEX_FILE: index } : {}),
  };
  const result = spawnSync('git', ['--git-dir=' + directory, ...args], {
    env, input, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true,
  });
  if (result.error || result.status === null || result.status !== 0 && !allowFailure) throw new Error('Synthetic Git operation failed');
  return { ok: result.status === 0, stdout: result.stdout, status: result.status };
}

// No caller-provided path, remote, credentials or production repository.
// This backend exists solely to validate the atomic Git transaction model.
export function createSyntheticHistoryStore() {
  const directory = mkdtempSync(path.join(tmpdir(), 'vf-history-synthetic-'));
  let closed = false;
  const git = (args, options) => {
    require(!closed, 'Synthetic history store closed');
    return runGit(directory, args, options);
  };
  try {
    git(['init', '--bare', '--template=', '--object-format=sha1']);
  } catch (error) {
    rmSync(directory, { recursive: true, force: true });
    throw error;
  }
  const head = () => {
    const result = git(['rev-parse', '--verify', '--quiet', ref], { allowFailure: true });
    require(result.ok || result.status === 1, 'History ref read failed');
    const value = result.ok ? result.stdout.trim() : null;
    require(value === null || sha(value), 'Invalid history ref');
    return value;
  };
  const pin = at => {
    require(at === null || sha(at), 'Invalid history revision');
    return at;
  };
  function read(at, name) {
    if (!at) return null;
    const found = git(['ls-tree', '--name-only', at, '--', name]).stdout.trim();
    if (!found) return null;
    require(found === name, 'Unexpected history tree entry');
    const raw = git(['cat-file', 'blob', at + ':' + name]).stdout;
    const value = JSON.parse(raw);
    require(json(value) === raw, 'Noncanonical persisted record');
    return value;
  }
  function attemptPath(id) {
    require(digest(id), 'Invalid attempt identity');
    return 'v1/attempts/' + id.slice(0, 2) + '/' + id + '.json';
  }
  function readSnapshot(id, at = head()) {
    pin(at);
    const attempt = read(at, attemptPath(id));
    if (!attempt) return null;
    require(digest(attempt.contentId), 'Invalid stored content identity');
    const content = read(at, 'v1/objects/' + attempt.contentId.slice(0, 2) + '/' + attempt.contentId + '.json');
    const snapshot = { attemptId: id, attempt, contentId: attempt.contentId, content };
    restoreHistoryReport(snapshot);
    return snapshot;
  }
  function index(at, name) {
    const list = read(at, name) ?? [];
    require(Array.isArray(list) && list.every(digest) &&
      canonicalJson(list) === canonicalJson([...new Set(list)].sort()), 'Invalid stored index');
    return list;
  }
  function lookup(type, value, { at = head(), limit = 50, after = null } = {}) {
    pin(at);
    require(Number.isSafeInteger(limit) && limit >= 1 && limit <= 100 && (after === null || digest(after)), 'Invalid history query bound');
    const name = indexPath(type, value);
    const list = index(at, name).filter(id => after === null || id > after);
    const ids = list.slice(0, limit);
    // Verify returned attempts against the pinned commit and matching index key.
    for (const id of ids) {
      const snapshot = readSnapshot(id, at);
      require(snapshot && indexKeys(snapshot).includes(name), 'Index points to an inconsistent attempt');
    }
    return { at, ids, nextAfter: list.length > limit ? ids.at(-1) : null };
  }

  function write(snapshot, { beforeUpdate = null, maxRetries = 4 } = {}) {
    restoreHistoryReport(snapshot);
    require(snapshot.content.repository === 'synthetic/example', 'Actual analytics are refused by the synthetic backend');
    require(Number.isSafeInteger(maxRetries) && maxRetries >= 0 && maxRetries <= 10, 'Invalid retry bound');
    const paths = historyPaths(snapshot);
    for (let retry = 0; retry <= maxRetries; retry++) {
      const current = head();
      const prior = readSnapshot(snapshot.attemptId, current);
      if (prior) {
        require(json(prior) === json(snapshot), 'Existing attempt differs');
        for (const key of indexKeys(snapshot)) require(index(current, key).includes(snapshot.attemptId), 'Existing attempt index is incomplete');
        return { at: current, duplicate: true, retries: retry };
      }
      const captured = index(current, indexPath('capture', snapshot.attempt.captureId));
      require(captured.length === 0, 'Capture identity reused with different content');
      const existing = read(current, paths.content);
      require(existing === null || json(existing) === json(snapshot.content), 'Existing content differs');
      const updates = new Map([[paths.attempt, snapshot.attempt]]);
      if (!existing) updates.set(paths.content, snapshot.content);
      for (const key of indexKeys(snapshot)) updates.set(key, [...new Set([...index(current, key), snapshot.attemptId])].sort());

      const staging = mkdtempSync(path.join(tmpdir(), 'vf-history-index-'));
      const idx = path.join(staging, 'index');
      try {
        git(['read-tree', ...(current ? [current] : ['--empty'])], { index: idx });
        for (const [name, value] of [...updates].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
          const blob = git(['hash-object', '-w', '--stdin'], { input: json(value) }).stdout.trim();
          require(sha(blob), 'Invalid stored blob');
          git(['update-index', '--add', '--cacheinfo', '100644,' + blob + ',' + name], { index: idx });
        }
        const tree = git(['write-tree'], { index: idx }).stdout.trim();
        const commit = git(['commit-tree', tree, ...(current ? ['-p', current] : []), '-m', 'Synthetic history transaction']).stdout.trim();
        require(sha(commit), 'Invalid stored commit');
        // Test-only interleaving point for the compare-and-swap witness.
        if (beforeUpdate) beforeUpdate(retry);
        const updated = git(['update-ref', ref, commit, current ?? zero], { allowFailure: true });
        if (!updated.ok) {
          require(head() !== current, 'History ref update failed');
          continue;
        }
        require(json(readSnapshot(snapshot.attemptId, commit)) === json(snapshot), 'Persisted snapshot differs');
        for (const key of indexKeys(snapshot)) require(index(commit, key).includes(snapshot.attemptId), 'Persisted index differs');
        return { at: commit, duplicate: false, retries: retry };
      } finally {
        rmSync(staging, { recursive: true, force: true });
      }
    }
    throw new Error('History write retry bound exceeded');
  }

  // Full reconstruction is an explicit verification operation, not normal lookup.
  function verify(at = head()) {
    pin(at);
    if (!at) return true;
    const files = git(['ls-tree', '-r', '--name-only', at]).stdout.trim().split('\n').filter(Boolean);
    const expected = new Map();
    for (const file of files.filter(name => name.startsWith('v1/attempts/'))) {
      const id = path.posix.basename(file, '.json');
      require(file === attemptPath(id), 'Invalid attempt path');
      const snapshot = readSnapshot(id, at);
      require(snapshot, 'Missing stored attempt');
      const paths = historyPaths(snapshot);
      expected.set(paths.attempt, snapshot.attempt);
      expected.set(paths.content, snapshot.content);
      for (const key of indexKeys(snapshot)) {
        const ids = expected.get(key) ?? [];
        ids.push(id);
        expected.set(key, ids);
      }
    }
    require(canonicalJson(files.sort()) === canonicalJson([...expected.keys()].sort()), 'Unexpected or missing history records');
    for (const [name, value] of expected) {
      if (name.startsWith('v1/index/')) value.sort();
      require(json(read(at, name)) === json(value), 'History index reconstruction mismatch');
      if (name.includes('/capture/')) require(value.length === 1, 'Duplicate capture identity');
    }
    return true;
  }
  return {
    head, write, lookup, readSnapshot, verify,
    close() {
      if (!closed) {
        closed = true;
        rmSync(directory, { recursive: true, force: true });
      }
    },
  };
}
