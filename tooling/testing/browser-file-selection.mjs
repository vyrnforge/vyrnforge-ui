import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { browserSpecPort } from './browser-spec-scope.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
export const productSpecPath = /^product\/(?:components|patterns|foundations)\/(?:[\w-]+\/)*[\w-]+\/test\/browser\/tests\/(?:[\w-]+\/)*[\w.-]+\.spec\.mjs$/;
export const repositoryFileExists = (file) => existsSync(path.join(root, file));

export function exactBrowserFileFilters(selection, { label, isSpec, exists = repositoryFileExists }) {
  if (selection === null) return [];
  if (!Array.isArray(selection) || !selection.length ||
      selection.some((file) => typeof file !== 'string' || !isSpec(file))) {
    throw new Error('Invalid ' + label + ' browser file selection');
  }
  // Files deleted after planning must recover to the full selected suite.
  if (selection.some((file) => !exists(file))) return [];
  return [...new Set(selection)].map((file) => new RegExp(
    '(?:^|[/\\\\])' + file.split('/').map((part) => part.replaceAll('.', '\\.')).join('[/\\\\]') + '$',
  ));
}

export function productBrowserSpecFilters(selection, { port, selectedComponents, exists = repositoryFileExists }) {
  return exactBrowserFileFilters(selection, {
    label: 'product',
    exists,
    isSpec(file) {
      if (!productSpecPath.test(file)) return false;
      const owner = file.split('/test/browser/tests/')[0].split('/').at(-1);
      const explicitPort = browserSpecPort(file);
      return selectedComponents.has(owner) && (!explicitPort || explicitPort === port);
    },
  });
}
