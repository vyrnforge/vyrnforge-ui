import assert from 'node:assert/strict';
import { test } from 'vitest';
import { bounded } from '../../shared/bounded-index.ts';

test('carousel indices are finite integers bounded by owned collection length', () => {
  assert.equal(bounded(NaN, 3), 0);
  assert.equal(bounded(Infinity, 3), 0);
  assert.equal(bounded(-2, 3), 0);
  assert.equal(bounded(1.9, 3), 1);
  assert.equal(bounded(99, 3), 2);
  assert.equal(bounded(4, 0), 0);
  assert.equal(bounded(4, 1), 0);
});
