import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { exactBrowserFileFilters } from '../../tooling/testing/browser-file-selection.mjs';
import { fileURLToPath } from 'node:url';

export function docsBrowserFilters(selection, exists = existsSync) {
  return exactBrowserFileFilters(selection, {
    label: 'documentation',
    isSpec: (file) => /^apps\/docs\/test\/browser\/(?:[\w-]+\/)*[\w.-]+\.spec\.mjs$/.test(file),
    exists,
  }).map((filter) => filter.source);
}

export function docsBrowserArgs(projects) {
  return ['playwright', 'test', '--config', 'apps/docs/playwright.config.mjs',
    ...projects.map((project) => '--project=' + project)];
}

// Full assurance must not inherit a focused suite or a development server.
export function docsBrowserEnvironment(mode, env = process.env) {
  return mode === 'all'
    ? { ...env, VF_DOCS_BROWSER_FILES: 'null', VF_BROWSER_FRESH_SERVER: 'true' }
    : env;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const mode = process.argv[2] || 'chromium';
  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const projects = mode === 'all' ? ['chromium', 'firefox', 'webkit'] : [mode];
  for (const project of projects) {
    if (!['chromium', 'firefox', 'webkit'].includes(project)) throw new Error('Unknown browser project: ' + project);
  }

  const env = docsBrowserEnvironment(mode);
  const selection = JSON.parse(env.VF_DOCS_BROWSER_FILES ?? 'null');
  const filters = docsBrowserFilters(selection);
  console.log('Documentation browser scope: ' + (filters.length ? filters.join(', ') : 'full suite'));
  if (env.VF_PLAYWRIGHT_READY !== '1') {
    execFileSync(npx, ['playwright', 'install', '--with-deps', ...projects], { stdio: 'inherit', env });
  }
  const shard = env.VF_DOCS_SHARD;
  if (shard && (mode !== 'chromium' || selection !== null || !/^[12]\/2$/.test(shard))) {
    throw new Error('documentation shards require the complete Chromium suite');
  }
  execFileSync(npx, [...docsBrowserArgs(projects), ...(shard ? ['--shard=' + shard] : [])], { stdio: 'inherit', env });
}
