import ts from 'typescript';
import { createHash } from 'node:crypto';
import { collectInventory, decodeText } from './inventory.mjs';
import { canonicalJson } from './contract.mjs';
import { flattenExportTargets } from '../verify/package-export-targets.mjs';
import { publicDeclarationEntrypoints } from '../verify/public-declaration-entrypoints.mjs';
import { equivalentVueDefaultPropOrder } from '../verify/vue-api-report-order.mjs';

const sorted = values => [...new Set(values)].sort();
const same = (a, b) => canonicalJson(a) === canonicalJson(b);
const manifestPath = name => name === 'package.json' || /^packages\/[^/]+\/package\.json$/u.test(name);
const apiReportPath = name => typeof name === 'string' && /^packages\/[^/]+\/etc\/[^/]+\.api\.md$/u.test(name);
const changesetPath = name => typeof name === 'string' && /^\.changeset\/[^/]+\.md$/u.test(name) && name !== '.changeset/README.md';

function readText(inventory, name) {
  const entry = inventory.entries.find(row => row.path === name);
  if (!entry) return { state: 'absent', oid: null, text: null };
  if (entry.kind !== 'file') return { state: 'unavailable', oid: entry.oid, text: null };
  try {
    const text = decodeText(inventory.readBlob(name)).text;
    return { state: text === null ? 'unavailable' : 'observed', oid: entry.oid, text };
  } catch { return { state: 'unavailable', oid: entry.oid, text: null }; }
}

function readManifest(inventory, name) {
  const result = readText(inventory, name);
  let value = null;
  if (result.state === 'observed') {
    try {
      value = JSON.parse(result.text);
      if (!value || typeof value !== 'object' || Array.isArray(value) || typeof value.name !== 'string') throw new Error('Invalid manifest');
      for (const field of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
        if (value[field] !== undefined && (!value[field] || typeof value[field] !== 'object' || Array.isArray(value[field]) ||
          Object.values(value[field]).some(range => typeof range !== 'string'))) throw new Error('Invalid dependency map');
      }
    } catch { return { state: 'unavailable', oid: result.oid, value: null }; }
  }
  return { state: result.state, oid: result.oid, value };
}

// JSON object order is meaningful inside conditional exports. Preserve it
// as arrays rather than using canonical key ordering to erase precedence.
function orderedExport(value) {
  if (value === null || typeof value === 'string') return value;
  if (Array.isArray(value)) return { fallback: value.map(orderedExport) };
  if (value && typeof value === 'object') return { conditions: Object.entries(value).map(([key, target]) => [key, orderedExport(target)]) };
  throw new Error('Unsupported export target');
}

function exportsFor(manifest) {
  if (!manifest) return new Map();
  const value = manifest.exports;
  if (value === undefined) return new Map();
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => !key.startsWith('.'))) {
    throw new Error('Unsupported explicit public subpath export map');
  }
  return new Map(Object.entries(value).map(([key, target]) => [key, { target: orderedExport(target), files: sorted(flattenExportTargets(target)) }]));
}

function compareMaps(base, head) {
  return sorted([...base.keys(), ...head.keys()]).filter(key => !same(base.get(key) ?? null, head.get(key) ?? null) || base.has(key) !== head.has(key))
    .map(key => ({ key, status: !base.has(key) ? 'added' : !head.has(key) ? 'removed' : 'modified',
      base: base.get(key) ?? null, head: head.get(key) ?? null }));
}

function declarationReportPaths(manifest) {
  if (!manifest) return [];
  return publicDeclarationEntrypoints(manifest).map(entry => ({ subpath: entry.subpath, report: entry.report, target: entry.target }));
}

const evidenceLink = (commitSha, path) => path === null ? null :
  'https://github.com/vyrnforge/vyrnforge-ui/blob/' + commitSha + '/' + path.split('/').map(encodeURIComponent).join('/');

function manifestChanges(baseInventory, headInventory) {
  const names = sorted([...baseInventory.entries, ...headInventory.entries].map(entry => entry.path).filter(manifestPath));
  return names.map(path => {
    const a = readManifest(baseInventory, path), b = readManifest(headInventory, path);
    if (a.oid === b.oid && a.state === b.state && a.state !== 'unavailable') return null;
    const observed = a.state !== 'unavailable' && b.state !== 'unavailable';
    let exports = null, declarationEntrypoints = null;
    if (observed && path !== 'package.json') {
      try { exports = compareMaps(exportsFor(a.value), exportsFor(b.value)); } catch { /* Explicit unsupported map. */ }
      try {
        declarationEntrypoints = compareMaps(
          new Map(declarationReportPaths(a.value).map(entry => [entry.subpath, entry])),
          new Map(declarationReportPaths(b.value).map(entry => [entry.subpath, entry])));
      } catch { /* Explicit unsupported declaration shape. */ }
    }
    return { path, package: b.value?.name ?? a.value?.name ?? null,
      base: { state: a.state, oid: a.oid, name: a.value?.name ?? null, evidence: a.state === 'absent' ? null : evidenceLink(baseInventory.commitSha, path) },
      head: { state: b.state, oid: b.oid, name: b.value?.name ?? null, evidence: b.state === 'absent' ? null : evidenceLink(headInventory.commitSha, path) },
      status: !observed ? 'partial' : path !== 'package.json' && (exports === null || declarationEntrypoints === null) ? 'partial' : 'measured',
      exports, declarationEntrypoints,
      dependencies: observed ? ['dependencies', 'peerDependencies', 'optionalDependencies', 'devDependencies'].flatMap(section =>
        compareMaps(new Map(Object.entries(a.value?.[section] ?? {})), new Map(Object.entries(b.value?.[section] ?? {})))
          .map(row => ({ ...row, section, internal: row.key.startsWith('@vyrnforge/') }))) : null };
  }).filter(Boolean);
}

function exportedNames(text) {
  if (text === null) return null;
  const normalized = text.replace(/\r\n/g, '\n');
  const marker = '\n' + String.fromCharCode(96, 96, 96) + 'ts\n';
  const start = normalized.indexOf(marker);
  if (start < 0 || normalized.indexOf(marker, start + marker.length) >= 0) return null;
  const stop = normalized.indexOf('\n' + String.fromCharCode(96, 96, 96), start + marker.length);
  if (stop < 0) return null;
  const source = ts.createSourceFile('accepted-api-report.ts', normalized.slice(start + marker.length, stop), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  if (source.parseDiagnostics.length) return null;
  const names = [];
  for (const statement of source.statements) {
    if (ts.isExportDeclaration(statement)) {
      if (!statement.exportClause || !ts.isNamedExports(statement.exportClause)) return null;
      names.push(...statement.exportClause.elements.map(element => element.name.text));
    } else if (ts.isExportAssignment(statement)) {
      return null;
    } else if (statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)) {
      if (statement.modifiers.some(modifier => modifier.kind === ts.SyntaxKind.DefaultKeyword)) names.push('default');
      else if (ts.isVariableStatement(statement)) {
        if (statement.declarationList.declarations.some(declaration => !ts.isIdentifier(declaration.name))) return null;
        names.push(...statement.declarationList.declarations.map(declaration => declaration.name.text));
      } else if (statement.name && ts.isIdentifier(statement.name)) names.push(statement.name.text);
      else return null;
    }
  }
  return sorted(names);
}

function reportChanges(files, base, head) {
  return files.filter(file => apiReportPath(file.oldPath) || apiReportPath(file.newPath)).map(file => {
    const a = file.oldPath ? readText(base, file.oldPath) : { state: 'absent', text: null };
    const b = file.newPath ? readText(head, file.newPath) : { state: 'absent', text: null };
    const x = a.state === 'absent' ? [] : exportedNames(a.text), y = b.state === 'absent' ? [] : exportedNames(b.text);
    const vue = file.oldPath?.startsWith('packages/vue/') && file.newPath?.startsWith('packages/vue/');
    let normalization = null;
    if (a.text !== null && b.text !== null) {
      if (a.text.replace(/\r\n/g, '\n') === b.text.replace(/\r\n/g, '\n')) normalization = 'identicalAfterLineEndingNormalization';
      else if (vue && equivalentVueDefaultPropOrder(a.text, b.text)) normalization = 'knownVueDefaultPropertyOrder';
    }
    return { oldPath: file.oldPath, newPath: file.newPath, oldOid: file.oldOid, newOid: file.newOid,
      oldState: a.state, newState: b.state, normalization,
      baseEvidence: evidenceLink(base.commitSha, file.oldPath), headEvidence: evidenceLink(head.commitSha, file.newPath),
      reportContentChanged: file.oldOid !== file.newOid,
      reviewRequired: file.oldOid !== file.newOid && normalization === null,
      symbols: x && y ? { added: y.filter(name => !x.includes(name)), removed: x.filter(name => !y.includes(name)) } : null,
      limitation: 'Accepted API report evidence, not automatic breaking-change or compatibility inference' };
  });
}

function lockfile(inventory) {
  const entry = inventory.entries.find(row => row.path === 'pnpm-lock.yaml');
  if (!entry) return { state: 'absent', oid: null, sha256: null };
  try { return { state: 'observed', oid: entry.oid, sha256: createHash('sha256').update(inventory.readBlob(entry.path)).digest('hex') }; }
  catch { return { state: 'unavailable', oid: entry.oid, sha256: null }; }
}

export function collectContractChanges(root, gitEvidence) {
  const provenance = gitEvidence.provenance;
  const base = collectInventory(root, provenance.comparisonBase), head = collectInventory(root, provenance.headCommit);
  if (base.treeSha !== provenance.baseTree || head.treeSha !== provenance.headTree ||
      base.inventorySha256 !== provenance.baseInventorySha256 || head.inventorySha256 !== provenance.headInventorySha256) throw new Error('Contract inventory provenance mismatch');
  const oldLock = lockfile(base), newLock = lockfile(head);
  const manifests = manifestChanges(base, head);
  const reports = reportChanges(gitEvidence.files, base, head);
  return {
    status: manifests.some(item => item.status !== 'measured') || reports.some(item => item.symbols === null) ||
      oldLock.state === 'unavailable' || newLock.state === 'unavailable' ? 'partial' : 'measured',
    manifests, apiReports: reports,
    lockfile: { base: oldLock, head: newLock, changed: oldLock.state === 'unavailable' || newLock.state === 'unavailable' ? null : oldLock.oid !== newLock.oid,
      resolvedTransitiveChanges: null, limitation: 'Lockfile identity does not prove bundle inclusion or complete transitive impact' },
    releaseIntent: gitEvidence.files.filter(file => changesetPath(file.oldPath) || changesetPath(file.newPath)).map(file =>
      ({ oldPath: file.oldPath, newPath: file.newPath, oldOid: file.oldOid, newOid: file.newOid, status: file.status,
        baseEvidence: evidenceLink(base.commitSha, file.oldPath), headEvidence: evidenceLink(head.commitSha, file.newPath) })),
    limitations: ['Changesets are human-reviewed release intent, not proof of compatibility',
      'Public entrypoint and accepted API report evidence does not establish semantic compatibility or release severity'],
  };
}
