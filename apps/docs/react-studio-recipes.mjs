// Documentation-only executable recipes. Product identities are declared at
// the adapter, rather than repeated in a central component inventory.
import * as exportedAdapters from './react-playground-adapters.mjs';
import { bindStudioConfiguration } from './playground-config.mjs';
import { makeAppShellPlayground } from './src/react/features/developer-studio/recipes/AppShellPlayground.tsx';
import { makePaginationPlayground } from './src/react/features/developer-studio/recipes/PaginationPlayground.tsx';

export function collectStudioRecipes(exports) {
  const entries = [
    ...Object.entries(exports).filter(([name]) => name.endsWith('Playground'))
      .map(([, adapter]) => [adapter.recipeUnit, adapter]),
    ...Object.entries(exports.additionalGuidePlaygrounds ?? {})
      .map(([id, adapter]) => ['component:' + id, adapter]),
  ];
  const registry = Object.create(null);
  for (const [unit, adapter] of entries) {
    if (typeof unit !== 'string' || !/^(component|pattern):[a-z0-9]+(?:-[a-z0-9]+)*$/.test(unit)) {
      throw new Error('Invalid Studio recipe identity: ' + unit);
    }
    if (Object.hasOwn(registry, unit)) throw new Error('Duplicate Studio recipe: ' + unit);
    if (typeof adapter.Preview !== 'function' || typeof adapter.source !== 'function') {
      throw new Error('Invalid executable Studio recipe: ' + unit);
    }
    registry[unit] = adapter;
  }
  return Object.freeze(registry);
}

const recipes = collectStudioRecipes(exportedAdapters);
const factories = Object.freeze({
  'component:app-shell': model => makeAppShellPlayground(model.recipeInput),
  'component:pagination': model => makePaginationPlayground(model.recipeInput),
});
for (const unit of Object.keys(factories)) {
  if (Object.hasOwn(recipes, unit)) throw new Error('Duplicate Studio recipe: ' + unit);
}

export function resolveStudioAdapter(model) {
  if (!model) return null;
  const recipe = Object.hasOwn(factories, model.unit)
    ? factories[model.unit](model) : recipes[model.unit] ?? null;
  return recipe && model.configuration ? { ...recipe, ...bindStudioConfiguration(model.configuration, recipe.configurationRules) } : recipe;
}

export function hasStudioRecipe(unit) {
  return Object.hasOwn(recipes, unit) || Object.hasOwn(factories, unit);
}
