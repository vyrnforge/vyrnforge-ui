import { reduceConfiguration } from './configuration.ts';
import type { ConfigurationAction, ConfigurationState } from './configuration.ts';
import type { Field } from '../../../../../playground-config.mjs';

/** Per mounted recipe only; no global store or public library dependency.
 * The existing normalization/reducer is the sole configuration authority. */
export function createStudioConfigurationStore(initial: ConfigurationState) {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => state,
    getServerSnapshot: () => initial,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispatch(fields: readonly Field[], markCustom: boolean, action: ConfigurationAction) {
      const next = reduceConfiguration(fields, markCustom, state, action);
      if (next === state) return;
      state = next;
      for (const listener of [...listeners]) listener();
    },
  };
}
export type StudioConfigurationStore = ReturnType<typeof createStudioConfigurationStore>;
