import { createContext, useContext } from 'react';
import type { ActionGroupAppearance } from '../contracts/grouping.js';

export interface ActionGroupContextValue {
  readonly appearance: ActionGroupAppearance;
  readonly disabled: boolean;
}

export const ActionGroupContext = createContext<ActionGroupContextValue | null>(null);

export function useActionGroup(): ActionGroupContextValue | null {
  return useContext(ActionGroupContext);
}
