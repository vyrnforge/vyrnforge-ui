import { expect, test } from 'vitest';
import { defineIcon, resolveIcon } from '@vyrnforge/core/icon';
import { defineIcon as defineWebIcon } from '@vyrnforge/web/icon';

test('Web and the optional catalog use the same renderer-neutral icon contract', () => {
  const outlined = { paths: [{ d: 'M0 0L1 1', stroke: 'currentColor' }] };
  const filled = { paths: [{ d: 'M0 0L1 1Z', fill: 'currentColor' }] };
  const icon = defineIcon({ name: 'mark', outlined, filled });

  expect(defineWebIcon).toBe(defineIcon);
  expect(resolveIcon({ icon, shape: 'sharp' })).toMatchObject({
    glyph: outlined,
    viewBox: '0 0 24 24',
    accessibility: { decorative: true },
  });
  expect(resolveIcon({ icon, variant: 'filled', label: '  Mark  ' })).toMatchObject({
    glyph: filled,
    accessibility: { decorative: false, label: 'Mark' },
  });
});
