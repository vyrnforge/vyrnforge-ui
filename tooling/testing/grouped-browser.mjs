import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { browserBuildProjects } from './browser-build-projects.mjs';
import { retainReport } from './browser-report.mjs';
import { browserExecution } from '../impact/execution-policy.mjs';

const env = process.env;
const scopes = JSON.parse(env.VF_BROWSER_SCOPES ?? 'null');
assert.equal(env.VF_BROWSER_PROFILE, 'chromium');
assert.equal(env.VF_BROWSER_PROJECT, 'chromium');
assert.ok(Array.isArray(scopes));
const normalized = scopes.map(scope => ({ ...scope, components: scope.components.split(',').filter(Boolean) }));
assert.equal(browserExecution({ mode: 'pr', repositoryWide: false, browserScopes: normalized }), 'grouped');
assert.equal(new Set(scopes.map(scope => scope.port)).size, scopes.length, 'duplicate port');
const revision = env.VF_REVISION;
assert.match(revision, /^[0-9a-f]{40}$/);
const root = 'test-results/validation-metrics';
mkdirSync(root, { recursive: true });
const record = (name, value) => writeFileSync(root + '/' + name + '.json', JSON.stringify(value, null, 2) + '\n');
function run(name, args, overrides = {}) {
  const start = performance.now();
  const result = spawnSync('pnpm', args, { stdio: 'inherit', env: { ...env, ...overrides } });
  return { name, durationSeconds: (performance.now() - start) / 1000, result: result.status === 0 ? 'success' : 'failure' };
}
const reused = env.VF_BROWSER_CACHE_HIT === 'true';
const runtime = reused ? { name: 'browser-runtime', durationSeconds: 0, result: 'reused', cacheHit: true } :
  { ...run('browser-runtime', ['exec', 'playwright', 'install', 'chromium']), cacheHit: false };
const deps = runtime.result !== 'failure' ? run('browser-runner-dependencies', ['exec', 'playwright', 'install-deps', 'chromium']) : { name: 'browser-runner-dependencies', result: 'skipped' };
const build = deps.result === 'success' ? run('build-prerequisite', ['exec', 'nx', 'run-many', '-t', 'build', '--projects=' + browserBuildProjects(scopes).join(',')]) : { name: 'build-prerequisite', result: 'skipped' };
record('browser-prerequisites', { schemaVersion: 1, scope: 'browser-prerequisites', revision, browserProfile: 'chromium', execution: 'grouped', metrics: [runtime, deps, build] });
if (build.result !== 'success') throw new Error('Grouped prerequisites failed');
let failed = false;
for (const scope of scopes) {
  const test = run('browser-test', ['exec', 'playwright', 'test', '--project=chromium'], {
    VF_COMPONENT_PORT: scope.port, VF_COMPONENTS: scope.components, VF_COMPONENT_SPEC_FILES: JSON.stringify(scope.files ?? null), VF_BROWSER_FRESH_SERVER: 'true',
  });
  let report = null;
  if (test.result === 'success') {
    try { report = retainReport(scope.port); }
    catch (error) { console.error(error.message); test.result = 'failure'; }
  }
  record('browser-' + scope.port, {
    schemaVersion: 1, scope: 'browser-port', revision, port: scope.port, execution: 'grouped', components: scope.components.split(',').filter(Boolean),
    specFiles: scope.files ?? null, report, cache: { browserRuntimeHit: reused, buildArtifactRestored: false, sameRunnerBuild: true },
    metrics: [test],
  });
  failed ||= test.result !== 'success';
}
if (failed) process.exitCode = 1;
