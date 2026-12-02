import { test } from 'vitest';
import { assertWorkspaceImport, readWorkspaceImportCases } from '../../../tooling/testing/workspace-import-evidence.mjs';

// Package-local import checks, not server-rendering claims.
for (const entry of readWorkspaceImportCases('angular')) {
  test('Workspace import: ' + entry.component, async () => {
    const api = await import('@vyrnforge/angular/' + entry.component);
    assertWorkspaceImport(api, entry);
  });
}
