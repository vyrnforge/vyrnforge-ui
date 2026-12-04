import { test } from 'vitest';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { productBrowserSpecFilters } from './browser-file-selection.mjs';
import { createSemanticImpact } from '../impact/plan.mjs';
import { impactProductView } from '../product/product-graph-view.mjs';

// These cases classify a stable repository snapshot. Filesystem discovery is
// independently tested; do not reconstruct the same graph for every scenario.
const discovery = impactProductView();
const planFor = (paths, options = {}) => createSemanticImpact(paths, { discovery, ...options });

const root = 'product/components/application-structures/app-shell/test/browser/tests/';
const privacy = root + 'privacy.react.spec.mjs';
const app = root + 'app-shell.spec.mjs';
const options = { port: 'react', selectedComponents: new Set(['app-shell']), exists: () => true };

test('isolated existing browser specs retain fixture owners and narrow actual file collection per port', () => {
  for (const mode of ['pr', 'main', 'local']) {
    const plan = planFor([privacy], { mode });
    assert.deepEqual(plan.browserScopes, [{ port: 'react', components: ['app-shell'] }]);
    assert.deepEqual(plan.browserSpecFiles, { react: [privacy] });
    assert.equal(plan.selectors.componentLintOnly, true);
  }
  const mixedPorts = planFor([privacy, app]);
  for (const scope of mixedPorts.browserScopes) {
    assert.deepEqual(mixedPorts.browserSpecFiles[scope.port], scope.port === 'react' ? [app, privacy] : [app]);
  }
});

test('missing/deleted spec, mixed fixture/contract/source/helper, unknown owner and broad plans retain full selected suites', () => {
  for (const paths of [[root + 'deleted.react.spec.mjs'], [privacy, root + 'deleted.spec.mjs'], [privacy, 'product/components/application-structures/app-shell/test/browser/fixtures.mjs'], [privacy, 'product/_test-support/native-controls/native-control-contract.mjs'], [privacy, 'unknown/file']]) {
    assert.equal(planFor(paths).browserSpecFiles, null);
  }
  for (const options of [{ mode: 'scheduled' }, { mode: 'release' }, { mode: 'main', forceBroad: true }]) {
    assert.equal(planFor([privacy], options).browserSpecFiles, null);
  }
});

test('product matcher rejects wrong owner/port, invalid paths and empty scopes; missing file recovers broadly', () => {
  const [filter] = productBrowserSpecFilters([privacy, privacy], options);
  assert.ok(filter.test('/checkout/' + privacy));
  assert.ok(filter.test('C:\\checkout\\' + privacy.replaceAll('/', '\\')));
  assert.ok(!filter.test('/checkout/' + privacy.replace('.spec', 'Xspec')));
  assert.ok(!filter.test('/checkout/extra-' + privacy));
  assert.ok(!filter.test('/checkout/' + privacy + '.backup'));
  assert.deepEqual(productBrowserSpecFilters(null, options), []);
  assert.deepEqual(productBrowserSpecFilters([privacy], { ...options, exists: () => false }), []);
  for (const files of [[], 'all', [root + '../other.spec.mjs'], [root + 'other.vue.spec.mjs'], ['product/components/group/other/test/browser/tests/other.spec.mjs']]) {
    assert.throws(() => productBrowserSpecFilters(files, options), /Invalid product browser file selection/);
  }
});

test('Playwright actually collects only the selected React file, and broad Web discovery omits React-only files', () => {
  const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
  function list(port, files) {
    return execFileSync(pnpm, ['exec', 'playwright', 'test', '--project=chromium', '--list'], {
      encoding: 'utf8',
      env: { ...process.env, VF_COMPONENT_PORT: port, VF_COMPONENTS: 'app-shell', VF_COMPONENT_SPEC_FILES: JSON.stringify(files), CI: 'true' },
      timeout: 25_000,
    });
  }
  const listed = list('react', [privacy]);
  assert.match(listed, /privacy\.react\.spec\.mjs:\d+/);
  assert.match(listed, /Total: 1 test in 1 file/);
  const broadWeb = list('web', null);
  assert.match(broadWeb, /app-shell\.spec\.mjs:\d+/);
  assert.doesNotMatch(broadWeb, /\.react\.spec\.mjs:\d+/);
}, 60_000);
