import { describe, it, expect } from 'vitest';
import { createConfigurationState, reduceConfiguration } from './configuration.ts';
import { createStudioConfigurationStore } from './configuration-store.ts';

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

describe('recipe-local configuration subscriptions', () => {
  it('notifies only for effective changes and retains the SSR initial snapshot', () => {
    const initial = createConfigurationState(fields, { size: 5 });
    const store = createStudioConfigurationStore(initial);
    const other = createStudioConfigurationStore(initial);
    let notifications = 0;
    const unsubscribe = store.subscribe(() => notifications++);
    store.dispatch(fields, true, { type: 'update', key: 'size', value: 99 });
    expect(notifications).toBe(0);
    store.dispatch(fields, true, { type: 'update', key: 'variant', value: 'secondary' });
    expect(notifications).toBe(1);
    expect(store.getSnapshot().config.variant).toBe('secondary');
    expect(store.getServerSnapshot()).toBe(initial);
    expect(other.getSnapshot()).toBe(initial);
    unsubscribe();
    store.dispatch(fields, true, { type: 'restore', values: {}, scenario: 'Default' });
    expect(notifications).toBe(1);
    expect(store.getSnapshot().revision).toBe(1);
  });
});
