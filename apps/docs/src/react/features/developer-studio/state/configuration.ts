import { changeConfiguration, defaultsFor, normalizeConfiguration, sameConfigurationValue } from '../../../../../playground-config.mjs';
import type { Configuration, Field, Value } from '../../../../../playground-config.mjs';

export interface ConfigurationState {
  readonly config: Configuration;
  readonly revision: number;
  readonly scenario: string;
}

export type ConfigurationAction =
  | { type: 'update'; key: string; value: Value }
  | { type: 'restore'; values: Configuration; scenario: string };

export function createConfigurationState(fields: readonly Field[], values: Configuration = {}, scenario = 'Default'): ConfigurationState {
  return { config: normalizeConfiguration(fields, { ...defaultsFor(fields), ...values }), revision: 0, scenario };
}

export function reduceConfiguration(fields: readonly Field[], markCustom: boolean, state: ConfigurationState, action: ConfigurationAction): ConfigurationState {
  switch (action.type) {
    case 'update': {
      const config = changeConfiguration(fields, state.config, { [action.key]: action.value });
      if (fields.every(field => sameConfigurationValue(config[field.key], state.config[field.key]))) return state;
      // Retain references for unchanged collection-valued fields too.
      for (const field of fields) {
        const previous = state.config[field.key];
        if (previous !== undefined && sameConfigurationValue(config[field.key], previous)) config[field.key] = previous;
      }
      return { ...state, config, scenario: markCustom ? 'Custom' : state.scenario };
    }
    case 'restore':
      return { config: normalizeConfiguration(fields, { ...defaultsFor(fields), ...action.values }), revision: state.revision + 1, scenario: action.scenario };
  }
}
