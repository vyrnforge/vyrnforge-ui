import { packageProjectionPlan } from '../product/package-projection.mjs';
import { publicPackageModel } from '../package-model.mjs';
import { isTypeOnly, languageFor } from './source-lines.mjs';

export const runtimeCategories = new Set(['foundation', 'tokens', 'styling', 'componentShared',
  'framework', 'behavior', 'catalog', 'packageRuntime', 'runtimeAsset']);
const surfaces = new Set(['web', 'react', 'angular', 'vue', 'elements', 'core']);
const frameworks = new Set(['react', 'angular', 'vue', 'elements']);
const codeLanguages = new Set(['typescript', 'tsx', 'javascript', 'jsx', 'css', 'html', 'json', 'vue']);
const unique = values => [...new Set(values.filter(Boolean))].sort();
const within = (path, root) => Boolean(root && (path === root.replace(/\/$/u, '') || path.startsWith(root.endsWith('/') ? root : root + '/')));
const owner = id => ({ state: 'owned', id, candidates: [], reason: null });
const noOwner = () => ({ state: 'notApplicable', id: null, candidates: [], reason: null });

export function ownershipIndex(root, graph) {
  if (!graph) return { units: [], packages: [], projections: [] };
  const packages = graph.packages;
  const ids = new Set(graph.units.map(unit => unit.id));
  if (ids.size !== graph.units.length || new Set(packages.map(pkg => pkg.id)).size !== packages.length ||
    packages.some(pkg => !Object.hasOwn(publicPackageModel, pkg.id))) throw new Error('Invalid Product Graph identities');
  const projections = packages.flatMap(pkg => packageProjectionPlan(root, pkg.id, graph).map(entry => ({
    ...entry, package: pkg.id, ownerId: graph.units.find(unit => unit.kind === entry.ownerKind && unit.unitId === entry.component)?.id,
  })));
  for (const entry of projections) {
    const unit = graph.units.find(candidate => candidate.id === entry.ownerId);
    const surface = unit?.surfaces?.[entry.target];
    if (!unit || !surface || surface.package !== entry.package ||
      surface.projectionPath !== entry.projectionPath ||
      entry.sourcePaths.some(path => !surface.authoringPaths.includes(path))) throw new Error('Invalid Product Graph projection edge');
  }
  return { units: graph.units, packages, projections };
}

function unitPaths(unit) {
  return unique([unit.root, unit.facets?.root, unit.facets?.canonicalRoot, unit.facets?.legacyRoot,
    unit.migration?.canonicalRoot, unit.testPath, unit.metadataPath,
    ...Object.values(unit.surfaces ?? {}).flatMap(surface => [...surface.authoringPaths, ...surface.legacyPaths]),
    ...(unit.legacyNodes ?? []).flatMap(node => [node.sourcePath, node.testPath, node.metadataPath])]);
}

function packageExposure(refs, index) {
  const closure = new Set(refs);
  let changed = true;
  while (changed) {
    changed = false;
    for (const pkg of index.packages) {
      if (closure.has(pkg.id)) continue;
      if (publicPackageModel[pkg.id].internalDependencies.some(name => closure.has(name.split('/').at(-1)))) {
        closure.add(pkg.id);
        changed = true;
      }
    }
  }
  return [...closure].filter(id => surfaces.has(id)).sort();
}

function excludedCategory(path, text) {
  const parts = path.split('/');
  const file = parts.at(-1);
  if (parts.includes('.vf-projection')) return 'generatedProjection';
  // Package-local build scripts and their checked-in input configuration
  // are authored tooling, not generated build output.
  if (parts[0] === 'packages' && parts[2] === 'build' &&
    /\.(?:[cm]?[jt]s|json)$/u.test(file)) return 'tooling';
  if (parts.some(part => ['dist', 'build', 'coverage', 'test-results', 'playwright-report', '.nx'].includes(part))) return 'buildArtifact';
  if (parts.some(part => ['node_modules', 'vendor', 'third_party'].includes(part))) return 'thirdParty';
  if (parts.some(part => ['test', 'tests', '_test-support', '__tests__', 'fixtures'].includes(part)) ||
    /\.(?:test|spec)\.[cm]?[jt]sx?$/u.test(file)) return 'test';
  if (parts.includes('examples')) return 'example';
  if (parts.includes('docs') || parts.includes('documentation') || parts.includes('changes') ||
    parts.includes('.changeset') || file.endsWith('.md') && !parts.includes('etc')) return 'documentation';
  if (parts.includes('contract') || ['component.json', 'pattern.json', 'accessibility.json', 'dependencies.json'].includes(file) ||
    parts.includes('etc') && file.endsWith('.api.md')) return 'contract';
  if (/^(?:\uFEFF)?(?:\/\*|\/\/|<!--)\s*(?:@generated\b|Generated from\b|Code generated\b)/iu.test(text ?? '')) return 'generatedSource';
  if (/\.(?:generated|gen)\.[^.]+$/u.test(file)) return 'unknown';
  if (['package.json', 'project.json', 'ng-package.json'].includes(file) || /^tsconfig(?:\..+)?\.json$/u.test(file)) return 'contract';
  return null;
}

export function classifySource(entry, text, index) {
  const { path } = entry;
  const language = languageFor(path);
  const matches = index.units.filter(unit => unitPaths(unit).some(root => within(path, root)));
  // Do not infer an owner from a similarly named directory or pick the first
  // port when two authoring paths expose the same shared module.
  const pkg = index.packages.find(item => within(path, 'packages/' + item.id));
  const unit = matches.length === 1 ? matches[0] : null;
  const base = {
    path, language, owner: unit ? owner(unit.id) : pkg ? owner('package:' + pkg.id) : noOwner(),
    surface: null, packageRefs: [], surfaceRefs: [],
    responsibility: unit?.responsibility ?? null, family: unit?.family ?? null,
  };
  const excluded = category => ({ ...base, category, availability: 'notApplicable', classificationReason: null });
  const unknown = (reason, ownership = base.owner) => ({
    ...base, owner: ownership, category: 'unknown', availability: 'notApplicable', classificationReason: reason,
  });
  const unowned = reason => unknown(reason, { state: 'unowned', id: null, candidates: [], reason });
  const runtime = (category, surface, refs, availability = 'included') => ({
    ...base, category, surface, packageRefs: unique(refs),
    surfaceRefs: availability === 'included' ? packageExposure(refs, index) : [],
    availability, classificationReason: null,
  });
  if (matches.length > 1) {
    const reason = 'Conflicting Product Graph ownership';
    return unknown(reason, { state: 'ambiguous', id: null, candidates: unique(matches.map(item => item.id)), reason });
  }
  if (entry.kind !== 'file') return unknown('Tracked ' + entry.kind + ' is not traversed');
  const excludedKind = excludedCategory(path, text);
  if (excludedKind === 'unknown') return unknown('Generated-looking path without a recognized generation marker');
  if (excludedKind) return excluded(excludedKind);
  const projected = index.projections.filter(projection => within(path, projection.projectionPath));
  if (projected.length) return excluded('generatedProjection');

  // Canonical token authoring is the deliberately documented exception to
  // tooling exclusion. Its two generated outputs are Web package inputs.
  if (path === 'tooling/tokens/source.mjs') {
    if (!index.packages.some(item => item.id === 'web')) return unowned('Token projection package unavailable');
    base.owner = owner('package:web');
    return runtime('tokens', 'shared', ['web']);
  }
  if (path.startsWith('tooling/') || path.startsWith('.github/') || path.startsWith('.agents/') ||
    path.startsWith('.') || !path.includes('/') && /\.(?:json|mjs|ya?ml)$/u.test(path)) return excluded('tooling');
  if (path.startsWith('apps/')) return excluded(path.startsWith('apps/docs/') ? 'documentation' : 'referenceApp');
  if (path.startsWith('documentation/')) return excluded('documentation');
  if (path === 'LICENSE') return excluded('contract');

  if (unit) {
    const authoredSurfaces = Object.values(unit.surfaces ?? {}).filter(surface =>
      [...surface.authoringPaths, ...surface.legacyPaths].some(root => within(path, root)));
    const edges = index.projections.filter(projection => projection.ownerId === unit.id &&
      projection.sourcePaths.some(root => within(path, root)));
    const refs = unique(edges.map(edge => edge.package));
    const availability = refs.length ? 'included' : 'draft';
    const shared = within(path, unit.facets?.shared);
    if (shared || authoredSurfaces.length) {
      if (!shared && authoredSurfaces.length !== 1) return unknown('Ambiguous exclusive authoring surface');
      const surface = shared ? 'shared' : authoredSurfaces[0].target;
      if (/\.(?:d\.ts|d\.mts|d\.cts)$/u.test(path) || text !== null && isTypeOnly(text, language)) return excluded('publicTypes');
      if (!codeLanguages.has(language)) {
        if (text === null && /\.(?:png|jpe?g|gif|webp|svg|woff2?)$/iu.test(path)) return runtime('runtimeAsset', surface, refs, availability);
        return unknown('Unrecognized product runtime source format');
      }
      const category = shared ? 'componentShared' : unit.kind === 'capability' ? 'behavior' :
        unit.kind === 'catalog' ? 'catalog' : language === 'css' ? 'styling' :
          frameworks.has(surface) ? 'framework' : 'foundation';
      return runtime(category, surface, refs, availability);
    }
    if (unit.kind === 'foundation' || unit.kind === 'catalog' || unit.kind === 'legacy-unit') {
      const refs = unique(unit.packages ?? []);
      if (refs.some(ref => !index.packages.some(item => item.id === ref))) return unknown('Unknown owned-unit package');
      if (!codeLanguages.has(language)) return unknown('Unrecognized owned-unit source format');
      if (text !== null && isTypeOnly(text, language)) return excluded('publicTypes');
      return runtime(unit.kind === 'catalog' ? 'catalog' : 'foundation', 'shared', refs, refs.length ? 'included' : 'draft');
    }
    return unknown('Product owner has no matching source facet');
  }

  // The legacy Web layer-order placeholder is outside the actual build input
  // (packages/web/src). Retain it as non-admitted authored styling rather
  // than claiming it is shipped or dropping it from the source universe.
  if (pkg?.id === 'web' && path === 'packages/web/styles/index.css') {
    return runtime('styling', 'web', [], 'draft');
  }

  if (pkg && within(path, 'packages/' + pkg.id + '/src')) {
    const surface = surfaces.has(pkg.id) ? pkg.id : 'shared';
    if (/\.(?:d\.ts|d\.mts|d\.cts)$/u.test(path) || text !== null && isTypeOnly(text, language)) return excluded('publicTypes');
    if (!codeLanguages.has(language)) {
      if (text === null && /\.(?:png|jpe?g|gif|webp|svg|woff2?)$/iu.test(path)) return runtime('runtimeAsset', surface, [pkg.id]);
      return unknown('Unrecognized package source format');
    }
    const relative = path.slice(('packages/' + pkg.id + '/src/').length);
    const catalogEntry = pkg.id === 'icons' && /^([a-z][a-z0-9-]*)\/index\.ts$/u.exec(relative);
    const category = catalogEntry && pkg.manifest.exports?.['./' + catalogEntry[1]] ? 'catalog' :
      pkg.id === 'web' && language === 'css' ? 'styling' :
        pkg.id === 'web' && relative.startsWith('theme/') ? 'foundation' : 'packageRuntime';
    return runtime(category, surface, [pkg.id]);
  }
  if (path.startsWith('packages/') || path.startsWith('product/')) {
    return pkg ? unknown('Unclassified package-local facet') : unowned('No Product Graph authoring owner');
  }
  return unknown('No recognized repository role');
}
