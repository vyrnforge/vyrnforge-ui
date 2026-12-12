import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { TextDecoder } from 'node:util';

const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const oidPattern = /^[a-f0-9]{40}$/;
const order = (a, b) => a < b ? -1 : a > b ? 1 : 0;

export function git(root, args, maxBuffer = 64 * 1024 * 1024) {
  // Do not let replacement objects, inherited repository overrides or a
  // partial-clone lazy fetch alter what this local revision means.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
  return execFileSync('git', ['--no-replace-objects', '-C', root, ...args], {
    env: { ...env, GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0', GIT_ATTR_NOSYSTEM: '1' },
    maxBuffer, stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function validPath(path) {
  return path.length > 0 && !path.includes('\0') &&
    path.split('/').every(part => part !== '' && part !== '.' && part !== '..');
}

// NUL-delimited tree records preserve whitespace and unusual UTF-8 names.
// An undecodable pathname is a hard inventory error, never a lossy alias.
export function parseTree(buffer, includeMode = false) {
  const entries = [];
  const seen = new Set();
  let offset = 0;
  while (offset < buffer.length) {
    const end = buffer.indexOf(0, offset);
    if (end < 0) throw new Error('Incomplete Git tree record');
    const tab = buffer.indexOf(9, offset);
    if (tab < 0 || tab >= end) throw new Error('Invalid Git tree record');
    const header = buffer.subarray(offset, tab).toString('ascii');
    const match = /^(100644|100755|120000|160000) (blob|commit) ([a-f0-9]{40}) +(\d+|-)$/u.exec(header);
    if (!match) throw new Error('Unsupported Git tree entry');
    const [, mode, type, oid, sizeText] = match;
    const path = utf8.decode(buffer.subarray(tab + 1, end));
    if (!validPath(path) || seen.has(path)) throw new Error('Invalid or duplicate Git tree path');
    seen.add(path);
    const gitlink = mode === '160000';
    const bytes = sizeText === '-' ? null : Number(sizeText);
    if (gitlink ? type !== 'commit' || bytes !== null :
      type !== 'blob' || !Number.isSafeInteger(bytes) || bytes < 0) {
      throw new Error('Inconsistent Git tree entry');
    }
    entries.push(Object.freeze({ path, oid, bytes, kind: gitlink ? 'submodule' : mode === '120000' ? 'symlink' : 'file', ...(includeMode ? { mode } : {}) }));
    offset = end + 1;
  }
  return entries.sort((a, b) => order(a.path, b.path));
}

export function resolveRevision(root, ref) {
  if (typeof ref !== 'string' || !ref.trim() || ref.includes('\0')) throw new Error('Invalid revision reference');
  const commitSha = git(root, ['rev-parse', '--verify', '--end-of-options', ref + '^{commit}']).toString('ascii').trim();
  if (!oidPattern.test(commitSha)) throw new Error('Unsupported Git commit identity');
  return commitSha;
}

export function collectInventory(root, ref = 'HEAD') {
  const commitSha = resolveRevision(root, ref);
  if (!oidPattern.test(commitSha)) throw new Error('Unsupported Git commit identity');
  const treeSha = git(root, ['rev-parse', '--verify', commitSha + '^{tree}']).toString('ascii').trim();
  if (!oidPattern.test(treeSha)) throw new Error('Unsupported Git tree identity');
  const tree = git(root, ['ls-tree', '-r', '-l', '-z', '--full-tree', treeSha]);
  const treeEntries = parseTree(tree, true);
  const modes = new Map(treeEntries.map(entry => [entry.path, entry.mode]));
  const entries = treeEntries.map(({ mode: _mode, ...entry }) => Object.freeze(entry));
  const inventorySha256 = createHash('sha256').update(tree).digest('hex');
  const byPath = new Map(entries.map(entry => [entry.path, entry]));
  return Object.freeze({
    commitSha, treeSha, inventorySha256, entries: Object.freeze(entries),
    modeFor(path) { return modes.get(path) ?? null; },
    readBlob(path) {
      const entry = byPath.get(path);
      if (!entry || entry.kind === 'submodule') throw new Error('Path has no inventoried blob');
      // Read only the object identified by the pinned tree, never a worktree path.
      const content = git(root, ['cat-file', 'blob', entry.oid], Math.max(1, entry.bytes));
      const actualOid = createHash('sha1').update('blob ' + content.length + '\0').update(content).digest('hex');
      if (content.length !== entry.bytes || actualOid !== entry.oid) throw new Error('Git blob provenance mismatch');
      return content;
    },
  });
}

export function decodeText(content) {
  try {
    const text = utf8.decode(content);
    // NUL and other non-text control bytes are not source code. A UTF-8 BOM
    // remains in the string for the language parser to handle explicitly.
    for (const character of text) {
      const code = character.codePointAt(0);
      if (code <= 8 || code === 11 || (code >= 14 && code <= 31) || code === 127) {
        return { status: 'notApplicable', text: null };
      }
    }
    return { status: 'measured', text };
  } catch {
    return { status: 'notApplicable', text: null };
  }
}
