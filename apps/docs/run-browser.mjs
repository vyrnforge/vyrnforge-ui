import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function docsBrowserFilters(selection, exists = existsSync) {
  if (selection === null) return [];
  if (!Array.isArray(selection) || !selection.length ||
      selection.some((file) => typeof file !== 'string' || !/^apps\/docs\/test\/browser\/(?:[\w-]+\/)*[\w.-]+\.spec\.mjs$/.test(file))) {
    throw new Error('Invalid documentation browser selection; an empty scope must be skipped by the planner');
  }
  // Deleted specs and uncertain filesystem state recover with the full suite.
  if (selection.some((file) => !exists(file))) return [];
  return [...new Set(selection)].map((file) => file.split('/').map((part) => part.replaceAll('.', '\\.')).join('[/\\\\]') + '
}

export function docsBrowserArgs(projects) {
  return ['playwright', 'test', '--config', 'apps/docs/playwright.config.mjs',
    ...projects.map((project) => '--project=' + project)];
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const mode = process.argv[2] || 'chromium';
  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const projects = mode === 'all' ? ['chromium', 'firefox', 'webkit'] : [mode];
  for (const project of projects) {
    if (!['chromium', 'firefox', 'webkit'].includes(project)) throw new Error(`Unknown browser project: ${project}`);
  }

  const selection = JSON.parse(process.env.VF_DOCS_BROWSER_FILES ?? 'null');
  const filters = docsBrowserFilters(selection);
  console.log('Documentation browser scope: ' + (filters.length ? filters.join(', ') : 'full suite'));
  if (process.env.VF_PLAYWRIGHT_READY !== '1') {
    execFileSync(npx, ['playwright', 'install', '--with-deps', ...projects], { stdio: 'inherit' });
  }
  execFileSync(npx, docsBrowserArgs(projects), { stdio: 'inherit' });
}
);
}

export function docsBrowserArgs(projects, filters) {
  return ['playwright', 'test', '--config', 'apps/docs/playwright.config.mjs',
    ...projects.flatMap((project) => ['--project', project]), '--', ...filters];
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const mode = process.argv[2] || 'chromium';
  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const projects = mode === 'all' ? ['chromium', 'firefox', 'webkit'] : [mode];
  for (const project of projects) {
    if (!['chromium', 'firefox', 'webkit'].includes(project)) throw new Error(`Unknown browser project: ${project}`);
  }

  const selection = JSON.parse(process.env.VF_DOCS_BROWSER_FILES ?? 'null');
  const filters = docsBrowserFilters(selection);
  console.log('Documentation browser scope: ' + (filters.length ? filters.join(', ') : 'full suite'));
  if (process.env.VF_PLAYWRIGHT_READY !== '1') {
    execFileSync(npx, ['playwright', 'install', '--with-deps', ...projects], { stdio: 'inherit' });
  }
  execFileSync(npx, docsBrowserArgs(projects, filters), { stdio: 'inherit' });
}
