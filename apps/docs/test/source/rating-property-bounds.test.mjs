import { expect, it } from 'vitest';
import { changeConfiguration, defaultsFor, normalizeConfiguration, numericFieldBounds } from '../../playground-config.mjs';
import { ratingPlayground } from '../../src/react/features/developer-studio/recipes/index.ts';

it('normalizes Rating count and score before inspector, preview and generated usage', () => {
  const fields = ratingPlayground.fields;
  const defaults = defaultsFor(fields);
  const maximum = fields.find(field => field.key === 'max');
  const score = fields.find(field => field.key === 'value');
  expect(maximum.step).toBe(1);
  const initial = normalizeConfiguration(fields, { ...defaults, max: 4.7, value: 9 });
  expect(initial).toMatchObject({ max: 5, value: 5 });
  const reduced = changeConfiguration(fields, initial, { max: 2 });
  expect(reduced).toMatchObject({ max: 2, value: 2 });
  expect(numericFieldBounds(score, reduced)).toEqual({ min: 0, max: 2 });
  expect(ratingPlayground.source(reduced)).toContain('defaultValue={2}');
  expect(ratingPlayground.source(reduced)).toContain('max={2}');
  const zero = changeConfiguration(fields, reduced, { value: 0 });
  expect(zero.value).toBe(0);
  expect(ratingPlayground.source(zero)).toContain('defaultValue={0}');
  const display = normalizeConfiguration(fields, { ...defaults, readOnly: true, max: 5, value: 4.5, precision: '0.5' });
  expect(display).toMatchObject({ value: 4.5, precision: '1' });
  expect(ratingPlayground.source(display)).toContain('value={4.5}');
  expect(ratingPlayground.source(display)).not.toContain('precision=');
});
