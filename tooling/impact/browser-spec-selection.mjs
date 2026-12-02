import { browserSpecPort } from '../testing/browser-spec-scope.mjs';
import { productSpecPath, repositoryFileExists } from '../testing/browser-file-selection.mjs';
import { componentForOwnedPath, componentPorts } from './helpers.mjs';

// Scope collection only when every planned component x port is covered by an
// existing, owner-local spec. Otherwise preserve the full selected suites.
export function selectProductBrowserSpecFiles(paths, discovery, scopes, exists = repositoryFileExists) {
  if (!paths.length || !scopes.length) return null;
  const selected = new Map(scopes.map(({ port, components }) => [port, { owners: new Set(components), seen: new Set(), files: new Set() }]));
  for (const file of paths) {
    if (!productSpecPath.test(file) || !exists(file)) return null;
    const owned = componentForOwnedPath(discovery, file);
    if (owned?.area !== 'product') return null;
    const ports = componentPorts(owned.component);
    const explicit = browserSpecPort(file);
    if (explicit && !ports.includes(explicit)) return null;
    if (!ports.length) return null;
    for (const port of explicit ? [explicit] : ports) {
      const scope = selected.get(port);
      if (!scope?.owners.has(owned.component.component)) return null;
      scope.seen.add(owned.component.component);
      scope.files.add(file);
    }
  }
  if ([...selected.values()].some((scope) =>
    !scope.files.size || scope.seen.size !== scope.owners.size)) return null;
  return Object.fromEntries([...selected].map(([port, scope]) => [port, [...scope.files].sort()]));
}
