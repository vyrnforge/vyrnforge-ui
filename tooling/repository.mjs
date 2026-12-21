import { approvedPackage, assertPackage, packageIds, surfacePolicy, unitKinds as kinds, validateManifest, dependencyFields, packageIdFromSpecifier } from './policy.mjs';
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const defaultRoot = fileURLToPath(new URL('../', import.meta.url));
export const slash = value => value.split(path.sep).join('/');
const idPattern = /^[a-z][a-z0-9-]*$/;
export function id(value, label = 'ID') {
  if (typeof value !== 'string' || !idPattern.test(value)) throw new Error('Invalid ' + label + ': ' + value);
  return value;
}

export function inside(root, relative) {
  if (typeof relative !== 'string' || !relative || path.isAbsolute(relative) || relative.includes('\\') ||
      relative.includes(':') || relative.split('/').some(part => !part || part === '.' || part === '..')) {
    throw new Error('Invalid repository-relative path: ' + relative);
  }
  const absolute = path.resolve(root, relative);
  // Reject symlink traversal, including existing target files.
  let current = path.resolve(root);
  for (const part of relative.split('/')) {
    current = path.join(current, part);
    try {
      if (lstatSync(current).isSymbolicLink()) throw new Error('Symlink not allowed: ' + relative);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return absolute;
}

export function json(root, relative) {
  return JSON.parse(readFileSync(inside(root, relative), 'utf8'));
}

export function directories(root, relative) {
  const absolute = inside(root, relative);
  if (!existsSync(absolute)) return [];
  const entries = readdirSync(absolute, { withFileTypes: true });
  if (entries.some(entry => entry.isSymbolicLink() && !['node_modules','dist'].includes(entry.name))) throw new Error('Symlink in ownership directory: ' + relative);
  return entries
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name).sort();
}

export function files(root, relative) {
  const absolute = inside(root, relative);
  if (!existsSync(absolute)) return [];
  const result = [];
  function visit(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const absolutePath = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) { if (['node_modules','dist'].includes(entry.name)) continue; throw new Error('Symlink in owned source: ' + absolutePath); }
      if (entry.isDirectory()) {
        if (!['node_modules', 'dist', '.git', '.tooling', '.nx', 'coverage'].includes(entry.name)) visit(absolutePath);
      } else if (entry.isFile()) result.push(slash(path.relative(root, absolutePath)));
    }
  }
  visit(absolute);
  return result.sort();
}

function readUnits(root) {
  const units = [];
  const keys = new Set();
  for (const [folder, definition] of Object.entries(kinds)) {
    function visit(relative, family) {
      const familyPath = relative + '/family.json';
      if (existsSync(inside(root, familyPath))) {
        const data = json(root, familyPath);
        if (family || folder !== 'components' || data.schemaVersion !== 1 ||
            id(data.id) !== relative.split('/').at(-1) || typeof data.name !== 'string' || !data.name.trim() ||
            !id(data.defaultComponent, 'family default component') ||
            existsSync(inside(root, relative + '/' + definition.file))) throw new Error('Invalid family: ' + relative);
        family = { ...data, path: relative };
      }
      const manifestPath = relative + '/' + definition.file;
      for (const candidate of ['component.json','pattern.json','unit.json']) {
        if (candidate !== definition.file && existsSync(inside(root, relative + '/' + candidate))) throw new Error('Wrong product manifest type: ' + relative);
      }
      if (existsSync(inside(root, manifestPath))) {
        const manifest = json(root, manifestPath);
        validateManifest(manifest, definition.kind);
        const unitId = id(manifest.id, 'unit ID');
        if (unitId !== relative.split('/').at(-1)) throw new Error('Unit ID must match its directory: ' + relative);
        const key = definition.kind + ':' + unitId;
        if (keys.has(key)) throw new Error('Duplicate product unit: ' + key);
        keys.add(key);
        units.push({ id: key, unitId, kind: definition.kind, path: relative, manifest, ...(family && { family }) });
        // A unit is an ownership boundary, not another grouping directory.
        for (const file of files(root, relative)) {
          if (file !== manifestPath && Object.values(kinds).some(type => file.endsWith('/' + type.file))) {
            throw new Error('Nested product owner: ' + file);
          }
        }
        return;
      }
      for (const child of directories(root, relative)) {
        if (packageIds.includes(child) || ['contract','docs','examples','test'].includes(child)) {
          throw new Error('Missing product manifest at ' + relative);
        }
        if (family?.path === relative && ['shared', 'studio'].includes(child)) {
          if (files(root, relative + '/' + child).some(file => /\/(component|unit|pattern|family)\.json$/.test(file))) {
            throw new Error('Nested owner in family internals: ' + relative);
          }
          continue;
        }
        visit(relative + '/' + child, family);
      }
      if (family?.path === relative && family.defaultComponent &&
          !units.some(unit => unit.family === family && unit.unitId === family.defaultComponent)) {
        throw new Error('Unknown family default: ' + relative);
      }
    }
    visit('product/' + folder);
  }
  return units.sort((a, b) => a.id.localeCompare(b.id));
}

// Only component-local runtime helpers and the current port cross this boundary.
export function familySources(root, unit, port) {
  if (!unit.family) return [];
  // A port can use family hooks directly without an owner-local shared directory.
  if (!existsSync(inside(root, unit.path + '/shared'))) {
    const importsFamily = files(root, unit.path + '/' + port).some(file =>
      /\.tsx?$/.test(file) && readFileSync(inside(root, file), 'utf8').includes('../../shared/'));
    if (!importsFamily) return [];
  }
  const folders = port === 'web' ? ['web', 'tokens'] : ['contracts', 'behaviors', port];
  const directories = folders.map(folder => unit.family.path + '/shared/' + folder);
  if (port !== 'web') directories.push(unit.path + '/shared');
  return directories.flatMap(folder => files(root, folder))
    .filter(file => !/\.(test|spec)\./.test(file) && (port === 'web' ? file.endsWith('.css') : /\.tsx?$/.test(file)));
}

export function discover(root = defaultRoot) {
  root = path.resolve(root);
  const packages = directories(root, 'packages').flatMap(folder => {
    const relative = 'packages/' + folder;
    if (!existsSync(inside(root, relative + '/package.json'))) throw new Error('Package manifest missing: ' + relative);
    approvedPackage(folder);
    id(folder, 'package folder');
    const manifest = json(root, relative + '/package.json');
    if (typeof manifest.name !== 'string' || !manifest.name) throw new Error('Package name missing: ' + relative);
    const projectPath = relative + '/project.json';
    const project = existsSync(inside(root, projectPath)) ? json(root, projectPath).name : manifest.name;
    if (typeof project !== 'string' || !project) throw new Error('Invalid Nx project name: ' + relative);
    const pkg = { id: folder, name: manifest.name, path: relative, project, manifest };
    assertPackage(pkg);
    return [pkg];
  });
  if (!packages.length) throw new Error('No packages found under packages/');
  for (const pkg of packages) for (const field of dependencyFields) for (const dependency of Object.keys(pkg.manifest[field] ?? {})) {
    const target = packageIdFromSpecifier(dependency);
    if (target && !packages.some(item => item.id === target)) throw new Error('Declared internal package missing: ' + dependency);
  }
  if (new Set(packages.map(pkg => pkg.name)).size !== packages.length) throw new Error('Duplicate package name');
  if (new Set(packages.map(pkg => pkg.project)).size !== packages.length) throw new Error('Duplicate package project');
  const apps = directories(root, 'apps').flatMap(folder => {
    const relative = 'apps/' + folder;
    const projectPath = relative + '/project.json';
    const manifestPath = relative + '/package.json';
    const nx = existsSync(inside(root, projectPath)) ? json(root, projectPath) : null;
    const project = nx?.name ?? (existsSync(inside(root, manifestPath)) ? json(root, manifestPath).name : null);
    if (project === null) return [];
    if (typeof project !== 'string' || !project) throw new Error('Invalid application project: ' + relative);
    const uses = nx?.implicitDependencies?.map(packageIdFromSpecifier).filter(Boolean);
    return [{ id: folder, path: relative, project, ...(uses?.length ? { uses } : {}) }];
  });
  if (new Set([...packages, ...apps].map(item => item.project)).size !== packages.length + apps.length) throw new Error('Duplicate Nx project');
  const units = readUnits(root);
  for (const unit of units) {
    const children = new Set(directories(root, unit.path));
    const actual = packageIds.filter(port => children.has(port));
    // Canonical design tokens have an intentional generator-backed Web surface.
    const tokenSource = unit.id === 'foundation:design-tokens' &&
      existsSync(inside(root, unit.path + '/tokens.json'));
    if (tokenSource && !actual.includes('web')) actual.push('web');
    for (const port of actual) {
      if (!surfacePolicy[unit.kind].includes(port)) throw new Error('Forbidden product surface: ' + unit.id + '/' + port);
      if (!packages.some(pkg => pkg.id === port)) throw new Error('Missing distribution package: ' + port);
    }
    for (const port of unit.manifest.publish ?? []) if (!actual.includes(port)) throw new Error('Published surface missing: ' + unit.id + '/' + port);
    unit.surfaces = actual.sort().map(port => ({
      package: port,
      path: unit.path + '/' + port,
      published: (unit.manifest.publish ?? []).includes(port),
      ...(tokenSource && port === 'web' ? { generated: 'tokens' } : {})
    }));
    unit.docs = existsSync(inside(root, unit.path + '/docs/index.md')) ? unit.path + '/docs/index.md' : null;
    unit.tests = files(root, unit.path + '/test').filter(file => /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(file));
    unit.examples = directories(root, unit.path + '/examples').flatMap(name => {
      const location = unit.path + '/examples/' + name;
      if (!existsSync(inside(root, location + '/example.json'))) return [];
      const data = json(root, location + '/example.json');
      if (![name, unit.unitId + '/' + name].includes(data.id) || typeof data.title !== 'string' || !data.title.trim() || !data.frameworks || typeof data.frameworks !== 'object' || Array.isArray(data.frameworks)) {
        throw new Error('Invalid example manifest: ' + location);
      }
      const adaptations = Object.entries(data.frameworks).map(([framework, adaptation]) => {
        const port = framework === 'native-web' ? 'web' : framework;
        const source = typeof adaptation === 'string' ? adaptation : adaptation?.source;
        if (!packageIds.includes(port) || typeof source !== 'string' || !existsSync(inside(root, location + '/' + source)) || !lstatSync(inside(root, location + '/' + source)).isFile()) {
          throw new Error('Invalid example adaptation: ' + location + '/' + port);
        }
        // A published Web stylesheet may be used by an explicitly reviewed
        // documentation recipe without inventing a framework API. An existing
        // unpublished runtime surface is still a draft and cannot use this route.
        const webCssRecipe = adaptation?.webCssRecipe === true;
        if (webCssRecipe && (unit.kind !== 'component' || port === 'web' || actual.includes(port) ||
            !unit.manifest.publish?.includes('web') || !unit.docs ||
            !['style.css', unit.unitId + '.css'].some(file => existsSync(inside(root, unit.path + '/web/' + file))))) {
          throw new Error('Invalid Web CSS-only example recipe: ' + location + '/' + port);
        }
        return {
          port, source: location + '/' + source,
          language: adaptation?.language ?? path.extname(source).slice(1),
          published: webCssRecipe || (unit.manifest.publish ?? []).includes(port) || (unit.kind === 'pattern' && !actual.length && Boolean(unit.docs)),
          ...(webCssRecipe ? { webCssRecipe: true } : {}),
        };
      });
      if (!adaptations.length) throw new Error('Example has no adaptations: ' + location);
      return [{
        id: name, title: data.title, description: data.description,
        documentationSection: data.documentationSection,
        adaptations,
      }];
    });
  }
  const ids = new Set(units.map(unit => unit.id));
  for (const unit of units) for (const dependency of unit.manifest.dependsOn ?? []) {
    if (!ids.has(dependency) || dependency === unit.id) throw new Error('Unknown or self product relationship: ' + unit.id + ' -> ' + dependency);
  }
  return { root, packages, apps, units };
}
