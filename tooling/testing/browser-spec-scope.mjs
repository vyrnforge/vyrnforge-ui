import { browserPortNames } from '../package-model.mjs';

// Only owner-local product browser specs can declare port applicability.
// Unqualified and unrecognized filenames retain normal owner-wide evidence.
export function browserSpecPort(filePath) {
  if (!/^product\/.*\/test\/browser\/tests\//.test(filePath)) return null;
  const port = /\.([a-z][a-z0-9-]*)\.spec\.mjs$/.exec(filePath)?.[1];
  return browserPortNames.includes(port) ? port : null;
}

export function otherPortSpecGlobs(port) {
  if (!browserPortNames.includes(port)) throw new Error('Unknown browser port: ' + port);
  return browserPortNames.filter((candidate) => candidate !== port)
    .map((candidate) => `**/test/browser/tests/**/*.${candidate}.spec.mjs`);
}
