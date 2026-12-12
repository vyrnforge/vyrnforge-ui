import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { lstatSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { canonicalJson } from './contract.mjs';
import { verifyHistorySnapshot, historyPaths } from './history-snapshot.mjs';
import { measuredRepository, privateHistoryRemote, verifyPrivateWorkflow } from './history-private-admission.mjs';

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
// Independent of remote transport so the admission and retention rules can
// be tested using synthetic immutable records.
export function requireInitialHistoryAnchor(expected, actual) {
  require((expected === undefined || expected === null || sha(expected)) &&
    (actual === null || sha(actual)), 'Invalid history anchor');
  require(expected === undefined || expected === actual, 'Owner history anchor differs');
}

export function requireRetainedHistoryRecord(name, before, after) {
  require(before !== null && after !== null, 'Previously verified history record disappeared');
  if (name.startsWith('v1/index/')) {
    require(Array.isArray(before) && Array.isArray(after) && before.every(digest) &&
      after.every(digest) && before.every(id => after.includes(id)), 'History index lost an observation');
  } else require(json(before) === json(after), 'Immutable history record changed');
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

function runGit(directory, args, { input, index, allowFailure = false, token = null } = {}) {
  // Never inherit Git repository/config/credential overrides. Authentication is
  // provided only to the fixed private remote commands, never local Git.
  const env = {
    PATH: process.env.PATH, HOME: directory, USERPROFILE: directory, GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'VyrnForge Insights', GIT_AUTHOR_EMAIL: 'insights@example.invalid',
    GIT_COMMITTER_NAME: 'VyrnForge Insights', GIT_COMMITTER_EMAIL: 'insights@example.invalid',
    GIT_TERMINAL_PROMPT: '0', ...(index ? { GIT_INDEX_FILE: index } : {}),
    ...(token ? { GIT_CONFIG_COUNT: '3',
      GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader',
      GIT_CONFIG_VALUE_0: 'Authorization: Basic ' + Buffer.from('x-access-token:' + token).toString('base64'),
      GIT_CONFIG_KEY_1: 'http.followRedirects', GIT_CONFIG_VALUE_1: 'false',
      GIT_CONFIG_KEY_2: 'credential.helper', GIT_CONFIG_VALUE_2: '',
    } : {}),
  };
  const result = spawnSync('git', ['--git-dir=' + directory, ...args], {
    env, input, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true,
  });
  if (result.error || result.status === null || result.status !== 0 && !allowFailure) throw new Error('History Git operation failed');
  return { ok: result.status === 0, stdout: result.stdout, status: result.status };
}

// Shared local transaction engine. No caller-provided filesystem or remote path.
function createLocalHistoryStore(repository, token = null, expectedHistory = undefined) {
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
    verifyHistorySnapshot(snapshot);
    require(snapshot.content.repository === repository, 'Unexpected measurement repository');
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
    verifyHistorySnapshot(snapshot);
    require(snapshot.content.repository === repository, 'Unexpected measurement repository');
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
        const commit = git(['commit-tree', tree, ...(current ? ['-p', current] : []), '-m', 'Insights history transaction']).stdout.trim();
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
  function verifyContinuity(previous, next) {
    pin(previous);
    pin(next);
    if (!previous) return verify(next);
    require(next && git(['merge-base', '--is-ancestor', previous, next], { allowFailure: true }).ok,
      'Remote history rewritten');
    verify(previous);
    verify(next);
    const files = git(['ls-tree', '-r', '--name-only', previous]).stdout.trim().split('\n').filter(Boolean);
    for (const name of files) requireRetainedHistoryRecord(name, read(previous, name), read(next, name));
    return true;
  }
  // A private remote is never configured on the repository. Only explicit fixed
  // HTTPS fetch/push commands may receive the writer token.
  let lastRemote = null;
  let synchronized = false;
  function synchronize() {
    require(token, 'Remote operation unavailable');
    const tracking = 'refs/remotes/insights/history';
    const listed = git(['ls-remote', '--refs', privateHistoryRemote, ref], { token }).stdout.trim();
    const current = head();
    if (!listed) {
      require(lastRemote === null, 'Private history ref disappeared');
      if (!synchronized) requireInitialHistoryAnchor(expectedHistory, null);
      synchronized = true;
      if (current) git(['update-ref', '-d', ref, current]);
      return null;
    }
    const [observed, observedRef, ...extra] = listed.split(/\s+/u);
    require(sha(observed) && observedRef === ref && extra.length === 0, 'Unexpected remote history ref');
    git(['fetch', '--no-tags', '--no-recurse-submodules', privateHistoryRemote, ref + ':' + tracking], { token });
    const next = git(['rev-parse', '--verify', tracking]).stdout.trim();
    require(sha(next), 'Invalid fetched history ref');
    if (!synchronized) requireInitialHistoryAnchor(expectedHistory, next);
    verifyContinuity(lastRemote, next);
    git(['update-ref', ref, next, current ?? zero]);
    lastRemote = next;
    synchronized = true;
    return next;
  }
  function publish(at) {
    require(token && sha(at) && head() === at, 'Remote operation unavailable');
    // Non-force push, so a competing writer cannot be overwritten.
    return git(['push', '--porcelain', '--no-verify', privateHistoryRemote, at + ':' + ref], { token, allowFailure: true }).ok;
  }
  // Offline owner readback: import a self-contained Git bundle, never a
  // user-configured remote. The independently retained anchor is mandatory.
  function importBundle(file, anchor) {
    require(!token && head() === null && sha(anchor) && path.isAbsolute(file) &&
      lstatSync(file).isFile() && realpathSync(file) === file, 'Invalid offline history bundle');
    git(['bundle', 'verify', file]);
    const heads = git(['bundle', 'list-heads', file]).stdout.trim();
    require(heads === anchor + ' ' + ref, 'Bundle head does not match owner anchor');
    git(['fetch', '--no-tags', '--no-recurse-submodules', '--', file, ref + ':' + ref]);
    require(head() === anchor, 'Fetched bundle head differs');
    verify(anchor);
    return anchor;
  }
  function exportSyntheticBundle(file) {
    require(!token && repository === 'synthetic/example' && head() && path.isAbsolute(file),
      'Only synthetic fixtures may use this exporter');
    git(['bundle', 'create', file, ref]);
  }
  return {
    head, write, lookup, readSnapshot, verify, verifyContinuity, synchronize, publish, importBundle, exportSyntheticBundle,
    close() {
      if (!closed) {
        closed = true;
        rmSync(directory, { recursive: true, force: true });
      }
    },
  };
}

// Public validation uses only synthetic reports and no network credentials.
export function createSyntheticHistoryStore() {
  const { synchronize: _synchronize, publish: _publish, importBundle: _importBundle, ...store } = createLocalHistoryStore('synthetic/example');
  return store;
}

// Private manual-workflow candidate. Fails closed before any network transfer;
// no API or Git operation accepts a caller-supplied destination. The private
// repo and owner access are rechecked immediately before each non-force push.
export async function writePrivateHistory(snapshot, { env = process.env, maxRetries = 2 } = {}) {
  verifyHistorySnapshot(snapshot);
  require(snapshot.content.repository === measuredRepository, 'Unexpected private source repository');
  require(Number.isSafeInteger(maxRetries) && maxRetries >= 0 && maxRetries <= 4, 'Invalid remote retry bound');
  const context = { ...env };
  const identity = await verifyPrivateWorkflow(context);
  const local = createLocalHistoryStore(measuredRepository, context.VF_INSIGHTS_WRITER_TOKEN,
    identity.mode === 'owner-reviewed' ? identity.expectedHistory : undefined);
  try {
    for (let retry = 0; retry <= maxRetries; retry++) {
      await verifyPrivateWorkflow(context);
      const before = local.synchronize();
      const next = local.write(snapshot);
      if (next.duplicate) return { at: before, duplicate: true, retries: retry };
      await verifyPrivateWorkflow(context);
      const pushed = local.publish(next.at);
      // Even a failed response may follow a successful remote commit. Read
      // back before retrying, and refuse unexplained non-concurrent failures.
      await verifyPrivateWorkflow(context);
      const after = local.synchronize();
      const saved = local.readSnapshot(snapshot.attemptId, after);
      if (saved) {
        require(json(saved) === json(snapshot), 'Remote history readback differs');
        return { at: after, duplicate: false, retries: retry };
      }
      require(!pushed && after !== before, 'Remote history push or verification failed');
    }
    throw new Error('Private history write retry bound exceeded');
  } finally {
    local.close();
  }
}

// The caller must obtain the bundle via independently authenticated owner
// access. An offline bundle cannot prove the current visibility or head of
// its remote. No token, network, push, or write capability is exposed.
function openHistoryBundle(file, anchor, repository) {
  const local = createLocalHistoryStore(repository);
  try {
    local.importBundle(file, anchor);
    return {
      at: anchor,
      lookup(type, value, options = {}) {
        require(!Object.hasOwn(options, 'at'), 'Reader is pinned to the owner anchor');
        return local.lookup(type, value, { ...options, at: anchor });
      },
      readSnapshot(id) { return local.readSnapshot(id, anchor); },
      verify() { return local.verify(anchor); },
      close() { local.close(); },
    };
  } catch (error) {
    local.close();
    throw error;
  }
}
export function openOwnerHistoryBundle(file, anchor) {
  return openHistoryBundle(file, anchor, measuredRepository);
}
export function openSyntheticHistoryBundle(file, anchor) {
  return openHistoryBundle(file, anchor, 'synthetic/example');
}
