import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentForOwnedPath, componentPorts } from './helpers.mjs';
import { browserSpecPort } from '../testing/browser-spec-scope.mjs';
import { ssrPortNames } from '../package-model.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const supportRoot = 'product/_test-support/native-controls/';
const browserSupportKinds = new Map([
  [supportRoot + 'native-control-browser-tests.mjs', 'spec'],
  [supportRoot + 'native-control-browser-fixture.mjs', 'fixture'],
  ['product/_test-support/browser-css/anchor-placement-evidence.mjs', 'spec'],
  ['product/_test-support/browser-css/medium-inline-inset-evidence.mjs', 'spec'],
]);

// This is an intentionally bounded evidence relationship, not a generic
// JavaScript import graph. Only the existing browser registration modules
// qualify here; adapters, shared browser/SSR contracts and unknown files fail closed.
export function resolveBrowserSupportOwners(discovery, filePath, references) {
  const kind = browserSupportKinds.get(filePath);
  if (!kind || !references.length) return null;
  const owners = new Map();
  for (const reference of references) {
    const owned = componentForOwnedPath(discovery, reference);
    if (owned?.area !== 'product') return null;
    const relative = reference.slice(owned.root.length).replace(/^\/+/, '');
    const expected = kind === 'spec'
      ? /^test\/browser\/tests\/(?:[\w-]+\/)*[\w.-]+\.spec\.mjs$/.test(relative)
      : relative === 'test/browser/fixtures.mjs';
    if (!expected || !componentPorts(owned.component).length) return null;
    const allPorts = componentPorts(owned.component);
    const explicit = kind === 'spec' ? browserSpecPort(reference) : null;
    if (explicit && !allPorts.includes(explicit)) return null;
    const ports = owners.get(owned.component) ?? new Set();
    for (const port of explicit ? [explicit] : allPorts) ports.add(port);
    owners.set(owned.component, ports);
  }
  return [...owners].map(([component, ports]) => ({ component, ports: [...ports].sort() }));
}

export function findBrowserSupportOwners(discovery, filePath) {
  if (!browserSupportKinds.has(filePath) || !existsSync(path.join(root, filePath))) return null;
  let references;
  try {
    // Include working-tree and untracked source references for local plans.
    // Unexpected consumers, no consumers and failed discovery all broaden.
    references = execFileSync('git', [
      'grep', '-z', '-l', '-F', '--untracked', '-e', path.basename(filePath, '.mjs'), '--',
      '*.mjs', '*.cjs', '*.js', '*.jsx', '*.ts', '*.tsx', '*.mts', '*.cts',
      '*.vue', '*.html', '*.json', '*.yml', '*.yaml',
    ], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
      .split('\0')
      .filter((reference) => reference && reference !== 'tooling/impact/test-support.mjs'
        && reference !== 'tooling/impact/plan.test.mjs');
  } catch {
    return null;
  }
  return resolveBrowserSupportOwners(discovery, filePath, references);
}

// Only owner-local, distinctly named SSR contracts with a complete, direct
// consumer set qualify. A mixed/unknown/absent reference never narrows.
export function resolveOwnerSsrPackages(discovery, filePath, references) {
  const owned = componentForOwnedPath(discovery, filePath);
  if (owned?.area !== 'product' || filePath !== owned.root + 'test/ssr/' + owned.component.component + '-ssr-contract.mjs') return null;
  const expected = new Map(ssrPortNames.flatMap((port) => {
    const witness = owned.component.ports[port]?.ssr;
    return witness ? [[witness, port]] : [];
  }));
  const actual = new Set(references);
  if (!expected.size || actual.size !== expected.size || [...actual].some((file) => !expected.has(file))) return null;
  return [...expected.values()].sort();
}

export function findOwnerSsrPackages(discovery, filePath, { repositoryRoot = root } = {}) {
  if (!/\/test\/ssr\/[\w-]+-ssr-contract\.mjs$/.test(filePath) || !existsSync(path.join(repositoryRoot, filePath))) return null;
  let references;
  try {
    // Search all textual tracked and untracked files, including configuration.
    // A non-test reference is conservative evidence against narrowing.
    references = execFileSync('git', [
      'grep', '-I', '-z', '-l', '-F', '--untracked', '-e', path.basename(filePath, '.mjs'),
    ], { cwd: repositoryRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
      .split('\0')
      .filter((reference) => reference && reference !== 'tooling/impact/plan.test.mjs');
    const packages = resolveOwnerSsrPackages(discovery, filePath, references);
    if (!packages) return null;
    // Only the existing conventional, single-line static import qualifies.
    // Other import forms or unresolved references retain generic assurance.
    for (const reference of references) {
      const specifier = path.posix.relative(path.posix.dirname(reference), filePath);
      const source = readFileSync(path.join(repositoryRoot, reference), 'utf8');
      const imports = [...source.matchAll(/^[ \t]*import[ \t]+[^\r\n;]+[ \t]+from[ \t]+(['"])([^'"\r\n]+)\1[ \t]*;?[ \t]*$/gm)];
      if (!imports.some((match) => match[2] === specifier)) return null;
    }
    return packages;
  } catch {
    return null;
  }
}

// The native SSR registrar and its markup oracle have a bounded, independent
// evidence closure. The browser registrar, fixture, adapters and mixed native
// contracts are deliberately not included.
const nativeSsrRegistrar = supportRoot + 'native-control-ssr.mjs';
const nativeSsrOracle = supportRoot + 'native-control-ssr-markup.mjs';
const nativeSsrOracleTest = supportRoot + 'native-control-ssr-markup.test.mjs';
const nativeSsrOwners = ['checkbox', 'file-input', 'link', 'native-select', 'radio', 'slider', 'switch', 'toggle-button'];
const nativeSsrPaths = new Set([nativeSsrRegistrar, nativeSsrOracle, nativeSsrOracleTest]);

function staticConsumerPaths(filePath, expected, repositoryRoot) {
  // Search the literal stem as well as extension-qualified references, while
  // distinguishing the registrar from the similarly named markup oracle.
  const stem = path.basename(filePath, '.mjs').replace(/[.*+?^$()|[\]{}\\]/g, '\\export function isolatedSsrProjects(discovery, paths) {');
  const references = execFileSync('git', [
    'grep', '-I', '-E', '-z', '-l', '--untracked', '-e', stem + '([^[:alnum:]_-]|$)',
  ], { cwd: repositoryRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    .split('\0')
    .filter((reference) => reference && reference !== 'tooling/impact/test-support.mjs'
      && reference !== 'tooling/impact/plan.test.mjs');
  if (references.length !== expected.size || references.some((reference) => !expected.has(reference))) return false;
  for (const reference of references) {
    const relative = path.posix.relative(path.posix.dirname(reference), filePath);
    const specifier = relative.startsWith('.') ? relative : './' + relative;
    const source = readFileSync(path.join(repositoryRoot, reference), 'utf8');
    const imports = [...source.matchAll(/^[ \t]*import[ \t]+[^\r\n;]+[ \t]+from[ \t]+(['"])([^'"\r\n]+)\1[ \t]*;?[ \t]*$/gm)];
    if (!imports.some((match) => match[2] === specifier)) return false;
  }
  return true;
}

export function findNativeSsrPackages(discovery, filePath, { repositoryRoot = root } = {}) {
  if (!nativeSsrPaths.has(filePath)) return null;
  try {
    if ([...nativeSsrPaths].some((file) => !existsSync(path.join(repositoryRoot, file)))) return null;
    const expected = new Map();
    for (const id of nativeSsrOwners) {
      const component = discovery.components.find((candidate) => candidate.component === id);
      for (const port of ssrPortNames) {
        const witness = component?.ports[port]?.ssr;
        if (!witness || expected.has(witness)) return null;
        expected.set(witness, port);
      }
    }
    if (!staticConsumerPaths(nativeSsrRegistrar, expected, repositoryRoot)) return null;
    if (!staticConsumerPaths(nativeSsrOracle, new Set([nativeSsrRegistrar, nativeSsrOracleTest]), repositoryRoot)) return null;
    // The oracle self-test is executable product conformance evidence, not
    // a reusable module. Do not narrow if another source consumes it.
    try {
      const references = execFileSync('git', [
        'grep', '-I', '-z', '-l', '-F', '--untracked', '-e', path.basename(nativeSsrOracleTest, '.mjs'),
      ], { cwd: repositoryRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
        .split('\0').filter((reference) => reference && reference !== 'tooling/impact/test-support.mjs'
          && reference !== 'tooling/impact/plan.test.mjs');
      if (references.length) return null;
    } catch (error) {
      if (error.status !== 1) return null;
    }
    return [...new Set(expected.values())].sort();
  } catch {
    return null;
  }
}

export function isolatedSsrProjects(discovery, paths) {
  if (!paths.some((filePath) => nativeSsrPaths.has(filePath) || /\/test\/ssr\/[\w-]+-ssr-contract\.mjs$/.test(filePath))) return null;
  const packages = new Set();
  let hasHelper = false;
  for (const filePath of paths) {
    const owners = findNativeSsrPackages(discovery, filePath) ?? findOwnerSsrPackages(discovery, filePath);
    if (owners) {
      hasHelper = true;
      for (const port of owners) packages.add(port);
      continue;
    }
    // Package-local evidence is declared explicitly by the graph; its path
    // need not be part of the port's runtime authoring/legacy roots.
    const ports = ssrPortNames.filter((port) => discovery.components.some((component) => component.ports[port]?.ssr === filePath));
    if (ports.length !== 1 || !existsSync(path.join(root, filePath))) return null;
    packages.add(ports[0]);
  }
  // Preserve ordinary package-local selection when no shared helper changed.
  return hasHelper ? [...packages].sort() : null;
}
