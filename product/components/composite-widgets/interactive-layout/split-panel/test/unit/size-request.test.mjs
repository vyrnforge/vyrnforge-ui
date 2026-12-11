import assert from 'node:assert/strict';
import { test } from 'vitest';
import { bounds, clamp, requestedSize } from '../../shared/size-request.ts';

test('size bounds and normalization retain finite ordered percentages', () => {
  assert.deepEqual(bounds(NaN, NaN), [10, 90]);
  assert.deepEqual(bounds(80, 20), [80, 80]);
  assert.deepEqual(bounds(-10, 200), [0, 100]);
  assert.equal(clamp(NaN, 10, 90), 50);
  assert.equal(clamp(150, 10, 90), 90);
});

test('keyboard requests honor direction, step, composition and bounds', () => {
  const event = (key, shiftKey = false, isComposing = false) => ({ key, shiftKey, isComposing });
  assert.equal(requestedSize(event('ArrowRight'), 50, 10, 90, false), 51);
  assert.equal(requestedSize(event('ArrowRight', true), 50, 10, 90, true), 40);
  assert.equal(requestedSize(event('ArrowLeft', true), 12, 10, 90, false), 10);
  assert.equal(requestedSize(event('Home'), 50, 10, 90, true), 10);
  assert.equal(requestedSize(event('End'), 50, 10, 90, false), 90);
  assert.equal(requestedSize(event('Home', false, true), 50, 10, 90, false), null);
  assert.equal(requestedSize(event('Tab'), 50, 10, 90, false), null);
});
