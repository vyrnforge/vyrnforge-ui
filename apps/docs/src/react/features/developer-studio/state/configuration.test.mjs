import { describe, it, expect } from 'vitest';
import { createConfigurationState, reduceConfiguration } from './configuration.ts';

const fields = [
  { key: 'variant', label: 'Variant', kind: 'choice', default: 'primary', options: [{ value: 'primary', label: 'Primary' }, { value: 'secondary', label: 'Secondary' }] },
  { key: 'size', label: 'Size', kind: 'number', default: 2, min: 1, max: 5 },
];
describe('Developer Studio configuration state', () => {
  it('normalizes and derives one configuration without remounting for edits', () => {
    const initial = createConfigurationState(fields);
    const changed = reduceConfiguration(fields, true, initial, { type: 'update', key: 'size', value: 99 });
    expect(changed).toEqual({ config: { variant: 'primary', size: 5 }, revision: 0, scenario: 'Custom' });
    expect(initial.config.size).toBe(2);
  });
  it('retains identity when normalized writes have no effective change', () => {
    const initial = createConfigurationState(fields, { size: 5 }, 'Maximum');
    expect(reduceConfiguration(fields, true, initial, { type: 'update', key: 'size', value: 99 })).toBe(initial);
    expect(reduceConfiguration(fields, true, initial, { type: 'update', key: 'variant', value: 'primary' })).toBe(initial);
    expect(reduceConfiguration(fields, true, initial, { type: 'restore', values: initial.config, scenario: 'Maximum' }).revision).toBe(1);
  });
  it('restores presets atomically and advances the specimen revision', () => {
    const initial = createConfigurationState(fields, { variant: 'secondary' }, 'Secondary');
    const reset = reduceConfiguration(fields, true, initial, { type: 'restore', values: {}, scenario: 'Default' });
    expect(reset).toEqual({ config: { variant: 'primary', size: 2 }, revision: 1, scenario: 'Default' });
    expect(initial.config.variant).toBe('secondary');
  });
  it('keeps independent instances and legacy scenario labels', () => {
    const first = createConfigurationState(fields, {}, 'First');
    const second = createConfigurationState(fields);
    expect(reduceConfiguration(fields, false, first, { type: 'update', key: 'variant', value: 'secondary' }).scenario).toBe('First');
    expect(second.config.variant).toBe('primary');
  });
});
