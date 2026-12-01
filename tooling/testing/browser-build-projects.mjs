import { fileURLToPath } from 'node:url';
import { browserPortNames, publicPackageNames } from '../package-model.mjs';

// The browser fixtures consume Core, shared Web CSS and the optional icon catalog.
// Nx owns dependency closure and build ordering; this function only selects roots.
export function browserBuildProjects(scopes) {
  if (!Array.isArray(scopes) || scopes.length === 0) {
    throw new Error('Browser build preparation requires non-empty port scopes');
  }
  const selected = new Set(['core', 'web', 'icons']);
  for (const scope of scopes) {
    if (!browserPortNames.includes(scope?.port)) {
      throw new Error('Unsupported browser build port: ' + scope?.port);
    }
    selected.add(scope.port);
  }
  return publicPackageNames.filter((name) => selected.has(name)).map((name) => '@vyrnforge/' + name);
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const scopes = JSON.parse(process.env.VF_BROWSER_SCOPES ?? 'null');
  console.log(browserBuildProjects(scopes).join(','));
}
