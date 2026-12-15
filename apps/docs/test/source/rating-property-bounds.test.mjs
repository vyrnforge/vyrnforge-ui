import { expect, it } from 'vitest';
import { changeConfiguration, defaultsFor, normalizeConfiguration, numericFieldBounds, numericFieldStep } from '../../playground-config.mjs';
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

it('uses the runtime precision policy in normalized state and generated usage', () => {
  const fields = ratingPlayground.fields;
  const defaults = defaultsFor(fields);
  const score = fields.find(field => field.key === 'value');
  const whole = normalizeConfiguration(fields, { ...defaults, value: 3.5 });
  expect(whole.value).toBe(4);
  expect(numericFieldStep(score, whole)).toBe(1);
  expect(ratingPlayground.source(whole)).toContain('defaultValue={4}');
  const half = normalizeConfiguration(fields, { ...defaults, precision: '0.5', value: 3.25 });
  expect(half.value).toBe(3.5);
  expect(numericFieldStep(score, half)).toBe(0.5);
  expect(ratingPlayground.source(half)).toContain('defaultValue={3.5}');
  expect(ratingPlayground.source(half)).toContain('precision={0.5}');
  expect(changeConfiguration(fields, half, { precision: '1' }).value).toBe(4);
  const display = normalizeConfiguration(fields, { ...defaults, readOnly: true, value: 4.25 });
  expect(display.value).toBe(4.25);
  expect(numericFieldStep(score, display)).toBe('any');
  expect(ratingPlayground.source(display)).toContain('value={4.25}');
  expect(changeConfiguration(fields, display, { readOnly: false }).value).toBe(4);
  expect(changeConfiguration(fields, half, { max: 2 }).value).toBe(2);
});

it('uses shared Required and excludes incompatible Rating clear/display states without inventing a score', () => {
  const fields = ratingPlayground.fields;
  const defaults = defaultsFor(fields);
  expect(defaults.required).toBe(false);
  const optional = normalizeConfiguration(fields, { ...defaults, value: 0, clearable: true });
  expect(optional.clearable).toBe(true);
  expect(ratingPlayground.source(optional)).toMatch(/\bclearable\b/);
  const required = changeConfiguration(fields, optional, { required: true });
  expect(required).toMatchObject({ required: true, clearable: false, value: 0 });
  const requiredSource = ratingPlayground.source(required);
  expect(requiredSource).toMatch(/\brequired\b/);
  expect(requiredSource).toContain('defaultValue={0}');
  expect(requiredSource).not.toMatch(/\bclearable\b/);
  const display = changeConfiguration(fields, required, { readOnly: true, value: 4.25 });
  expect(display).toMatchObject({ required: false, clearable: false, value: 4.25 });
  expect(ratingPlayground.source(display)).not.toMatch(/\b(?:required|clearable)\b/);
  expect(changeConfiguration(fields, display, { readOnly: false }).required).toBe(false);
});
