import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertProductGraph } from '../product/discover-product-graph.mjs';
import { collectInventory, decodeText } from './inventory.mjs';
import { classifySource, ownershipIndex, runtimeCategories } from './source-classification.mjs';
import { languageFor, measureLines, unavailableLines } from './source-lines.mjs';
import { createSourceReport } from './source-report.mjs';

const sha256 = content => createHash('sha256').update(content).digest('hex');
const repository = 'vyrnforge/vyrnforge-ui';
const moduleRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const graphInput = name => /^(?:product|packages|documentation)\//u.test(name);
const analyzerInput = name => name === 'package.json' || name === 'tooling/package-model.mjs' ||
  /^tooling\/(?:insights|product|testing)\/.*\.mjs$/u.test(name);
// Current discovery can interpret another revision only when its entire inspected
// discovery/projection import closure is byte-identical. Never execute historical tooling.
const graphEnginePaths = Object.freeze([
  'tooling/package-model.mjs', 'tooling/product/component-paths.mjs',
  'tooling/product/discover-product-graph.mjs', 'tooling/product/package-layout.mjs',
  'tooling/product/package-projection.mjs', 'tooling/testing/discover-product-units.mjs',
  'tooling/testing/workspace-import-evidence.mjs',
]);
const revisionAnalyzerPaths = [...graphEnginePaths, 'tooling/insights/source-classification.mjs', 'tooling/insights/source-lines.mjs'];
const inDirectory = (root, file) => {
  const relative = path.relative(root, file);
  return relative !== '' && !path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep);
};

function parserVersion(name) {
  let directory = path.dirname(fileURLToPath(import.meta.resolve(name)));
  for (;;) {
    try {
      const manifest = JSON.parse(readFileSync(path.join(directory, 'package.json'), 'utf8'));
      if (manifest.name === name && typeof manifest.version === 'string') return manifest.version;
    } catch { /* Search the parent package boundary. */ }
    const parent = path.dirname(directory);
    if (parent === directory) throw new Error('Parser package version unavailable');
    directory = parent;
  }
}

function verifyOwners(records, index) {
  const ids = new Set([...index.units.map(unit => unit.id), ...index.packages.map(pkg => 'package:' + pkg.id)]);
  const packages = new Set(index.packages.map(pkg => pkg.id));
  for (const record of records) {
    if (record.owner.state === 'owned' && !ids.has(record.owner.id) ||
      record.owner.candidates.some(id => !ids.has(id)) ||
      record.packageRefs.some(id => !packages.has(id)) ||
      record.surfaceRefs.some(id => !packages.has(id))) throw new Error('Unverified ownership or exposure');
  }
}

function linesFor(record, text, available) {
  if (!available) return unavailableLines('missing');
  if (record.category === 'unknown') return unavailableLines('unsupported');
  if (text === null) return unavailableLines(runtimeCategories.has(record.category) &&
    record.category !== 'runtimeAsset' ? 'failed' : 'notApplicable');
  if (['markdown', 'other'].includes(record.language) && !runtimeCategories.has(record.category)) return unavailableLines('notApplicable');
  return measureLines(text, record.language);
}

// All graph reads use a private materialization of the same committed blobs
// used for lexical measurement, not ignored/generated worktree overlays.
export function measureRepository(root = moduleRoot, measuredAt = new Date().toISOString()) {
  return observeSource(root, 'HEAD', measuredAt, true).report;
}

export function observeSourceRevision(ref, root = moduleRoot, measuredAt = new Date().toISOString()) {
  return observeSource(root, ref, measuredAt, false);
}

function observeSource(root, ref, measuredAt, strict) {
  root = realpathSync(root);
  if (root !== realpathSync(moduleRoot)) throw new Error('Collector must run from its own checkout');
  const inventory = collectInventory(root, ref);
  const stage = mkdtempSync(path.join(tmpdir(), 'vf-insights-'));
  try {
    const entries = [];
    const analyzer = [];
    let graphComplete = true;
    for (const entry of inventory.entries) {
      let content = null;
      if (entry.kind !== 'submodule') {
        try { content = inventory.readBlob(entry.path); } catch { /* Keep the inventoried path explicitly missing. */ }
      }
      const contentSha256 = content === null ? null : sha256(content);
      entries.push({ ...entry, contentSha256 });
      if (strict && analyzerInput(entry.path)) {
        const actual = path.resolve(root, entry.path);
        if (entry.kind !== 'file' || !content || !inDirectory(root, actual) ||
          !lstatSync(actual).isFile() || !inDirectory(root, realpathSync(actual)) ||
          sha256(readFileSync(actual)) !== contentSha256) throw new Error('Analyzer does not match measured commit');
        analyzer.push({ path: entry.path, contentSha256 });
      }
      if (entry.kind !== 'file' || content === null) {
        if (graphInput(entry.path)) graphComplete = false;
        continue;
      }
      const target = path.resolve(stage, entry.path);
      if (!inDirectory(stage, target) || process.platform === 'win32' && entry.path.includes('\\')) {
        throw new Error('Git pathname cannot be safely materialized on this platform');
      }
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, content, { flag: 'wx', mode: 0o600 });
    }
    if (!strict) {
      for (const name of revisionAnalyzerPaths) {
        const actual = path.resolve(root, name);
        if (!inDirectory(root, realpathSync(actual)) || !lstatSync(actual).isFile()) throw new Error('Revision analyzer unavailable');
        const contentSha256 = sha256(readFileSync(actual));
        if (graphEnginePaths.includes(name) && entries.find(entry => entry.path === name && entry.kind === 'file')?.contentSha256 !== contentSha256) {
          throw new Error('Historical graph engine compatibility not established');
        }
        analyzer.push({ path: name, contentSha256 });
      }
      analyzer.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
    }
    let graph = null;
    let index = ownershipIndex(stage, null);
    const limitations = [
      'Markdown and non-programming plain text are counted as files and bytes, not SLOC',
      'Package source contribution and dependency exposure are non-additive, not compiled size or import reachability',
      'YAML and Vue SFC lexical measurement are currently unsupported; no values are guessed',
    ];
    if (graphComplete) {
      try {
        graph = assertProductGraph(stage);
        index = ownershipIndex(stage, graph);
      } catch {
        graph = null;
        limitations.push('Committed Product Graph validation failed; runtime ownership is not authoritative');
      }
    } else limitations.push('Committed graph inputs contain unavailable blobs or links; runtime ownership is not authoritative');

    if (!strict && !graph) throw new Error('Revision Product Graph unavailable');
    // Historical graph ownership and physical Git churn do not require a
    // historical parser installation. Keep those observations independently
    // when exact historical lexical toolchain provenance is unavailable.
    const lockfileSha256 = entries.find(entry => entry.path === 'pnpm-lock.yaml')?.contentSha256;
    let toolchain = null;
    try {
      if (!lockfileSha256) throw new Error('Committed lockfile unavailable');
      const manifest = JSON.parse(readFileSync(path.join(stage, 'package.json'), 'utf8'));
      toolchain = { node: process.version, git: execFileSync('git', ['--version'], { encoding: 'utf8' }).trim() };
      for (const name of ['typescript', '@csstools/css-tokenizer', 'parse5']) {
        const version = parserVersion(name);
        if (manifest.devDependencies?.[name] !== version) throw new Error('Installed parser does not match committed pin');
        toolchain[name] = version;
      }
    } catch (error) {
      if (strict) throw error;
      toolchain = null;
    }
    const records = entries.map(entry => {
      const available = entry.kind === 'file' && entry.contentSha256 !== null;
      const text = available ? decodeText(readFileSync(path.join(stage, entry.path))).text : null;
      const classification = classifySource(entry, text, index);
      return { ...classification, language: languageFor(entry.path),
        lines: toolchain ? linesFor(classification, text, available) : unavailableLines(available ? 'unsupported' : 'missing') };
    });
    verifyOwners(records, index);
    if (!toolchain) return { report: null, graph, records, lexicalStatus: 'unsupported' };
    const report = createSourceReport({
      inventory: { commitSha: inventory.commitSha, treeSha: inventory.treeSha,
        treeListingSha256: inventory.inventorySha256, entries },
      records, configuration: { analyzer, graphSchemaVersion: graph?.schemaVersion ?? 3, parserPolicy: 'lexical-v1',
        ...(!strict ? { revisionPolicy: 'compatible-graph-engine-v1' } : {}) },
      toolchain, graphSchemaVersion: graph?.schemaVersion ?? 3, lockfileSha256, repository, measuredAt, limitations,
    });
    return { report, graph, records, lexicalStatus: 'observed' };
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
