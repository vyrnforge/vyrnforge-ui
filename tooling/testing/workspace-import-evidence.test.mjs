import { test } from 'vitest';
import assert from 'node:assert/strict';
import { assertWorkspaceImport, readWorkspaceImportCases } from './workspace-import-evidence.mjs';
import { ssrPortNames } from '../package-model.mjs';

test('all grouped imports name their intended public export, not just a nonempty module', () => {
  for (const port of ssrPortNames) {
    const cases = readWorkspaceImportCases(port);
    for (const entry of cases) assert.match(entry.export, /^[A-Za-z_$][\w$]*$/);
  }
});

test('workspace import oracle rejects unrelated, inherited, absent, null and wrong-shaped exports', () => {
  const entry = { component: 'example', export: 'ExampleRoot', type: 'object' };
  assert.doesNotThrow(() => assertWorkspaceImport({ ExampleRoot: {} }, entry));
  assert.throws(() => assertWorkspaceImport({ Other: {} }, entry), /Missing public export/);
  assert.throws(() => assertWorkspaceImport(Object.create({ ExampleRoot: {} }), entry), /Missing public export/);
  assert.throws(() => assertWorkspaceImport({ ExampleRoot: undefined }, entry), /Missing public export/);
  assert.throws(() => assertWorkspaceImport({ ExampleRoot: null }, entry), /Missing public export/);
  assert.throws(() => assertWorkspaceImport({ ExampleRoot: () => {} }, entry), /ExampleRoot/);
});
