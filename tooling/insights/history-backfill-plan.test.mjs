import assert from 'node:assert/strict';
import { test } from 'vitest';
import { planHistoricalBackfill } from './history-backfill-plan.mjs';
test('historical backfill is explicitly bounded and never implies execution', () => {
  const row = { source: 'a'.repeat(40), base: 'b'.repeat(40) };
  const result = planHistoricalBackfill([row]);
  assert.equal(result[0].status, 'notExecuted');
  assert.equal(result[0].compatibility, 'unreviewed');
  assert.throws(() => planHistoricalBackfill([row, row]));
  assert.throws(() => planHistoricalBackfill([row], { limit: 4 }));
  assert.throws(() => planHistoricalBackfill([{ ...row, source: 'main' }]));
  assert.throws(() => planHistoricalBackfill([{ ...row, base: row.source }]));
});
