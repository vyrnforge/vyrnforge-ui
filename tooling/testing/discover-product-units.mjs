import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  frameworkPortNames,
  publicPackageNames,
  ssrPortNames,
} from '../package-model.mjs';
import { discoverComponentRoots } from '../product/component-paths.mjs';
import { readWorkspaceImportCases, workspaceImportSuite } from './workspace-import-evidence.mjs';

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const frameworkPorts = frameworkPortNames;
const ssrPorts = new Set(ssrPortNames);
const sourceExtensions = ['.ts', '.tsx', '.mts', '.cts'];
const ownedKinds = ['capabilities', 'accessibility', 'foundations'];
const webNonComponentStyleIds = new Set(['tokens', 'foundation', 'reset', 'elemental-primitives', 'native-elements', 'loading']);
const reservedProductRoots = new Set(['components', 'capabilities', 'foundations', 'catalogs', 'patterns']);

function readJson(root, relativePath) { return JSON.parse(readFileSync(path.join(root, relativePath), 'utf8')); }
function existingPath(root, relativePath) { return existsSync(path.join(root, relativePath)); }
function directories(root, relativePath) {
  const absolute = path.join(root, relativePath);
  if (!existsSync(absolute)) return [];
  return readdirSync(absolute, { withFileTypes: true }).filter((entry) => entry.isDirectory() && /^[a-z][a-z0-9-]*$/.test(entry.name)).map((entry) => entry.name).sort();
}
function walkFiles(root, relativePath) {
  const absolute = path.join(root, relativePath);
  if (!existsSync(absolute)) return [];
  const files = [];
  const stack = [absolute];
  while (stack.length) {
    const current = stack.pop();
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const target = path.join(current, entry.name);
      if (entry.isDirectory()) stack.push(target);
      else files.push(path.relative(root, target).replaceAll('\\', '/'));
    }
  }
  return files.sort();
}
function workspacePackages(root) {
  return publicPackageNames.filter((name) => existingPath(root, `packages/${name}/package.json`));
}
function componentIdFromFrameworkExport(exportName) { return /^\.\/([a-z][a-z0-9-]*)$/.exec(exportName)?.[1] ?? null; }
function componentIdFromWebExport(exportName) {
  const componentId = /^\.\/styles\/([a-z][a-z0-9-]*)\.css$/.exec(exportName)?.[1] ?? null;
  return componentId && !webNonComponentStyleIds.has(componentId) ? componentId : null;
}
function componentSourcePath(canonicalRoot, port) {
  return `${canonicalRoot}/${port}/`;
}
function componentFacetPath(canonicalRoot, facet, { file = false } = {}) {
  return `${canonicalRoot}/${file ? facet : `${facet}/`}`;
}
function findExampleManifests(root, canonicalRoot) {
  const examplesRoot = componentFacetPath(canonicalRoot, 'examples');
  return walkFiles(root, examplesRoot).filter((file) => file.endsWith('/example.json'));
}
function frameworkTopLevelModules(root, port) {
  const directory = path.join(root, `packages/${port}/src`);
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === 'components' || entry.name === 'internal' || entry.name.startsWith('_')) return [];
    if (entry.isDirectory()) return [entry.name];
    const extension = sourceExtensions.find((candidate) => entry.name.endsWith(candidate));
    if (!extension || entry.name === `index${extension}` || entry.name.endsWith('.d.ts')) return [];
    return [entry.name.slice(0, -extension.length)];
  }).sort();
}
function publicExportTarget(exportEntry) {
  if (typeof exportEntry === 'string') return exportEntry;
  if (!exportEntry || typeof exportEntry !== 'object') return null;
  for (const key of ['import', 'default', 'types']) if (typeof exportEntry[key] === 'string') return exportEntry[key];
  return Object.values(exportEntry).find((value) => typeof value === 'string') ?? null;
}
function publicUnitForSpecifier(root, specifier, packageManifests, ownedUnits) {
  const explicit = ownedUnits.find((unit) => unit.publicEntrypoints?.includes(specifier));
  if (explicit) return explicit;
  for (const [packageName, manifest] of packageManifests) {
    const publicName = manifest?.name;
    if (!publicName) continue;
    const exportName = specifier === publicName ? '.' : specifier.startsWith(`${publicName}/`) ? `./${specifier.slice(publicName.length + 1)}` : null;
    if (!exportName) continue;
    const target = publicExportTarget(manifest.exports?.[exportName]);
    if (!target) return null;
    const sourceTarget = target.replace(/^\.\//, '').replace(/^dist\//, 'src/');
    const resolved = path.resolve(root, `packages/${packageName}`, sourceTarget);
    return ownedUnits.find((unit) => {
      const unitRoot = path.resolve(root, unit.sourcePath);
      return resolved === unitRoot || resolved.startsWith(`${unitRoot}${path.sep}`);
    }) ?? null;
  }
  return null;
}
function scanUnitDependencies(root, sourcePath, ownedUnits, packageManifests) {
  const dependencyNodes = new Set();
  const sourceFiles = walkFiles(root, sourcePath).filter((file) => sourceExtensions.some((ext) => file.endsWith(ext)));
  for (const file of sourceFiles) {
    const absolute = path.join(root, file);
    const source = readFileSync(absolute, 'utf8');
    const pattern = /(?:from\s+|import\s*)['"]([^'"]+)['"]/g;
    for (const match of source.matchAll(pattern)) {
      const specifier = match[1];
      if (specifier.startsWith('.')) {
        const resolved = path.resolve(path.dirname(absolute), specifier);
        for (const unit of ownedUnits) {
          const unitRoot = path.resolve(root, unit.sourcePath);
          if (resolved === unitRoot || resolved.startsWith(`${unitRoot}${path.sep}`)) dependencyNodes.add(unit.node);
        }
        continue;
      }
      const publicUnit = publicUnitForSpecifier(root, specifier, packageManifests, ownedUnits);
      if (publicUnit) dependencyNodes.add(publicUnit.node);
    }
  }
  return [...dependencyNodes].sort();
}
function discoverLegacyOwnedUnits(root, packageNames, packageManifests) {
  const units = [];
  for (const packageName of packageNames) for (const kind of ownedKinds) for (const id of directories(root, `packages/${packageName}/src/${kind}`)) {
    const sourcePath = `packages/${packageName}/src/${kind}/${id}/`;
    const testPath = `packages/${packageName}/test/${kind}/${id}/`;
    const metadataPath = `packages/${packageName}/changes/${kind}/${id}/`;
    units.push({ node: `unit:${packageName}:${kind}:${id}`, package: packageName, packages: [packageName], kind, id, sourcePath, testPath, metadataPath, evidenceFiles: walkFiles(root, testPath), dependencies: [], publicEntrypoints: [], authoringMode: 'legacy-package' });
  }
  for (const unit of units) {
    const inferred = scanUnitDependencies(root, unit.sourcePath, units.filter((candidate) => candidate.node !== unit.node), packageManifests);
    const metadataFile = `${unit.sourcePath}dependencies.json`;
    const declared = existingPath(root, metadataFile) ? (readJson(root, metadataFile).dependsOn ?? []) : [];
    unit.dependencies = [...new Set([...inferred, ...declared])].sort();
  }
  return units;
}

function discoverCanonicalCapabilities(root, packageNames, packageManifests) {
  if (!packageNames.includes('core')) return [];
  const manifest = packageManifests.get('core');
  const publicName = manifest?.name ?? '@vyrnforge/core';
  return directories(root, 'product/capabilities').flatMap((id) => {
    const sourcePath = `product/capabilities/${id}/core/`;
    if (!existingPath(root, sourcePath.replace(/\/$/, ''))) return [];
    const testPath = `product/capabilities/${id}/test/`;
    const exportName = `./${id}`;
    return [{
      node: `capability:${id}`,
      package: 'core',
      packages: ['core'],
      kind: 'capabilities',
      id,
      sourcePath,
      testPath,
      metadataPath: `product/capabilities/${id}/`,
      evidenceFiles: walkFiles(root, testPath),
      dependencies: [],
      publicEntrypoints: manifest?.exports?.[exportName] ? [`${publicName}/${id}`] : [],
      authoringMode: 'product-unit',
    }];
  });
}

function documentationMode(root) {
  const registryPath = path.join(root, 'documentation/site/registry.json');
  if (!existsSync(registryPath)) return null;
  try {
    return JSON.parse(readFileSync(registryPath, 'utf8')).mode ?? null;
  } catch {
    return null;
  }
}

export function discoverProductUnits(root = repoRoot) {
  const packageNames = workspacePackages(root);
  const packageManifests = new Map(packageNames.map((name) => [name, readJson(root, `packages/${name}/package.json`)]));
  const ownedUnits = [...discoverCanonicalCapabilities(root, packageNames, packageManifests), ...discoverLegacyOwnedUnits(root, packageNames, packageManifests)];
  const frameworkExports = new Map();
  const legacyProductIds = directories(root, 'product').filter((id) => !reservedProductRoots.has(id));
  if (legacyProductIds.length) {
    throw new Error('Retired flat product ownership: ' + legacyProductIds.join(', '));
  }
  const componentRoots = discoverComponentRoots(root);
  const discoveredIds = new Set(componentRoots.keys());
  for (const port of frameworkPorts) {
    const exports = new Set(Object.keys(packageManifests.get(port)?.exports ?? {}).map(componentIdFromFrameworkExport).filter(Boolean));
    frameworkExports.set(port, exports);
    for (const id of exports) {
      if (!componentRoots.has(id) && !(port === 'react' && existingPath(root, `product/patterns/${id}/pattern.json`) && existingPath(root, `product/patterns/${id}/react/index.ts`))) {
        throw new Error(`Public component ${port}/${id} is missing canonical ownership`);
      }
    }
  }
  const workspaceImports = new Map([...ssrPorts].map((port) => {
    const cases = readWorkspaceImportCases(port, root);
    for (const { component } of cases) {
      if (!frameworkExports.get(port)?.has(component) || !componentRoots.has(component)) {
        throw new Error(`Workspace import case has no public component owner: ${port}/${component}`);
      }
      if (existingPath(root, `packages/${port}/test/components/${component}/ssr.test.mjs`)) {
        throw new Error(`Competing workspace import and component SSR evidence: ${port}/${component}`);
      }
    }
    if (cases.length && !existingPath(root, workspaceImportSuite(port))) {
      throw new Error(`Workspace import suite missing: ${workspaceImportSuite(port)}`);
    }
    return [port, new Set(cases.map((entry) => entry.component))];
  }));
  const webExports = new Set(Object.keys(packageManifests.get('web')?.exports ?? {}).map(componentIdFromWebExport).filter(Boolean));
  for (const id of webExports) {
    if (!componentRoots.has(id)) throw new Error(`Public component web/${id} is missing canonical ownership`);
  }
  const components = [...discoveredIds].sort().map((componentId) => {
    const canonicalRoot = componentRoots.get(componentId).root;
    const ports = {};
    if (webExports.has(componentId)) {
      const sourcePath = componentSourcePath(canonicalRoot, 'web');
      const stylePaths = walkFiles(root, sourcePath).filter((file) => file.endsWith('.css'));
      ports.web = { paths: [sourcePath], stylePaths, browser: true, dependencies: scanUnitDependencies(root, sourcePath, ownedUnits, packageManifests) };
    }
    for (const port of frameworkPorts) {
      if (!frameworkExports.get(port)?.has(componentId)) continue;
      const sourcePath = componentSourcePath(canonicalRoot, port);
      ports[port] = { paths: [sourcePath, `packages/${port}/test/components/${componentId}/`], types: `packages/${port}/test/components/${componentId}/api.types.ts`, ...(ssrPorts.has(port) ? (workspaceImports.get(port)?.has(componentId) ? { workspaceImport: workspaceImportSuite(port) } : { ssr: `packages/${port}/test/components/${componentId}/ssr.test.mjs` }) : {}), browser: true, dependencies: scanUnitDependencies(root, sourcePath, ownedUnits, packageManifests) };
    }
    const frameworkPortNamesForComponent = Object.keys(ports).filter((port) => port !== 'web');
    const metadataPath = componentFacetPath(canonicalRoot, 'component.json', { file: true });
    const metadata = existingPath(root, metadataPath) ? readJson(root, metadataPath) : null;
    const docsRoot = componentFacetPath(canonicalRoot, 'docs');
    const documentationCandidates = [`${docsRoot}index.md`, `${docsRoot}index.json`, `${docsRoot}index.html`];
    const documentationSources = documentationCandidates.filter((candidate) => existingPath(root, candidate));
    const examplesRoot = componentFacetPath(canonicalRoot, 'examples');
    const testRoot = componentFacetPath(canonicalRoot, 'test');
    const browserRoot = `${testRoot}browser`;
    const accessibilityPath = componentFacetPath(canonicalRoot, 'accessibility.json', { file: true });
    const changesRoot = componentFacetPath(canonicalRoot, 'changes');
    const conformanceRoot = `${testRoot}conformance`;
    return {
      component: componentId,
      status: 'implemented',
      root: `${canonicalRoot}/`,
      ports,
      metadataPath,
      documentationGroup: metadata?.group ?? metadata?.documentation?.group ?? null,
      documentationSource: documentationSources[0] ?? null,
      documentationSources,
      documentationCandidates,
      documentationPaths: [docsRoot, examplesRoot],
      exampleManifests: findExampleManifests(root, canonicalRoot),
      conformanceTypes: frameworkPortNamesForComponent.length > 1 ? `${conformanceRoot}/public-api.types.ts` : null,
      browser: { fixture: `${browserRoot}/fixtures.mjs`, tests: `${browserRoot}/tests/`, paths: [`${browserRoot}/`, accessibilityPath] },
      accessibilityPath,
      changesPath: changesRoot,
      changeFragments: walkFiles(root, changesRoot).filter((file) => file.endsWith('.md')),
      discovery: { webExport: webExports.has(componentId), frameworkExports: frameworkPortNamesForComponent, componentSlice: true },
    };
  });
  return { packages: packageNames.map((name) => ({ name, manifest: packageManifests.get(name) })), components, ownedUnits, frameworkExports, webExports };
}
function preparationProblems(root, discovery) {
  const mode = documentationMode(root);
  const problems = [];
  for (const port of frameworkPorts) {
    for (const moduleId of frameworkTopLevelModules(root, port)) problems.push(`packages/${port}/src/${moduleId} is an unclassified top-level source module; component implementations belong under ${port === 'angular' ? 'secondary entrypoint roots' : 'src/components/<id>/'} and internal modules belong under src/internal/ or use an _ prefix`);
    if (port !== 'angular') {
      for (const componentId of directories(root, `packages/${port}/src/components`)) if (!discovery.frameworkExports.get(port)?.has(componentId)) problems.push(`packages/${port}/src/components/${componentId}/ exists but @vyrnforge/${port} does not expose ./${componentId}`);
    }
  }
  for (const componentId of directories(root, 'packages/web/src/components')) if (!discovery.webExports.has(componentId)) problems.push(`packages/web/src/components/${componentId}/ exists but @vyrnforge/web does not expose ./styles/${componentId}.css`);
  for (const component of discovery.components) {
    if (!existingPath(root, component.root)) problems.push(`${component.component} is public but missing repository product ownership slice: ${component.root}`);
    if (!existingPath(root, component.metadataPath)) problems.push(`${component.component} is public but missing component-owned metadata: ${component.metadataPath}`);
    else if (!component.documentationGroup) problems.push(`${component.component} component metadata must declare documentation.group`);
    const sources = component.documentationSources;
    if (mode === 'native-html-first-reset') {
      if (sources.length) problems.push(`${component.component} retains component documentation during native-html-first-reset: ${sources.join(', ')}`);
    } else if (mode === 'native-html-first') {
      const legacySources = sources.filter((source) => !source.endsWith('/index.md'));
      if (legacySources.length) problems.push(`${component.component} retains unsupported legacy component documentation during native-html-first: ${legacySources.join(', ')}`);
    } else if (!sources.length) {
      problems.push(`${component.component} is public but missing component documentation: expected ${component.documentationCandidates.join(' or ')}`);
    }
    if (sources.length > 1) problems.push(`${component.component} has competing primary component documentation sources: ${sources.join(', ')}`);
    if (component.exampleManifests.length === 0) problems.push(`${component.component} is public but has no executable example.json under its product-owned examples facet`);
    for (const [port, config] of Object.entries(component.ports)) {
      const sourcePath = config.paths[0];
      if (!existingPath(root, sourcePath.replace(/\/$/, ''))) problems.push(`${component.component}/${port} public surface is missing authoring source: ${sourcePath}`);
      if (config.types && !existingPath(root, config.types)) problems.push(`${component.component}/${port} is public but missing package-local type evidence: ${config.types}`);
      if (config.ssr && !existingPath(root, config.ssr)) problems.push(`${component.component}/${port} is public but missing package-local SSR evidence: ${config.ssr}`);
    }
    if (component.conformanceTypes && !existingPath(root, component.conformanceTypes)) problems.push(`${component.component} has multiple framework ports but is missing cross-port type conformance: ${component.conformanceTypes}`);
    for (const browserPath of [component.browser.fixture, component.browser.tests]) if (!existingPath(root, browserPath.replace(/\/$/, ''))) problems.push(`${component.component} is public but missing shared browser evidence preparation: ${browserPath}`);
  }
  for (const unit of discovery.ownedUnits) {
    if (!existingPath(root, unit.testPath.replace(/\/$/, '')) || unit.evidenceFiles.length === 0) problems.push(`${unit.node} is a scoped product unit but has no mirrored evidence under ${unit.testPath}`);
    for (const dependency of unit.dependencies) if (!discovery.ownedUnits.some((candidate) => candidate.node === dependency)) problems.push(`${unit.node} declares unknown dependency ${dependency}`);
  }
  return problems;
}
export function productPreparationProblems(root = repoRoot) {
  return preparationProblems(root, discoverProductUnits(root));
}

export function assertProductPreparation(root = repoRoot) {
  const discovery = discoverProductUnits(root);
  const problems = preparationProblems(root, discovery);
  if (problems.length) throw new Error(`Product-unit preparation failed:\n- ${problems.join('\n- ')}`);
  return discovery;
}
