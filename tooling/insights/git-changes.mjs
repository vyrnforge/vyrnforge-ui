import { existsSync, statSync } from 'node:fs';
import { devNull } from 'node:os';
import { TextDecoder } from 'node:util';
import { collectInventory, git, resolveRevision } from './inventory.mjs';

const order = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const zero = '0'.repeat(40);
const regular = mode => mode === '100644' || mode === '100755';
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const key = (oldPath, newPath) => JSON.stringify([oldPath, newPath]);
const fail = message => { throw new Error(message); };
const flags = Object.freeze([
  '--raw', '--numstat', '-z', '--no-abbrev', '--find-renames=50%', '-l0',
  '--no-ext-diff', '--no-textconv', '--no-color', '--no-relative',
  '--ignore-submodules=none', '--submodule=short', '--diff-algorithm=myers',
  '--no-indent-heuristic',
]);

function tokens(buffer) {
  const result = utf8.decode(buffer).split('\0');
  if (result.pop() !== '') fail('Incomplete NUL-delimited Git diff');
  return result;
}

function validPath(value) {
  return typeof value === 'string' && value.length > 0 &&
    value.split('/').every(part => part && part !== '.' && part !== '..');
}

function count(value) {
  if (!/^\d+$/u.test(value) || !Number.isSafeInteger(Number(value))) fail('Invalid Git line count');
  return Number(value);
}

// Raw and numstat are emitted in a single Git invocation, but joined by
// paths, not output position. A path may contain tabs, colons or backslashes.
export function parseGitChanges(buffer) {
  const values = tokens(buffer);
  const raw = [];
  let i = 0;
  while (i < values.length && values[i].startsWith(':')) {
    const header = /^:(000000|100644|100755|120000|160000) (000000|100644|100755|120000|160000) ([a-f0-9]{40}) ([a-f0-9]{40}) ([ADMTR])(\d{1,3})?$/u.exec(values[i++]);
    if (!header) fail('Unsupported raw Git change');
    const [, oldMode, newMode, oldOid, newOid, status, scoreText] = header;
    if ((status === 'R') !== (scoreText !== undefined) ||
      scoreText !== undefined && (Number(scoreText) < 50 || Number(scoreText) > 100)) fail('Invalid rename score');
    const first = values[i++];
    const second = status === 'R' ? values[i++] : first;
    if (!validPath(first) || !validPath(second) || status === 'R' && first === second) fail('Invalid changed Git path');
    if ((status === 'A') !== (oldMode === '000000' && oldOid === zero) ||
      (status === 'D') !== (newMode === '000000' && newOid === zero) ||
      (oldMode === '000000') !== (oldOid === zero) ||
      (newMode === '000000') !== (newOid === zero)) fail('Invalid absent Git object');
    raw.push({
      status, similarity: scoreText === undefined ? null : Number(scoreText),
      oldPath: status === 'A' ? null : first, newPath: status === 'D' ? null : second,
      oldMode: oldMode === '000000' ? null : oldMode, newMode: newMode === '000000' ? null : newMode,
      oldOid: oldOid === zero ? null : oldOid, newOid: newOid === zero ? null : newOid,
    });
  }

  const stats = new Map();
  while (i < values.length) {
    const line = /^(\d+|-)\t(\d+|-)\t([\s\S]*)$/u.exec(values[i++]);
    if (!line || (line[1] === '-') !== (line[2] === '-')) fail('Invalid Git numstat record');
    const oldPath = line[3] || values[i++];
    const newPath = line[3] || values[i++];
    if (!validPath(oldPath) || !validPath(newPath)) fail('Invalid numstat path');
    const id = key(oldPath, newPath);
    if (stats.has(id)) fail('Duplicate numstat record');
    stats.set(id, line[1] === '-' ? null : { added: count(line[1]), deleted: count(line[2]) });
  }

  const result = raw.map(record => {
    const id = key(record.oldPath ?? record.newPath, record.newPath ?? record.oldPath);
    if (!stats.has(id)) fail('Missing matching numstat record');
    const stat = stats.get(id);
    stats.delete(id);
    const special = [record.oldMode, record.newMode].some(mode => mode !== null && !regular(mode));
    const contentKind = special ? [record.oldMode, record.newMode].includes('160000') ? 'submodule' : 'fileType' :
      stat === null ? 'binary' : 'text';
    const lines = contentKind === 'text' ? stat : null;
    if (lines && record.oldOid === record.newOid && (lines.added || lines.deleted)) fail('Unchanged blob has diff churn');
    return { ...record, contentKind, physicalLines: lines };
  });
  if (stats.size) fail('Unmatched numstat record');
  return result.sort((a, b) => order(a.oldPath ?? a.newPath, b.oldPath ?? b.newPath) ||
    order(a.newPath ?? '', b.newPath ?? ''));
}

function reconcile(records, base, head) {
  const old = new Map(base.entries.map(entry => [entry.path, entry]));
  const next = new Map(head.entries.map(entry => [entry.path, entry]));
  const seenOld = new Set(), seenNew = new Set();
  const check = (inventory, map, seen, name, oid, mode) => {
    if (name === null) return null;
    const entry = map.get(name);
    const kind = mode === '160000' ? 'submodule' : mode === '120000' ? 'symlink' : 'file';
    if (!entry || entry.oid !== oid || entry.kind !== kind || inventory.modeFor(name) !== mode || seen.has(name)) fail('Diff does not reconcile with committed inventory');
    seen.add(name);
    return entry.bytes;
  };
  const enriched = records.map(record => ({
    ...record,
    oldBytes: check(base, old, seenOld, record.oldPath, record.oldOid, record.oldMode),
    newBytes: check(head, next, seenNew, record.newPath, record.newOid, record.newMode),
  }));
  for (const [name, entry] of old) {
    const other = next.get(name);
    if ((!other || other.oid !== entry.oid || other.kind !== entry.kind || base.modeFor(name) !== head.modeFor(name)) && !seenOld.has(name)) fail('Missing old inventory change');
  }
  for (const [name, entry] of next) {
    const other = old.get(name);
    if ((!other || other.oid !== entry.oid || other.kind !== entry.kind || base.modeFor(name) !== head.modeFor(name)) && !seenNew.has(name)) fail('Missing new inventory change');
  }
  return enriched;
}

export function collectGitChanges(root, requestedBase, requestedHead, mode = 'revision') {
  if (!['revision', 'mergeBase', 'release'].includes(mode)) fail('Unsupported comparison mode');
  const baseCommit = resolveRevision(root, requestedBase);
  const headCommit = resolveRevision(root, requestedHead);
  let mergeBase = null;
  if (mode === 'mergeBase') {
    let candidates;
    try { candidates = git(root, ['merge-base', '--all', baseCommit, headCommit]).toString('ascii').trim().split('\n'); }
    catch { fail('Merge base unavailable'); }
    if (candidates.length !== 1 || !/^[a-f0-9]{40}$/u.test(candidates[0])) fail('Ambiguous or unavailable merge base');
    mergeBase = candidates[0];
  }
  const base = collectInventory(root, mergeBase ?? baseCommit);
  const head = collectInventory(root, headCommit);
  // Refuse machine-local overrides of versioned attributes and diff drivers.
  const info = git(root, ['rev-parse', '--path-format=absolute', '--git-path', 'info/attributes']).toString('utf8').trimEnd();
  if (existsSync(info) && statSync(info).size !== 0) fail('Local Git attributes are unsupported');
  const config = git(root, ['config', '--null', '--list']).toString('utf8').split('\0');
  if (config.some(value => /^diff\.[^.=\n]+\.[^=\n]+(?:\n|$)/iu.test(value))) fail('Custom Git diff drivers are unsupported');
  const configuration = {
    git: git(root, ['--version']).toString('ascii').trim(),
    renameThreshold: 50, copies: false, attributeTree: head.treeSha,
    systemAttributes: false, localAttributes: false, customDiffDrivers: false,
    bigFileThreshold: '512m', flags: [...flags],
  };
  const buffer = git(root, ['-c', 'core.attributesFile=' + devNull,
    '-c', 'core.bigFileThreshold=512m', '--attr-source=' + head.treeSha,
    'diff', ...flags, base.commitSha, head.commitSha, '--']);
  return {
    provenance: { requestedBase, requestedHead, baseCommit, headCommit,
      comparisonBase: base.commitSha, baseTree: base.treeSha, headTree: head.treeSha,
      mode, mergeBase, baseInventorySha256: base.inventorySha256, headInventorySha256: head.inventorySha256 },
    configuration,
    files: reconcile(parseGitChanges(buffer), base, head),
  };
}
