import { existsSync, mkdirSync, cpSync, rmSync, lstatSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { inside, id, json } from './repository.mjs';
import { createAnalyzers, familySources } from './imports.mjs';

import { entries, exportPlan, iconAssets, projectionPath } from './product.mjs';
import { renderTokens } from './tokens.mjs';

function overlaps(a, b) { return a === b || a.startsWith(b + '/') || b.startsWith(a + '/'); }

export function projection(repository, packageId, { drafts = false } = {}) {
  id(packageId, 'package ID');
  const pkg = repository.packages.find(candidate => candidate.id === packageId);
  if (!pkg) throw new Error('Unknown package: ' + packageId);
  entries(repository, { drafts });
  const plan = repository.units.flatMap(unit => unit.surfaces.filter(surface => surface.package === packageId && (surface.published || drafts)).map(surface => ({
    unit: unit.id, source: surface.path, destination: projectionPath(pkg, unit), published: surface.published,
    ...(surface.generated ? { generated: surface.generated } : {})
  })));
  for (const [index, item] of plan.entries()) {
    inside(repository.root, pkg.path + '/' + item.destination);
    if (plan.slice(0, index).some(other => overlaps(other.destination, item.destination))) throw new Error('Projection collision: ' + item.destination);
  }
  return { package: pkg, surfaces: plan };
}

const ignored = new Set(['node_modules', 'dist', '.git', '.tooling', '.nx', 'coverage']);
export function stage(repository, packageId, options = {}) {
  const plan = projection(repository, packageId, options);
  const publicExports = exportPlan(repository, packageId).exports;
  const target = options.destination ?? '.tooling/stage/' + packageId;
  const absolute = inside(repository.root, target);
  if (existsSync(absolute)) throw new Error('Stage already exists; clean it explicitly: ' + target);
  mkdirSync(path.dirname(absolute), { recursive: true });
  const sourceRoot = inside(repository.root, plan.package.path);
  const analyzer = createAnalyzers(repository.root);
  const stagedSources = new Map();
  function copy(source, target, exclusions = []) {
    cpSync(source, target, {
      recursive: true, errorOnExist: true, force: false,
      filter: source => {
        if (ignored.has(path.basename(source)) || exclusions.includes(path.basename(source))) return false;
        if (lstatSync(source).isSymbolicLink()) throw new Error('Symlink not allowed in package projection: ' + source);
        return true;
      }
    });
  }
  try {
    copy(sourceRoot, absolute);
    for (const item of plan.surfaces) {
      const dest = inside(repository.root, target + '/' + item.destination);
      if (existsSync(dest)) throw new Error('Package shell conflicts with product source: ' + item.destination);
      mkdirSync(path.dirname(dest), { recursive: true });
      const unit = repository.units.find(unit => unit.id === item.unit);
      const privateFiles = familySources(repository.root, unit, packageId, analyzer);
      if (item.generated === 'tokens') {
        if (existsSync(inside(repository.root, item.source))) copy(inside(repository.root, item.source), dest);
        else mkdirSync(dest, { recursive: true });
        const generated = renderTokens(json(repository.root, unit.path + '/tokens.json'));
        for (const [filename, content] of Object.entries({ 'style.css': generated['tokens.css'], 'tokens.ts': generated['tokens.ts'], 'index.ts': "export * from './tokens.js';\n" })) {
          const target = path.join(dest, filename);
          if (existsSync(target)) throw new Error('Generated token output collides with authored source: ' + filename);
          writeFileSync(target, content);
        }
      } else if (privateFiles.length) {
        // Keep source-relative paths and a single context identity per family.
        // Angular compiles each secondary entrypoint in its own source root.
        const base = packageId === 'angular' ? dest : path.join(absolute, 'src');
        const familyRoot = path.join(base, '_families', unit.family.id);
        const runtime = path.join(familyRoot, item.source.slice(unit.family.path.length + 1));
        mkdirSync(dest, { recursive: true });
        copy(inside(repository.root, item.source), runtime, ['docs', 'examples', 'test']);
        for (const file of privateFiles) {
          const target = path.join(familyRoot, file.slice(unit.family.path.length + 1));
          if (stagedSources.get(target) === file) continue;
          if (existsSync(target)) throw new Error('Family projection collision: ' + file);
          copy(inside(repository.root, file), target);
          stagedSources.set(target, file);
        }
        const relative = './' + path.relative(dest, runtime).split(path.sep).join('/');
        for (const name of readdirSync(runtime)) {
          if (name.endsWith('.css')) writeFileSync(path.join(dest, name), "@import '" + relative + "/" + name + "';\n");
          if (name === 'index.ts') writeFileSync(path.join(dest, name), "export * from '" + relative + "/index.js';\n");
        }
      } else {
        copy(inside(repository.root, item.source), dest, ['docs', 'examples', 'test']);
        const shared = inside(repository.root, unit.path + '/shared');
        if (!unit.family && existsSync(shared)) {
          for (const file of readdirSync(shared, { withFileTypes: true })) {
            if (!file.isFile() || !/^[a-z][a-z0-9-]*\.ts$/.test(file.name) || file.name === 'index.ts') {
              throw new Error('Invalid owner-local shared module: ' + unit.id + '/' + file.name);
            }
            copy(path.join(shared, file.name), path.join(dest, file.name));
          }
        }
        if (packageId === 'icons') {
          const assets = iconAssets(repository, { path: item.source });
          writeFileSync(path.join(dest, 'index.ts'), assets.map(({ asset, symbol }) => "export { " + symbol + " } from './" + asset + ".js';").join('\n') + '\n', { flag: 'wx' });
          if (plan.package.manifest.tooling?.catalog?.flatAliases) {
            for (const { asset, symbol } of assets) {
              const alias = path.join(absolute, 'src', asset);
              mkdirSync(alias);
              const module = path.relative(alias, path.join(dest, asset + '.js')).split(path.sep).join('/');
              writeFileSync(path.join(alias, 'index.ts'), "export { " + symbol + " } from '" + module + "';\n");
            }
          }
        }
      }
    }
    // Staged public manifest excludes drafts even in development stage.
    const manifestPath = path.join(absolute, 'package.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    manifest.exports = publicExports;
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  } catch (error) {
    rmSync(absolute, { recursive: true, force: true });
    throw error;
  }
  return target;
}

export function cleanStage(repository, packageId) {
  id(packageId, 'package ID');
  const target = inside(repository.root, '.tooling/stage/' + packageId);
  rmSync(target, { recursive: true, force: true });
}

// Validate actual package export targets after native compilation; patterns
// are rejected unless checked by a native packaging tool (e.g. publint).
export function verifyExports(repository, packageId) {
  const pkg = repository.packages.find(candidate => candidate.id === packageId);
  if (!pkg) throw new Error('Unknown package: ' + packageId);
  let count = 0;
  function inspect(value) {
    if (value === null) return;
    if (typeof value === 'string') {
      if (!value.startsWith('./') || value.includes('*')) throw new Error('Unsupported export target: ' + value);
      const target = inside(repository.root, pkg.path + '/' + value.slice(2));
      if (!existsSync(target) || !lstatSync(target).isFile()) throw new Error('Missing built export: ' + value);
      count++;
      return;
    }
    if (!value || typeof value !== 'object') throw new Error('Invalid export target');
    for (const child of Object.values(value)) inspect(child);
  }
  const proposal = exportPlan(repository, packageId);
  if (proposal.added.length || proposal.removed.length || proposal.modified.length) throw new Error('Public exports are stale: run exports then sync-exports for ' + packageId);
  inspect(pkg.manifest.exports ?? {});
  return count;
}

export function syncExports(repository, packageId, { allowBreaking = false } = {}) {
  const proposal = exportPlan(repository, packageId);
  if (!allowBreaking && (proposal.removed.length || proposal.modified.length)) {
    throw new Error('Existing public exports would change or be removed; review export plan and explicitly allow breaking changes');
  }
  const pkg = repository.packages.find(item => item.id === packageId);
  const file = inside(repository.root, pkg.path + '/package.json');
  const manifest = json(repository.root, pkg.path + '/package.json');
  if (JSON.stringify(manifest) !== JSON.stringify(pkg.manifest)) throw new Error('Package manifest changed after discovery: ' + packageId);
  writeFileSync(file, JSON.stringify({ ...manifest, exports: proposal.exports }, null, 2) + '\n');
  return proposal;
}
