import * as exportedAdapters from './recipes/index.ts';
import { bindStudioConfiguration } from '../../../../playground-config.mjs';
import { makeAppShellPlayground } from './recipes/AppShellPlayground.tsx';
import { makePaginationPlayground } from './recipes/PaginationPlayground.tsx';
import type { StudioAdapter, StudioRecipeModel } from './model.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Product identities remain recipe-owned. All executable exports are typed;
 * runtime checks retain actionable diagnostics for malformed registry input. */
export function collectStudioRecipes(exports: Record<string, unknown>) {
  const entries: [unknown, unknown][] = Object.entries(exports)
    .filter(([name]) => name.endsWith('Playground'))
    .map(([, adapter]) => [isRecord(adapter) ? adapter.recipeUnit : undefined, adapter]);
  const additional = exports.additionalGuidePlaygrounds;
  if (isRecord(additional)) {
    entries.push(...Object.entries(additional).map(([id, adapter]): [string, unknown] => ['component:' + id, adapter]));
  }
  const registry: Record<string, unknown> = Object.create(null);
  for (const [unit, adapter] of entries) {
    if (typeof unit !== 'string' || !/^(component|pattern):[a-z0-9]+(?:-[a-z0-9]+)*$/.test(unit)) {
      throw new Error('Invalid Studio recipe identity: ' + String(unit));
    }
    if (Object.hasOwn(registry, unit)) throw new Error('Duplicate Studio recipe: ' + unit);
    if (!isRecord(adapter) || typeof adapter.Preview !== 'function' || typeof adapter.source !== 'function') {
      throw new Error('Invalid executable Studio recipe: ' + unit);
    }
    registry[unit] = adapter;
  }
  return Object.freeze(registry);
}

type AuthoredRecipe = StudioAdapter & { recipeUnit: string };
const authoredExports: Record<string, AuthoredRecipe | Readonly<Record<string, StudioAdapter>>> = exportedAdapters;
const recipes = collectStudioRecipes(authoredExports);
const factories: Readonly<Record<string, (input: unknown) => StudioAdapter>> = Object.freeze({
  'component:app-shell': input => {
    if (!isRecord(input) || typeof input.source !== 'string') throw new Error('AppShell example source missing');
    return makeAppShellPlayground({ source: input.source, ...(typeof input.styleSource === 'string' ? { styleSource: input.styleSource } : {}) });
  },
  'component:pagination': input => {
    if (typeof input !== 'string') throw new Error('Pagination example source missing');
    return makePaginationPlayground(input);
  },
});
for (const unit of Object.keys(factories)) {
  if (Object.hasOwn(recipes, unit)) throw new Error('Duplicate Studio recipe: ' + unit);
}

function isStudioAdapter(value: unknown): value is StudioAdapter {
  return isRecord(value) && Array.isArray(value.fields) && typeof value.Preview === 'function' && typeof value.source === 'function';
}

function existingRecipe(unit: string): StudioAdapter | null {
  if (!Object.hasOwn(recipes, unit)) return null;
  const candidate = recipes[unit];
  if (!isRecord(candidate) || !Array.isArray(candidate.fields)) throw new Error('Missing Studio recipe fields: ' + unit);
  if (!isStudioAdapter(candidate)) throw new Error('Invalid Studio recipe: ' + unit);
  return candidate;
}

export function resolveStudioAdapter(model?: StudioRecipeModel | null): StudioAdapter | null {
  if (!model) return null;
  const factory = Object.hasOwn(factories, model.unit) ? factories[model.unit] : undefined;
  const recipe = factory ? factory(model.recipeInput) : existingRecipe(model.unit);
  return recipe && model.configuration ? { ...recipe, ...bindStudioConfiguration(model.configuration, recipe.configurationRules) } : recipe;
}

export function hasStudioRecipe(unit: string) {
  return Object.hasOwn(recipes, unit) || Object.hasOwn(factories, unit);
}
