import { productRecipes, productLoaders } from './product-recipes.ts';
import * as exportedAdapters from './recipes/index.ts';
import { bindStudioConfiguration } from '../../../../playground-config.mjs';
import { makeAppShellPlayground } from './recipes/AppShellPlayground.tsx';
import { makePaginationPlayground } from './recipes/PaginationPlayground.tsx';
import type { StudioAdapter, StudioRecipeModel, StudioPageModel } from './model.ts';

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
function configure(recipe: StudioAdapter, configuration: StudioRecipeModel['configuration']) {
  return configuration ? { ...recipe, ...bindStudioConfiguration(configuration, recipe.configurationRules) } : recipe;
}

const factories: Readonly<Record<string, (input: unknown, configuration?: StudioRecipeModel['configuration']) => StudioAdapter>> = Object.freeze({
  'component:app-shell': (input, configuration) => {
    if (!isRecord(input) || typeof input.source !== 'string') throw new Error('AppShell example source missing');
    return configure(makeAppShellPlayground({ source: input.source, ...(typeof input.styleSource === 'string' ? { styleSource: input.styleSource } : {}) }), configuration);
  },
  'component:pagination': (input, configuration) => {
    if (typeof input !== 'string') throw new Error('Pagination example source missing');
    return configure(makePaginationPlayground(input), configuration);
  },
});
for (const unit of Object.keys(factories)) {
  if (Object.hasOwn(recipes, unit)) throw new Error('Duplicate Studio recipe: ' + unit);
}

function isStudioAdapter(value: unknown): value is StudioAdapter {
  return isRecord(value) && Array.isArray(value.fields) && typeof value.Preview === 'function' && typeof value.source === 'function';
}

type RecipeFactory = (input: unknown, configuration?: StudioRecipeModel['configuration']) => unknown;
const loaded = new Map<string, StudioAdapter | RecipeFactory>();

function registerProductRecipe(unit: string, recipe: unknown) {
  if (Object.hasOwn(recipes, unit) || Object.hasOwn(factories, unit)) {
    throw new Error('Duplicate Studio recipe: ' + unit);
  }
  if (typeof recipe === 'function') {
    loaded.set(unit, recipe as RecipeFactory);
    return;
  }
  const adapter = isRecord(recipe) && { ...recipe, fields: [] };
  if (!isStudioAdapter(adapter)) throw new Error('Invalid Studio recipe: ' + unit);
  loaded.set(unit, adapter);
}

for (const [unit, recipe] of Object.entries(productRecipes)) registerProductRecipe(unit, recipe);

export async function loadStudioPage(page?: StudioPageModel | null) {
  if (!page) return;
  const units = new Set([page.current.unit, ...(page.family?.members ?? []).map(member => member.unit)]);
  await Promise.all([...units].map(async unit => {
    const load = Object.hasOwn(productLoaders, unit) ? productLoaders[unit] : undefined;
    if (loaded.has(unit) || !load) return;
    registerProductRecipe(unit, (await load()).default);
  }));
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
  const recipe = factory ?? loaded.get(model.unit) ?? existingRecipe(model.unit);
  if (typeof recipe === 'function') {
    const adapter = recipe(model.recipeInput, model.configuration);
    if (!isStudioAdapter(adapter)) throw new Error('Invalid Studio recipe: ' + model.unit);
    return adapter;
  }
  return recipe && configure(recipe, model.configuration);
}

export function hasStudioRecipe(unit: string) {
  return loaded.has(unit) || Object.hasOwn(productLoaders, unit) || Object.hasOwn(recipes, unit) || Object.hasOwn(factories, unit);
}
