import { statSync } from 'node:fs';
import { files, inside } from './repository.mjs';

const source = /\.(?:[cm]?[jt]sx?|css|vue|html|json|md|ya?ml)$/i;
export function inventory(repository) {
  const groups = [
    ...repository.packages.map(pkg => ({ id: pkg.id, path: pkg.path })),
    ...repository.units.map(unit => ({ id: unit.id, path: unit.path }))
  ];
  return groups.map(group => {
    const paths = files(repository.root, group.path).filter(file => source.test(file));
    return { ...group, files: paths.length, bytes: paths.reduce((sum, file) => sum + statSync(inside(repository.root, file)).size, 0) };
  });
}
