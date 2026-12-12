import assert from 'node:assert/strict';
import { test } from 'vitest';
import { compareRebuildObservations } from './history-rebuild-evidence.mjs';

// Existing artifact validation must run even for malformed supplied reports.
test('rebuild comparison never treats missing or malformed reports as equality', () => {
  assert.throws(() => compareRebuildObservations({}, {}));
  assert.throws(() => compareRebuildObservations(null, null));
});
