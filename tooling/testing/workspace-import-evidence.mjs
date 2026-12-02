import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ssrPortNames } from '../package-model.mjs';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));

export function workspaceImportSuite(port) {
  return 'packages/' + port + '/test/workspace-import.test.mjs';
}

export function readWorkspaceImportCases(port, root = repoRoot) {
  if (!ssrPortNames.includes(port)) throw new Error('Unsupported workspace import port: ' + port);
  const file = 'packages/' + port + '/test/workspace-import-cases.json';
  if (!existsSync(path.join(root, file))) return [];
  const cases = JSON.parse(readFileSync(path.join(root, file), 'utf8'));
  if (!Array.isArray(cases) || !cases.length) throw new Error('Empty or invalid workspace import cases: ' + file);
  const seen = new Set();
  for (const entry of cases) {
    if (!entry || typeof entry !== 'object' ||
        Object.keys(entry).some((key) => !['component', 'export', 'type'].includes(key)) ||
        typeof entry.component !== 'string' || !/^[a-z][a-z0-9-]*$/.test(entry.component) ||
        ('export' in entry && (typeof entry.export !== 'string' || !/^[A-Za-z_$][\w$]*$/.test(entry.export))) ||
        ('type' in entry && (!entry.export || !['function', 'object'].includes(entry.type))) ||
        seen.has(entry.component)) {
      throw new Error('Invalid or duplicate workspace import case in ' + file + ': ' + JSON.stringify(entry));
    }
    seen.add(entry.component);
  }
  return cases;
}

export function assertWorkspaceImport(api, entry) {
  if (!entry.export) {
    assert.ok(Object.keys(api).length > 0, 'Public module must have runtime exports: ' + entry.component);
  } else if (entry.type) {
    assert.equal(typeof api[entry.export], entry.type, entry.export);
  } else {
    assert.ok(api[entry.export], 'Missing public export: ' + entry.export);
  }
}
