import { lstatSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openOwnerHistoryBundle } from '../../tooling/insights/history-synthetic-git.mjs';
import { restoreHistoryFailure, restoreHistoryReport } from '../../tooling/insights/history-snapshot.mjs';

const measuredRepository = 'vyrnforge/vyrnforge-ui';
const kinds = new Set(['source', 'distribution', 'consumerBundle', 'change', 'captureFailure']);
const oid = value => typeof value === 'string' && /^[a-f0-9]{40}$/u.test(value);
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/u.test(value);
function require(condition, message) {
  if (!condition) throw new Error(message);
}

function metadata(snapshot) {
  const { content, attempt } = snapshot;
  return {
    attemptId: snapshot.attemptId, contentId: snapshot.contentId,
    kind: content.kind, status: content.status, commitSha: content.commitSha,
    treeSha: content.treeSha, baseSha: content.baseSha, baseTreeSha: content.baseTreeSha,
    timestamps: [...attempt.timestamps], storageSchemaVersion: content.storageSchemaVersion,
  };
}

// Internal server-side boundary. The supplied reader is the existing verified
// pinned history reader, never a browser-supplied object or remote connection.
export function createInsightsHistorySession(reader, repository) {
  let closed = false;
  const at = reader.at;
  try {
    require(oid(at) && reader.verify() === true, 'Unverified history');
  } catch (error) {
    reader.close();
    throw error;
  }

  function ensureOpen() { require(!closed, 'History session closed'); }
  function snapshot(id) {
    ensureOpen();
    require(digest(id), 'Invalid attempt identity');
    const value = reader.readSnapshot(id);
    if (value === null) return null;
    require(value.attemptId === id && value.content.repository === repository &&
      kinds.has(value.content.kind), 'Unexpected history record');
    return value;
  }
  function list(type, value, { limit = 20, after = null } = {}) {
    ensureOpen();
    require(Number.isSafeInteger(limit) && limit >= 1 && limit <= 100 &&
      (after === null || digest(after)), 'Invalid query bounds');
    const result = reader.lookup(type, value, { limit, after });
    require(result.at === at, 'History anchor changed');
    return {
      at, nextAfter: result.nextAfter,
      entries: result.ids.map(id => {
        const record = snapshot(id);
        require(record !== null, 'Missing indexed attempt');
        return metadata(record);
      }),
    };
  }
  return Object.freeze({
    at,
    listKind(kind, options) {
      require(kinds.has(kind), 'Invalid measurement kind');
      return list('kind', kind, options);
    },
    listRevision(revision, options) {
      require(oid(revision), 'Exact revision required');
      return list('revision', repository + '@' + revision, options);
    },
    listComparison(base, head, options) {
      require(oid(base) && oid(head), 'Exact comparison required');
      return list('comparison', repository + '@' + base + '..' + head, options);
    },
    readAttempt(id) {
      const value = snapshot(id);
      if (value === null) return null;
      const info = metadata(value);
      return value.content.kind === 'captureFailure'
        ? { at, info, report: null, failure: restoreHistoryFailure(value) }
        : { at, info, report: restoreHistoryReport(value), failure: null };
    },
    close() {
      if (!closed) { closed = true; reader.close(); }
    },
  });
}

// Production admission is a local owner operation. The bundle must already
// have been retrieved independently; neither GitHub access nor billing can
// be inferred from this offline verification.
export function openInsightsOwnerSession(bundle, anchor) {
  require(process.platform === 'linux' && !process.env.CI && !process.env.GITHUB_ACTIONS,
    'Local owner operation required');
  require(typeof bundle === 'string' && path.isAbsolute(bundle) && oid(anchor), 'Explicit bundle and anchor required');
  const root = realpathSync(fileURLToPath(new URL('../../', import.meta.url)));
  const actual = realpathSync(bundle);
  const relative = path.relative(root, actual);
  require(actual === bundle && (relative === '..' || relative.startsWith('..' + path.sep)),
    'Bundle must be outside the source checkout');
  const file = lstatSync(actual);
  const directory = lstatSync(path.dirname(actual));
  require(file.isFile() && directory.isDirectory() && file.uid === process.getuid() &&
    directory.uid === process.getuid() && (file.mode & 0o077) === 0 &&
    (directory.mode & 0o077) === 0, 'Owner-only bundle and directory required');
  return createInsightsHistorySession(openOwnerHistoryBundle(actual, anchor), measuredRepository);
}
