import { createContext, useCallback, useContext, useMemo, useReducer, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Configuration, Field, Value } from '../../../../../playground-config.mjs';
import { createConfigurationState, reduceConfiguration } from './configuration.ts';
import type { ConfigurationState } from './configuration.ts';

export interface StudioActions {
  update: (key: string, value: Value) => void;
  restore: (values?: Configuration, scenario?: string) => void;
}
export const EVENT_HISTORY_LIMIT = 30;
export interface PreviewEvent {
  id: number;
  time: number;
  name: string;
  payload?: Record<string, unknown> | undefined;
}
interface InteractionState {
  events: readonly PreviewEvent[];
  report: (name: string, payload?: Record<string, unknown>) => void;
  clear: () => void;
}

const ConfigurationContext = createContext<ConfigurationState | null>(null);
const ActionsContext = createContext<StudioActions | null>(null);
const InteractionContext = createContext<InteractionState | null>(null);
const ReportContext = createContext<InteractionState['report'] | null>(null);

function required<T>(value: T | null): T {
  if (value === null) throw new Error('Developer Studio state requires StudioStateProvider');
  return value;
}

export function useStudioConfiguration() { return required(useContext(ConfigurationContext)); }
export function useStudioActions() { return required(useContext(ActionsContext)); }
export function useStudioReport() { return required(useContext(ReportContext)); }
export function useStudioInteraction() { return required(useContext(InteractionContext)); }

interface StudioStateProviderProps {
  fields: readonly Field[];
  initialValues?: Configuration | undefined;
  initialScenario?: string | undefined;
  markCustom: boolean;
  children: ReactNode;
}

/** One provider per mounted recipe. Configuration, stable actions and events have separate subscriptions. */
export function StudioStateProvider({ fields, initialValues, initialScenario, markCustom, children }: StudioStateProviderProps) {
  const [configuration, dispatch] = useReducer(
    (state: ConfigurationState, action: Parameters<typeof reduceConfiguration>[3]) => reduceConfiguration(fields, markCustom, state, action),
    undefined,
    () => createConfigurationState(fields, initialValues, initialScenario),
  );
  const [events, setEvents] = useState<PreviewEvent[]>([]);
  const sequence = useRef(0);
  const clear = useCallback(() => setEvents([]), []);
  const report = useCallback((name: string, payload?: Record<string, unknown>) => {
    const entry = { id: ++sequence.current, time: Date.now(), name, payload };
    setEvents(previous => [...previous.slice(-(EVENT_HISTORY_LIMIT - 1)), entry]);
  }, []);
  const update = useCallback((key: string, value: Value) => dispatch({ type: 'update', key, value }), []);
  const restore = useCallback((values: Configuration = {}, scenario = 'Default') => {
    clear();
    dispatch({ type: 'restore', values, scenario });
  }, [clear]);
  const actions = useMemo(() => ({ update, restore }), [update, restore]);
  const interaction = useMemo(() => ({ events, report, clear }), [events, report, clear]);
  return (
    <ActionsContext.Provider value={actions}>
      <ConfigurationContext.Provider value={configuration}>
        <ReportContext.Provider value={report}><InteractionContext.Provider value={interaction}>{children}</InteractionContext.Provider></ReportContext.Provider>
      </ConfigurationContext.Provider>
    </ActionsContext.Provider>
  );
}
