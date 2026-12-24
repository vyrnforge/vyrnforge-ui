import { existsSync } from 'node:fs';
import path from 'node:path';
import { discover, inside, json, slash } from '../../../tooling/repository.mjs';
import { documentationIdentity } from './product-documentation.mjs';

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
    const metadata = unit.path + '/docs/metadata.json';
    const { id } = documentationIdentity(unit, existsSync(inside(repository.root, metadata)) ? json(repository.root, metadata) : {});
    if (units.includes(id)) throw new Error('Duplicate Studio recipe: ' + id);
    units.push(id);
    const name = 'recipe' + entries.length;
    const specifier = slash(path.relative(path.dirname(registryPath), source));
    if (lazy) {
      loaders.push(JSON.stringify(id) + ': () => import(' + JSON.stringify(specifier) + ')');
      continue;
    }
    imports.push('import ' + name + ' from ' + JSON.stringify(specifier) + ';');
    entries.push(JSON.stringify(id) + ': ' + name);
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
