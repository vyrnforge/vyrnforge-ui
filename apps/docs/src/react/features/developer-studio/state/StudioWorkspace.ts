import { createContext, useContext } from 'react';
import type { StudioPageModel } from '../model.ts';
import { productStudioUnits } from '../product-recipes.ts';

// A family keeps one workspace when switching members, even during a partial migration.
export function usesStudioWorkspace(page?: StudioPageModel | null) {
  return Boolean(page && (productStudioUnits.has(page.current.unit) ||
    page.family?.members.some(member => productStudioUnits.has(member.unit))));
}

export const StudioWorkspaceContext = createContext(false);
export function useStudioWorkspace() {
  return useContext(StudioWorkspaceContext);
}
