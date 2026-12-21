import { existsSync } from 'node:fs';
import path from 'node:path';
import { discover, inside, slash } from '../../../tooling/repository.mjs';

export const registryPath = 'apps/docs/src/react/features/developer-studio/product-recipes.ts';

// SSR and browser bundles share one inventory. Only owner-local authoring
// modules can participate, and the graph supplies each stable recipe identity.
export function studioRegistrySource(repository = discover(), lazy = false) {
  const imports = [];
  const entries = [];
  const loaders = [];
  const units = [];
  for (const unit of repository.units) {
    const source = unit.path + '/studio/react.tsx';
    if (!existsSync(inside(repository.root, source))) continue;
    if (!existsSync(inside(repository.root, unit.path + '/studio/studio.json'))) {
      throw new Error('Missing Studio configuration for ' + unit.id);
    }
    units.push(unit.id);
    const name = 'recipe' + entries.length;
    const specifier = slash(path.relative(path.dirname(registryPath), source));
    if (lazy) {
      loaders.push(JSON.stringify(unit.id) + ': () => import(' + JSON.stringify(specifier) + ')');
      continue;
    }
    imports.push('import ' + name + ' from ' + JSON.stringify(specifier) + ';');
    entries.push(name + 'Playground: { ...' + name + ', fields: [], recipeUnit: ' + JSON.stringify(unit.id) + ' }');
  }
  imports.push('export const productStudioUnits = new Set(' + JSON.stringify(units) + ');');
  imports.push('export const productLoaders = {' + loaders.join(',\n') + '};');
  return [...imports, 'export const productRecipes = {' + entries.join(',\n') + '};'].join('\n');
}

export const studioRegistryPlugin = {
  name: 'studio-registry',
  setup(build) {
    build.onLoad({ filter: /product-recipes\.ts$/ }, args =>
      slash(args.path).endsWith('/' + registryPath) ? { contents: studioRegistrySource(discover(), true), loader: 'ts' } : null);
  },
};
