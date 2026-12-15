import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverProductGraph } from '../product/discover-product-graph.mjs';
import { repoRoot } from '../testing/discover-product-units.mjs';
import { projectPropertyContractUsage, projectThemePropertyContracts } from './property-contracts.mjs';
import { projectStudioApi } from './studio-api-reference.mjs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';

// Discovery evidence, not a second semantic catalog. File and declaration
// presence is not proof of public behavior, applicability or conformance.
const ordered = values => [...new Set(values)].sort();
function files(root, relative) {
  if (!relative || !existsSync(path.join(root, relative))) return [];
  if (statSync(path.join(root, relative)).isFile()) return [relative];
  return readdirSync(path.join(root, relative), { withFileTypes: true })
    .filter(entry => entry.isDirectory() || entry.isFile())
    .flatMap(entry => files(root, path.posix.join(relative, entry.name))).sort();
}
const read = (root, relative) => readFileSync(path.join(root, relative), 'utf8');

function reportEvidence(root, surface) {
  // Exact accepted subpath report, not a guessed framework API. Web CSS has
  // no API Extractor report. Absence remains an explicit review gap.
  if (surface.target === 'web' || !surface.publicEntrypoints.length) return [];
  return surface.publicEntrypoints.map(entrypoint => {
    const prefix = '@vyrnforge/' + surface.package + '/';
    const candidate = entrypoint.startsWith(prefix)
      ? 'packages/' + surface.package + '/etc/' + surface.package + '.subpath.' + entrypoint.slice(prefix.length).replaceAll('/', '.') + '.api.md'
      : null;
    const reportPath = candidate && existsSync(path.join(root, candidate)) ? candidate : null;
    const blocks = reportPath ? [...read(root, reportPath).matchAll(/\x60\x60\x60ts\s*\n([\s\S]*?)\x60\x60\x60/g)] : [];
    return { entrypoint, reportPath, review: 'unreviewed',
      declarations: blocks.flatMap(block => projectStudioApi(block[1], { inventory: true })),
      limitations: ['Declared interface members, alias branches, typed class instance members and exported value signatures only; native inheritance, generic expansion, overloads, defaults and behavior require review.'] };
  });
}

// Project the very same resolved field metadata that the guide compiler uses.
// Authored references prove definition reuse, not execution or applicability.
function resolvedFieldEvidence(configuration) {
  if (!configuration) return [];
  const resolved = resolveStudioConfiguration(configuration);
  const rows = [];
  function visit(authored, fields, parent = [], sections = [], previewOwned = []) {
    for (let index = 0; index < fields.length; index++) {
      const field = fields[index], source = authored[index];
      const section = sections.find(entry => entry.keys.includes(field.key))?.label ?? null;
      rows.push({
        parent, key: field.key, label: field.label, kind: field.kind,
        reference: source.contract ? {kind:'contract',id:source.contract}
          : source.profile ? {kind:'profile',id:source.profile} : {kind:'local'},
        section, default: field.default, options: field.options ?? [],
        visual: field.visual ?? null, editor: field.editor ?? null,
        previewOwned: previewOwned.includes(field.key),
        min: field.min ?? null, max: field.max ?? null, step: field.step ?? null,
        description: field.description ?? null,
        sourceReview: 'unreviewed', bindingReview: 'unreviewed',
      });
      if (field.kind === 'collection') visit(source.itemFields, field.itemFields,
        [...parent,field.key], [], field.itemPreviewOwnedKeys ?? []);
    }
  }
  visit(configuration.fields, resolved.fields, [], resolved.sections);
  return rows;
}

export function collectPropertyInventory(root = repoRoot, graph = discoverProductGraph(root)) {
  const owners = graph.units.map(owner => {
    const sourceRoot = owner.facets?.canonicalRoot ?? owner.root ?? owner.migration?.canonicalRoot ?? null;
    const ownedFiles = files(root, sourceRoot);
    const studioPath = owner.facets?.docs ? path.posix.join(owner.facets.docs, 'studio.json') : null;
    const studio = studioPath && existsSync(path.join(root, studioPath)) ? JSON.parse(read(root, studioPath)) : null;
    const usage = projectPropertyContractUsage(studio?.configuration);
    const theme = projectThemePropertyContracts(studio?.themeContracts);
    const surfaces = Object.values(owner.surfaces ?? {}).map(surface => ({
      target: surface.target, publicEntrypoints: [...surface.publicEntrypoints],
      sourceFiles: ordered(surface.authoringPaths.flatMap(relative => files(root, relative))),
      reports: reportEvidence(root, surface),
      evidencePaths: ordered([surface.types, surface.ssr].filter(relative => typeof relative === 'string' && existsSync(path.join(root, relative)))),
      review: 'unreviewed',
    }));
    // Keep lexical CSS references and their actual file provenance. A token
    // reference may be a fallback, declaration or comment; it is not admission.
    const css = ownedFiles.filter(file => file.endsWith('.css')).map(file => ({
      file,
      tokenReferences: ordered([...read(root, file).matchAll(/--vf-[a-z0-9-]+/g)].map(match => match[0])),
    }));
    return { id: owner.id, kind: owner.kind, sourceRoot, metadataPath: owner.metadataPath ?? null,
      ownedFiles, surfaces, css, studio: { path: studio ? studioPath : null, ...usage, resolvedFields: resolvedFieldEvidence(studio?.configuration), theme },
      semanticReview: 'unreviewed',
    };
  });
  const evidencePath = path.join(root, 'tooling/docs/property-review-evidence.json');
  const records = existsSync(evidencePath) ? JSON.parse(readFileSync(evidencePath, 'utf8')) : [];
  return applyPropertyReviewEvidence({ schemaVersion: 2, purpose: 'Property review evidence, not semantic coverage or support certification', owners }, records, root);
}


const dispositions = new Set(['reused', 'definition-migration', 'editor-convergence', 'binding-correction', 'missing', 'intentional-exception', 'inapplicable']);

// Review records are repository-only observations, never configuration input.
// Pin exact reviewed blobs; changing even a shared dependency conservatively
// makes the finding stale. Do not promote a source review to behavioral proof.
function matchesReviewedBlob(root, relative, expected) {
  if (typeof relative !== 'string' || path.isAbsolute(relative) || relative.split('/').includes('..') || !/^[a-f0-9]{40}$/.test(expected)) return false;
  const file = path.join(root, relative);
  if (!existsSync(file) || !statSync(file).isFile()) return false;
  const content = readFileSync(file);
  return createHash('sha1').update('blob ' + content.length + '\0').update(content).digest('hex') === expected;
}

export function applyPropertyReviewEvidence(inventory, records, root) {
  if (!Array.isArray(records)) throw new Error('Property review evidence must be an array');
  const seen = new Set();
  // Clone the derived rows so reapplying evidence cannot retain a prior review.
  const owners = inventory.owners.map(owner => ({ ...owner, studio: { ...owner.studio,
    resolvedFields: owner.studio.resolvedFields.map(field => ({ ...field, sourceReview: 'unreviewed' })) } }));
  const ownerById = new Map(owners.map(owner => [owner.id, owner]));
  const findings = records.map(record => {
    if (!record || typeof record.owner !== 'string' || record.scope !== 'react-studio' ||
        typeof record.subject !== 'string' || !record.subject.trim() ||
        !(record.fieldPath === null || Array.isArray(record.fieldPath) && record.fieldPath.length > 0 && record.fieldPath.every(key => typeof key === 'string' && key.length > 0)) ||
        !dispositions.has(record.disposition) || typeof record.rationale !== 'string' || !record.rationale.trim() ||
        !/^[a-f0-9]{40}$/.test(record.reviewedAt) || !record.sources || Array.isArray(record.sources) || typeof record.sources !== 'object' || !Object.keys(record.sources).length) {
      throw new Error('Invalid property review evidence');
    }
    const key = JSON.stringify([record.owner, record.scope, record.subject, record.fieldPath]);
    if (seen.has(key)) throw new Error('Duplicate property review evidence: ' + key);
    seen.add(key);
    const owner = ownerById.get(record.owner);
    const field = record.fieldPath && owner?.studio.resolvedFields.find(row =>
      JSON.stringify([...row.parent, row.key]) === JSON.stringify(record.fieldPath));
    const staleSources = Object.entries(record.sources).filter(([file, sha]) => !matchesReviewedBlob(root, file, sha)).map(([file]) => file);
    const status = !owner || (record.fieldPath && !field) || staleSources.length ? 'stale' : 'current';
    if (status === 'current' && field) field.sourceReview = 'reviewed';
    return { ...record, status, staleSources };
  });
  const fields = owners.flatMap(owner => owner.studio.resolvedFields);
  const surfaces = owners.flatMap(owner => owner.surfaces);
  return { ...inventory, owners, reviewFindings: findings, summary: {
    owners: owners.length,
    surfaces: surfaces.length,
    studioFields: fields.length,
    sourceReviewedFields: fields.filter(field => field.sourceReview === 'reviewed').length,
    sourceUnreviewedFields: fields.filter(field => field.sourceReview === 'unreviewed').length,
    bindingReviewedFields: fields.filter(field => field.bindingReview !== 'unreviewed').length,
    bindingUnreviewedFields: fields.filter(field => field.bindingReview === 'unreviewed').length,
    semanticUnreviewedOwners: owners.filter(owner => owner.semanticReview === 'unreviewed').length,
    currentFindings: findings.filter(finding => finding.status === 'current').length,
    staleFindings: findings.filter(finding => finding.status === 'stale').length,
  }};
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.stdout.write(JSON.stringify(collectPropertyInventory(), null, 2) + '\n');
}
