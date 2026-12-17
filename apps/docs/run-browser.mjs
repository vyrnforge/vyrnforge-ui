import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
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
  const playwright = createRequire(import.meta.url).resolve('@playwright/test/cli');
  const projects = mode === 'all' ? ['chromium', 'firefox', 'webkit'] : [mode];
  for (const project of projects) {
    if (!['chromium', 'firefox', 'webkit'].includes(project)) throw new Error('Unknown browser project: ' + project);
  }

  const env = docsBrowserEnvironment(mode, { ...process.env, ...(process.argv.length > 3 ? { VF_DOCS_BROWSER_FILES: JSON.stringify(process.argv.slice(3)) } : {}) });
  const selection = JSON.parse(env.VF_DOCS_BROWSER_FILES ?? 'null');
  const filters = docsBrowserFilters(selection);
  console.log('Documentation browser scope: ' + (filters.length ? filters.join(', ') : 'full suite'));
  const shard = env.VF_DOCS_SHARD;
  if (shard && (mode !== 'chromium' || selection !== null || !/^[12]\/2$/.test(shard))) {
    throw new Error('documentation shards require the complete Chromium suite');
  }
  execFileSync(process.execPath, [playwright, ...docsBrowserArgs(projects).slice(1), ...(shard ? ['--shard=' + shard] : [])], { stdio: 'inherit', env });
}
