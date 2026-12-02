import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentForOwnedPath, componentPorts } from './helpers.mjs';
import { browserSpecPort } from '../testing/browser-spec-scope.mjs';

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
// qualify; adapters, contracts, SSR helpers and unknown files fail closed.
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
