import { existsSync } from 'node:fs';
import { discover, inside, json } from '../repository.mjs';

export function browserOwners(root) {
  const repository = discover(root);
  const owners = repository.units.filter(unit =>
    ['component', 'pattern'].includes(unit.kind) || unit.tests.some(file => file.includes('/test/browser/'))
  ).map(unit => {
    const metadata = unit.path + '/docs/metadata.json';
    return {
      ...unit,
      facets: { test: unit.path + '/test/' },
      surfaces: Object.fromEntries(unit.surfaces.filter(surface => surface.published).map(surface => [surface.package, surface])),
      exampleReferences: existsSync(inside(repository.root, metadata)) ? json(repository.root, metadata).exampleReferences : [],
    };
  });
  return {
    components: owners.filter(unit => unit.kind !== 'pattern'),
    patterns: owners.filter(unit => unit.kind === 'pattern'),
  };
}
