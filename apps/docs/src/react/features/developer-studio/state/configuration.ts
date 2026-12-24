import { changeConfiguration, defaultsFor, normalizeConfiguration, sameConfigurationValue } from '../../../../../playground-config.mjs';
import type { Configuration, Field, Value } from '../../../../../playground-config.mjs';

export interface ConfigurationState {
  readonly config: Configuration;
  readonly revision: number;
  readonly scenario: string;
  readonly editedLabel?: boolean;
}

export type ConfigurationAction =
  | { type: 'update'; key: string; value: Value }
  | { type: 'restore'; values: Configuration; scenario: string };

export function createConfigurationState(fields: readonly Field[], values: Configuration = {}, scenario = 'Default'): ConfigurationState {
  const label = fields.find(field => field.suggestedLabel);
  return {
    config: normalizeConfiguration(fields, { ...defaultsFor(fields), ...values }),
    revision: 0, scenario,
    ...(label && Object.hasOwn(values, label.key) && { editedLabel: true }),
  };
}

export function reduceConfiguration(fields: readonly Field[], markCustom: boolean, state: ConfigurationState, action: ConfigurationAction): ConfigurationState {
  switch (action.type) {
    case 'update': {
      const label = fields.find(field => field.suggestedLabel);
      const patch: Configuration = { [action.key]: action.value };
      if (label?.suggestedLabel?.source === action.key && !state.editedLabel) {
        patch[label.key] = label.suggestedLabel.format(String(action.value));
      }
      const config = changeConfiguration(fields, state.config, patch);
      if (fields.every(field => sameConfigurationValue(config[field.key], state.config[field.key]))) return state;
      // Retain references for unchanged collection-valued fields too.
      for (const field of fields) {
        const previous = state.config[field.key];
        if (previous !== undefined && sameConfigurationValue(config[field.key], previous)) config[field.key] = previous;
      }
      return { ...state, config, ...(label?.key === action.key && { editedLabel: true }), scenario: markCustom ? 'Custom' : state.scenario };
    }
    case 'restore':
      return { ...createConfigurationState(fields, action.values, action.scenario), revision: state.revision + 1 };
  }
}
