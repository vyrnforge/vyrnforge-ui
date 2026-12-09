import { test } from 'vitest';
import assert from 'node:assert/strict';
import {
  navigationIntentForArrow,
  resolveNavigationIndex,
} from '../core/index.ts';

const items = [
  { eligible: true },
  { eligible: false },
  { eligible: true },
];

test('resolves ordered movement, edges, eligibility and looping', () => {
  assert.equal(resolveNavigationIndex(items, 0, 'next'), 2);
  assert.equal(resolveNavigationIndex(items, 2, 'next'), 0);
  assert.equal(resolveNavigationIndex(items, 0, 'previous'), 2);
  assert.equal(resolveNavigationIndex(items, 1, 'first'), 0);
  assert.equal(resolveNavigationIndex(items, 1, 'last'), 2);
  assert.equal(resolveNavigationIndex(items, 2, 'next', { loop: false }), null);
  assert.equal(resolveNavigationIndex(items, 0, 'previous', { loop: false }), null);
});

test('treats omitted eligibility as eligible', () => {
  assert.equal(resolveNavigationIndex([{}, { eligible: false }, {}], 0, 'next'), 2);
});

test('handles empty, fully ineligible and invalid-current collections deterministically', () => {
  assert.equal(resolveNavigationIndex([], 0, 'next'), null);
  assert.equal(resolveNavigationIndex([{ eligible: false }, { eligible: false }], 0, 'next'), null);
  assert.equal(resolveNavigationIndex(items, -1, 'next'), 0);
  assert.equal(resolveNavigationIndex(items, -1, 'previous'), 2);
  assert.equal(resolveNavigationIndex(items, 99, 'next'), 0);
  assert.equal(resolveNavigationIndex(items, 99, 'previous'), 2);
  assert.equal(resolveNavigationIndex(items, Number.NaN, 'next'), 0);
});

test('maps arrows by orientation and writing direction', () => {
  assert.equal(navigationIntentForArrow('right', 'horizontal', 'ltr'), 'next');
  assert.equal(navigationIntentForArrow('left', 'horizontal', 'ltr'), 'previous');
  assert.equal(navigationIntentForArrow('right', 'horizontal', 'rtl'), 'previous');
  assert.equal(navigationIntentForArrow('left', 'horizontal', 'rtl'), 'next');
  assert.equal(navigationIntentForArrow('down', 'vertical'), 'next');
  assert.equal(navigationIntentForArrow('up', 'vertical'), 'previous');
  assert.equal(navigationIntentForArrow('left', 'vertical'), null);
});

test('directional navigation visits only the necessary eligibility entries', () => {
  const visited = [];
  const values = Array.from({ length: 100 }, (_, index) => ({
    get eligible() {
      visited.push(index);
      return index >= 90;
    },
  }));
  assert.equal(resolveNavigationIndex(values, 94, 'next'), 95);
  assert.deepEqual(visited, [95]);
  visited.length = 0;
  assert.equal(resolveNavigationIndex(values, 95, 'previous'), 94);
  assert.deepEqual(visited, [94]);
  visited.length = 0;
  assert.equal(resolveNavigationIndex(values, 99, 'next', { loop: false }), null);
  assert.deepEqual(visited, []);
  visited.length = 0;
  assert.equal(resolveNavigationIndex(values, 99, 'next'), 90);
  assert.deepEqual(visited, Array.from({ length: 91 }, (_, index) => index));
});

test('directional navigation preserves eligibility, wrapping and invalid-current outcomes', () => {
  for (let size = 0; size <= 6; size += 1) {
    for (let mask = 0; mask < 2 ** size; mask += 1) {
      const collection = Array.from({ length: size }, (_, index) => ({ eligible: Boolean(mask & (1 << index)) }));
      const eligible = collection.flatMap((item, index) => (item.eligible ? [index] : []));
      for (const current of [-1, ...collection.map((_, index) => index), size, NaN, 0.5]) {
        const valid = Number.isInteger(current) && current >= 0 && current < size;
        for (const loop of [true, false]) {
          const first = eligible[0] ?? null;
          const last = eligible.at(-1) ?? null;
          assert.equal(resolveNavigationIndex(collection, current, 'first', { loop }), first);
          assert.equal(resolveNavigationIndex(collection, current, 'last', { loop }), last);
          const next = valid ? (eligible.find((index) => index > current) ?? (loop ? first : null)) : first;
          const previous = valid
            ? (eligible.findLast((index) => index < current) ?? (loop ? last : null))
            : last;
          assert.equal(resolveNavigationIndex(collection, current, 'next', { loop }), next);
          assert.equal(resolveNavigationIndex(collection, current, 'previous', { loop }), previous);
        }
      }
    }
  }
});
