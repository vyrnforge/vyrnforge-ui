import assert from 'node:assert/strict';
import { test } from 'vitest';
import { flattenExportTargets } from './package-export-targets.mjs';

test('collects every conditional and fallback string target without treating null as an export', () => {
  assert.deepEqual(flattenExportTargets({
    '.': { types: './dist/index.d.ts', import: ['invalid', null, { default: './dist/index.js' }] },
    './blocked': null,
    './styles.css': './dist/styles.css',
  }), ['./dist/index.d.ts', 'invalid', './dist/index.js', './dist/styles.css']);
  assert.deepEqual(flattenExportTargets(null), []);
  assert.deepEqual(flattenExportTargets('./dist/index.js'), ['./dist/index.js']);
});
