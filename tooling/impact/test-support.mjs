import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentForOwnedPath, componentPorts } from './helpers.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const supportRoot = 'product/_test-support/native-controls/';
const browserSupportKinds = new Map([
  [supportRoot + 'native-control-browser-tests.mjs', 'spec'],
  [supportRoot + 'native-control-browser-fixture.mjs', 'fixture'],
]);

// This is an intentionally bounded evidence relationship, not a generic
// JavaScript import graph. Only the existing browser registration modules
// qualify; adapters, contracts, SSR helpers and unknown files fail closed.
export function resolveBrowserSupportOwners(discovery, filePath, references) {
  const kind = browserSupportKinds.get(filePath);
  if (!kind || !references.length) return null;
  const owners = new Set();
  for (const reference of references) {
    const owned = componentForOwnedPath(discovery, reference);
    if (owned?.area !== 'product') return null;
    const relative = reference.slice(owned.root.length).replace(/^\/+/, '');
    const expected = kind === 'spec'
      ? /^test\/browser\/tests\/(?:[\w-]+\/)*[\w.-]+\.spec\.mjs$/.test(relative)
      : relative === 'test/browser/fixtures.mjs';
    if (!expected || !componentPorts(owned.component).length) return null;
    owners.add(owned.component);
  }
  return [...owners];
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
