import { existsSync, lstatSync, readdirSync } from 'node:fs';
import { inside, directories } from './repository.mjs';
import { approvedPackage } from './policy.mjs';

export const plural = kind => ({ capability: 'capabilities' }[kind] ?? kind + 's');
const isFile = (root, relative) => existsSync(inside(root, relative)) && lstatSync(inside(root, relative)).isFile();
export function resolveTemplate(template, unit, asset = '') {
  if (typeof template !== 'string') throw new Error('Invalid projection/output template');
  const result = template.replaceAll('{id}', unit.unitId).replaceAll('{kind}', unit.kind)
    .replaceAll('{plural}', plural(unit.kind)).replaceAll('{asset}', asset);
  if (/[{}]/.test(result)) throw new Error('Unknown projection template placeholder: ' + template);
  return result;
}
export function projectionPath(pkg, unit) {
  const template = pkg.manifest.tooling?.projection?.[unit.kind] ?? 'src/{plural}/{id}';
  if (typeof template !== 'string' || !template.includes('{id}')) throw new Error('Projection template requires {id}');
  return resolveTemplate(template, unit);
}
const camel = id => id.replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase());
export function iconAssets(repository, surface) {
  const relative = surface.path;
  const absolute = inside(repository.root, relative);
  if (!existsSync(absolute)) return [];
  // Catalog source is deliberately flat and each asset has a conventional named export.
  if (directories(repository.root, relative).length) throw new Error('Icon catalog must be flat: ' + relative);
  const names = repositoryFileNames(absolute);
  const assets = names.filter(name => /\.ts$/.test(name) && !name.endsWith('.d.ts') && name !== 'index.ts' && !name.startsWith('_'))
    .map(name => name.slice(0, -3));
  if (assets.some(name => !/^[a-z][a-z0-9-]*$/.test(name))) throw new Error('Invalid icon asset filename: ' + relative);
  if (names.includes('index.ts')) throw new Error('Icon catalog barrel must be generated: ' + relative);
  const suffix = repository.packages.find(pkg => pkg.id === 'icons')?.manifest.tooling?.catalog?.symbolSuffix ?? '';
  const identifiers = assets.map(asset => camel(asset) + suffix);
  if (identifiers.some(name => !/^[a-z][a-zA-Z0-9]*$/.test(name))) throw new Error('Invalid icon symbol: ' + relative);
  if (new Set(identifiers).size !== identifiers.length) throw new Error('Icon symbol collision: ' + relative);
  return assets.map((asset, index) => ({ asset, symbol: identifiers[index] }));
}
function repositoryFileNames(absolute) {
  const entries = readdirSync(absolute, { withFileTypes: true });
  if (entries.some(entry => entry.isSymbolicLink())) throw new Error('Symlink in icon catalog: ' + absolute);
  return entries.filter(entry => entry.isFile()).map(entry => entry.name).sort();
}

function output(pkg, unit, kind, asset = 'index') {
  const defaults = {
    js: 'dist/{plural}/{id}/{asset}.js',
    types: 'dist/{plural}/{id}/{asset}.d.ts',
    css: 'dist/{plural}/{id}/style.css'
  };
  const template = pkg.manifest.tooling?.output?.[kind] ?? defaults[kind];
  return resolveTemplate(template, unit, asset);
}

// Every conventional entry is generated from one owner and one surface.
export function entries(repository, { drafts = false } = {}) {
  const results = [];
  const keys = new Set();
  const outputs = new Set();
  for (const unit of repository.units) for (const surface of unit.surfaces) {
    if (!surface.published && !drafts) continue;
    const pkg = repository.packages.find(candidate => candidate.id === surface.package);
    const add = (subpath, type, asset = 'index', source = null, flatAlias = false) => {
      const key = pkg.name + '/' + subpath;
      if (keys.has(key)) throw new Error('Public export collision: ' + key);
      keys.add(key);
      const conditions = pkg.manifest.tooling?.conditions ?? { types: 'types', import: 'js' };
      const target = type === 'css'
        ? './' + output(pkg, unit, 'css')
        : Object.fromEntries(Object.entries(conditions).map(([condition, kind]) => [
          condition, flatAlias
            ? './dist/' + asset + '/index.' + (kind === 'types' ? 'd.ts' : 'js')
            : './' + output(pkg, unit, kind, asset),
        ]));
      for (const relative of new Set(typeof target === 'string' ? [target] : Object.values(target))) {
        inside(repository.root, pkg.path + '/' + relative.slice(2));
        if (!relative.startsWith('./dist/')) throw new Error('Public output must be inside dist: ' + relative);
        const outputKey = pkg.id + '/' + relative;
        if (outputs.has(outputKey)) throw new Error('Public output collision: ' + outputKey);
        outputs.add(outputKey);
      }
      results.push({ package: pkg.id, unit: unit.id, published: surface.published, key: './' + subpath, specifier: key, source, target });
    };
    if (surface.package === 'icons') {
      const assets = iconAssets(repository, surface);
      if (surface.published && !assets.length) throw new Error('Published icon catalog is empty: ' + unit.id);
      if (assets.length) add(unit.unitId, 'js', 'index', surface.path + '/index.ts (generated)');
      for (const { asset } of assets) {
        const source = surface.path + '/' + asset + '.ts';
        add(unit.unitId + '/' + asset, 'js', asset, source);
        if (pkg.manifest.tooling?.catalog?.flatAliases) add(asset, 'js', asset, source, true);
      }
    } else {
      const hasJS = surface.generated === 'tokens' || isFile(repository.root, surface.path + '/index.ts');
      const cssSource = surface.package === 'web' && ['style.css', unit.unitId + '.css'].find(file =>
        surface.generated === 'tokens' || isFile(repository.root, surface.path + '/' + file));
      if (surface.published && !hasJS && !cssSource) throw new Error('Published entrypoint missing: ' + unit.id + '/' + surface.package);
      if (hasJS) add(unit.unitId, 'js', 'index', surface.path + '/index.ts');
      if (cssSource) add('styles/' + unit.unitId + '.css', 'css', 'style', surface.path + '/' + cssSource);
    }
  }
  return results.sort((a, b) => a.specifier.localeCompare(b.specifier));
}

export function exportPlan(repository, packageId, publicEntries = entries(repository)) {
  approvedPackage(packageId);
  const pkg = repository.packages.find(item => item.id === packageId);
  if (!pkg) throw new Error('Package not discovered: ' + packageId);
  const managed = Object.fromEntries(publicEntries.filter(item => item.package === packageId).map(item => [item.key, item.target]));
  // Package root and package metadata are owned by the package shell.
  const old = pkg.manifest.exports ?? {};
  if (typeof old !== 'object' || Array.isArray(old)) throw new Error('Package exports must be an explicit subpath object: ' + packageId);
  if (Object.keys(old).some(key => !key.startsWith('.'))) throw new Error('Package root conditions must be under ".": ' + packageId);
  const shell = Object.fromEntries(Object.entries(old).filter(([key, target]) =>
    ['.', './package.json'].includes(key) || Object.values(typeof target === 'string' ? { target } : target)
      .every(file => typeof file === 'string' && file.startsWith('./dist/') && isFile(repository.root,
        pkg.path + '/src/' + file.slice('./dist/'.length).replace(/\.(?:d\.ts|js)$/, '.ts')))
  ));
  const exports = { ...shell, ...managed };
  const removed = Object.keys(old).filter(key => !Object.hasOwn(exports, key)).sort();
  const modified = Object.keys(managed).filter(key => Object.hasOwn(old, key) && JSON.stringify(old[key]) !== JSON.stringify(managed[key])).sort();
  const added = Object.keys(managed).filter(key => !Object.hasOwn(old, key)).sort();
  return { package: packageId, exports, added, removed, modified };
}

export function documentation(repository, { drafts = false } = {}) {
  return repository.units.filter(unit => unit.docs && (drafts || unit.kind === 'pattern' || unit.surfaces.some(surface => surface.published)))
    .map(unit => ({
      id: unit.id, title: unit.manifest.title ?? unit.unitId,
      route: '/' + plural(unit.kind) + '/' + unit.unitId,
      source: unit.docs,
      surfaces: unit.surfaces.filter(surface => drafts || surface.published).map(surface => surface.package),
      examples: unit.examples.map(example => ({ ...example, adaptations: example.adaptations.filter(adaptation => drafts || adaptation.published) })).filter(example => example.adaptations.length)
    }));
}

export function evidence(repository) {
  return repository.units.map(unit => ({
    id: unit.id, surfaces: unit.surfaces.filter(surface => surface.published).map(surface => surface.package),
    tests: unit.tests,
    hasContract: existsSync(inside(repository.root, unit.path + '/contract')),
    warnings: unit.surfaces.some(surface => surface.published) && !unit.tests.length ? ['Published unit has no discovered executable tests'] : []
  }));
}
