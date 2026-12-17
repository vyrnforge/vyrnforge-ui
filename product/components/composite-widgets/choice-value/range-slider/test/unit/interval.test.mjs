import assert from 'node:assert/strict';
import { test } from 'vitest';
import { bounds, equal, normalize, request } from '../../shared/interval.ts';

test('interval bounds preserve a finite positive grid and ordered endpoints', () => {
  assert.deepEqual(bounds(NaN, NaN, 0), [0, 100, 1]);
  assert.deepEqual(bounds(5, 1, -1), [5, 5, 1]);
  assert.deepEqual(normalize([80, 20], bounds(0, 100, 5)), [20, 80]);
  assert.deepEqual(normalize([NaN, NaN], bounds(0, 100, 3)), [0, 99]);
});

test('fractional grid snapping does not create a partial final step', () => {
  assert.deepEqual(normalize([0.35, 0.95], bounds(0.1, 1, 0.2)), [0.3, 0.9]);
  assert.deepEqual(normalize([0, 2], bounds(0.1, 1, 0.2)), [0.1, 0.9]);
});

test('endpoint requests never cross or mutate the committed interval', () => {
  const range = bounds(-10, 100, 5);
  const committed = [20, 80];
  assert.deepEqual(request(committed, 0, 90, range), [80, 80]);
  assert.deepEqual(request(committed, 1, -10, range), [20, 20]);
  assert.deepEqual(request(committed, 0, 25, range), [25, 80]);
  assert.ok(equal(request(committed, 1, 80, range), committed));
  assert.deepEqual(committed, [20, 80]);
});

// CI diagnostic: component source-level test selection.

test('diagnostic failure must block admission', () => {
  assert.fail('diagnostic intentionally failing');
});
