import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'vitest';
import { createSemanticImpact } from './plan.mjs';
import { impactProductView } from '../product/product-graph-view.mjs';
import { resolveBrowserSupportOwners, findBrowserSupportOwners, resolveOwnerSsrPackages, findOwnerSsrPackages, findNativeSsrPackages } from './test-support.mjs';
import { browserSpecPort, otherPortSpecGlobs } from '../testing/browser-spec-scope.mjs';

// These cases classify a stable repository snapshot. Filesystem discovery is
// independently tested; do not reconstruct the same graph for every scenario.
const discovery = impactProductView();
const planFor = (paths, options = {}) => createSemanticImpact(paths, { discovery, ...options });

function hasReason(plan, scope) {
  return plan.reasons.some((reason) => reason.scope === scope);
}

function selectedScope(plan, scope, owner = null) {
  return plan.validationScopes.some((entry) => entry.scope === scope && entry.selected && (owner === null || entry.owner === owner));
}

test('Core collection navigation fans to discovered component/conformance consumers without unrelated Native docs evidence', () => {
  const impact = createSemanticImpact(['product/capabilities/collection-navigation/core/index.ts']);
  assert.ok(impact.ownedUnits.includes('capability:collection-navigation'));
  assert.ok(impact.packages.includes('core'));
  assert.ok(impact.components.includes('tabs'));
  for (const port of ['react', 'angular', 'vue', 'elements']) assert.ok(impact.browserPorts.includes(port));
  assert.equal(impact.selectors.browserRequired, true);
  assert.equal(impact.selectors.docsRequired, false);
  assert.equal(impact.orchestration, 'nx');
  assert.ok(hasReason(impact, 'unit:capability:collection-navigation'));
  assert.equal(hasReason(impact, 'evidence:docs'), false);
  assert.ok(selectedScope(impact, 'pure-core', 'capability:collection-navigation'));
  assert.ok(impact.executionPrerequisites.includes('browser-runtime'));
});

test('React-only referenced component selects React port and its actual documentation consumer', () => {
  const impact = planFor(['product/components/interactive-controls/button/react/index.ts']);
  assert.deepEqual(impact.components, ['button', 'settings-navigation']);
  assert.deepEqual(impact.browserPorts, ['react']);
  assert.deepEqual(impact.browserScopes, [{ port: 'react', components: ['button', 'settings-navigation'] }]);
  assert.ok(impact.packages.includes('react'));
  assert.equal(impact.browserPorts.includes('angular'), false);
  assert.equal(impact.browserPorts.includes('vue'), false);
  assert.equal(impact.selectors.packageArtifactsRequired, false);
  assert.deepEqual(impact.packageArtifactPackages, []);
  assert.equal(impact.selectors.docsRequired, true);
  assert.equal(hasReason(impact, 'evidence:docs'), true);
  assert.ok(selectedScope(impact, 'port-integration', 'react'));
  assert.ok(selectedScope(impact, 'type-level', 'react'));
  assert.ok(selectedScope(impact, 'browser-behavior', 'react'));
  assert.ok(impact.executionPrerequisites.includes('fixture:react:button'));
});

test('generic React package fallback selects its genuine documentation consumer', () => {
  const impact = planFor(['packages/react/src/internal/example.ts']);
  assert.ok(impact.packages.includes('react'));
  assert.equal(impact.selectors.docsRequired, true);
  assert.equal(impact.selectors.browserRequired, true);
  assert.ok(impact.browserPorts.includes('react'));
  assert.equal(hasReason(impact, 'evidence:docs'), true);
  assert.ok(hasReason(impact, 'port:react'));
});

test('canonical Tabs evidence fans across every implemented Tabs surface', () => {
  const impact = planFor(['product/components/composite-widgets/disclosure-view-switching/tabs/accessibility.json']);
  assert.deepEqual(impact.components, ['settings-navigation', 'tabs']);
  for (const port of ['web', 'react', 'angular', 'vue', 'elements']) assert.ok(impact.browserPorts.includes(port));
  for (const scope of impact.browserScopes) assert.deepEqual(scope.components, scope.port === 'react' ? ['settings-navigation', 'tabs'] : ['tabs']);
  assert.equal(impact.selectors.browserRequired, true);
  assert.ok(selectedScope(impact, 'cross-port-conformance', 'tabs'));
});

test('Web component CSS selects its real ports, referenced React task, visual and Native docs evidence', () => {
  const impact = planFor(['product/components/interactive-controls/button/web/button.css']);
  assert.deepEqual(impact.components, ['button', 'settings-navigation']);
  assert.ok(impact.semanticEvidence.includes('visual'));
  assert.equal(impact.selectors.browserRequired, true);
  assert.equal(impact.selectors.docsRequired, true);
  assert.equal(impact.selectors.packageArtifactsRequired, false);
  assert.deepEqual(impact.browserPorts, ['web', 'react', 'angular', 'vue']);
  assert.equal(impact.browserPorts.includes('elements'), false);
  for (const scope of impact.browserScopes) assert.deepEqual(scope.components, scope.port === 'react' ? ['button', 'settings-navigation'] : ['button']);
  assert.ok(selectedScope(impact, 'visual-regression'));
});

test('React package manifest changes select packed contract plus its genuine documentation consumer', () => {
  const impact = planFor(['packages/react/package.json']);
  assert.deepEqual(impact.packages, ['react']);
  assert.equal(impact.selectors.packageArtifactsRequired, true);
  assert.deepEqual(impact.packageArtifactPackages, ['react']);
  assert.equal(impact.selectors.browserRequired, false);
  assert.equal(impact.selectors.docsRequired, true);
  assert.ok(hasReason(impact, 'package:react'));
  assert.equal(hasReason(impact, 'evidence:docs'), true);
  assert.ok(selectedScope(impact, 'package-public-entrypoint', 'react'));
  assert.ok(selectedScope(impact, 'consumer-validation', 'react'));
});

test('semantic token changes fan to Web-backed consumers and visual evidence', () => {
  const impact = planFor(['packages/web/src/styles/tokens.css']);
  assert.ok(impact.components.includes('button'));
  assert.ok(impact.components.includes('tabs'));
  assert.ok(impact.semanticEvidence.includes('visual'));
  assert.equal(impact.selectors.browserRequired, true);
  assert.equal(impact.selectors.docsRequired, true);
  assert.equal(impact.selectors.packageArtifactsRequired, false);
  for (const port of ['web', 'react', 'angular', 'vue', 'elements']) assert.ok(impact.browserPorts.includes(port));
});

test('known docs promotion workflow has narrow docs ownership', () => {
  const impact = planFor(['.github/workflows/docs-pages.yml']);
  assert.equal(impact.repositoryWide, false);
  assert.equal(impact.selectors.docsRequired, true);
  assert.equal(impact.selectors.browserRequired, false);
  assert.equal(impact.selectors.packageArtifactsRequired, false);
  assert.equal(impact.selectors.releaseRequired, false);
  assert.deepEqual(impact.unknownPaths, []);
});

test('known repository retention workflow and tooling do not select unrelated product evidence', () => {
  for (const file of ['.github/workflows/actions-retention.yml', 'tooling/ci/retention-cleanup.mjs',
    'tooling/ci/github-api.mjs', 'tooling/ci/github-api.test.mjs', 'tooling/ci/run-retention-batches.mjs',
    'tooling/ci/run-retention-batches.test.mjs']) {
    const impact = planFor([file]);
    assert.equal(impact.repositoryWide, false);
    assert.equal(impact.selectors.docsRequired, false);
    assert.equal(impact.selectors.browserRequired, false);
    assert.equal(impact.selectors.packageArtifactsRequired, false);
    assert.equal(impact.selectors.releaseRequired, false);
    assert.deepEqual(impact.unknownPaths, []);
  }
});

test('unknown workflow paths fail closed instead of inheriting narrow workflow ownership', () => {
  const impact = planFor(['.github/workflows/new-unknown-validation.yml']);
  assert.deepEqual(impact.unknownPaths, ['.github/workflows/new-unknown-validation.yml']);
  assert.equal(impact.repositoryWide, true);
  assert.equal(impact.selectors.packageArtifactsRequired, true);
  assert.equal(impact.selectors.browserRequired, true);
  assert.equal(impact.selectors.docsRequired, true);
  assert.equal(impact.selectors.releaseRequired, true);
});

test('impact infrastructure validates itself and broadens conservatively', () => {
  const impact = planFor(['tooling/impact/plan.mjs']);
  assert.equal(impact.repositoryWide, true);
  assert.ok(impact.semanticEvidence.includes('impact'));
  assert.equal(impact.selectors.packageArtifactsRequired, true);
  assert.equal(impact.selectors.browserRequired, true);
  assert.equal(impact.selectors.docsRequired, true);
  assert.equal(impact.selectors.releaseRequired, true);
  assert.equal(impact.orchestration, 'nx');
  assert.ok(selectedScope(impact, 'impact-engine'));
});

test('unknown paths fail closed to broad evidence', () => {
  const impact = planFor(['mystery/new-root.txt']);
  assert.deepEqual(impact.unknownPaths, ['mystery/new-root.txt']);
  assert.equal(impact.repositoryWide, true);
  assert.equal(impact.selectors.packageArtifactsRequired, true);
  assert.equal(impact.selectors.browserRequired, true);
  assert.equal(impact.selectors.docsRequired, true);
  assert.equal(impact.selectors.releaseRequired, true);
});

test('scheduled and release modes are explicit broad safety nets without a second task graph', () => {
  for (const mode of ['scheduled', 'release']) {
    const impact = planFor([], { mode });
    assert.equal(impact.mode, mode);
    assert.equal(impact.repositoryWide, true);
    assert.equal(impact.orchestration, 'nx');
    assert.equal(impact.selectors.packageArtifactsRequired, true);
    assert.equal(impact.selectors.browserRequired, true);
    assert.equal(impact.selectors.docsRequired, true);
    assert.equal(impact.selectors.releaseRequired, true);
    assert.ok(impact.browserScopes.length > 0);
    assert.ok(impact.packageArtifactPackages.length > 0);
  }
});

test('Changesets select release-intent evidence without fabricating package/browser/docs impact', () => {
  const impact = planFor(['.changeset/example.md']);
  assert.equal(impact.selectors.releaseRequired, true);
  assert.equal(impact.selectors.packageArtifactsRequired, false);
  assert.equal(impact.selectors.browserRequired, false);
  assert.equal(impact.selectors.docsRequired, false);
  assert.equal(impact.repositoryWide, false);
  assert.ok(selectedScope(impact, 'release-intent'));
});

test('archived legacy package changes do not request current Native docs evidence', () => {
  const impact = planFor(['packages/legacy/archive/root/package-lock.json']);
  assert.equal(impact.selectors.docsRequired, false);
  assert.equal(impact.repositoryWide, false);
});

test('validation scopes keep selected evidence separate from execution prerequisites', () => {
  const impact = planFor(['product/components/interactive-controls/button/react/index.ts']);
  assert.ok(impact.validationScopes.some((scope) => scope.selected === false));
  assert.ok(impact.executionPrerequisites.includes('dependencies'));
  assert.ok(impact.executionPrerequisites.includes('build:react'));
  assert.equal(impact.executionPrerequisites.some((value) => value.startsWith('pnpm ')), false);
});

test('accepted API report changes select only the affected packed package contracts', () => {
  const ports = ['angular', 'elements', 'react', 'vue'];
  const impact = planFor(ports.map((port) => `packages/${port}/etc/${port}.api.md`));
  assert.deepEqual(impact.packageArtifactPackages, ports);
  assert.equal(impact.selectors.packageArtifactsRequired, true);
  assert.equal(impact.selectors.browserRequired, false);
  assert.equal(impact.repositoryWide, false);
  for (const port of ports) {
    assert.ok(selectedScope(impact, 'package-public-entrypoint', port));
    assert.ok(selectedScope(impact, 'consumer-validation', port));
  }
  assert.equal(planFor(['packages/react/etc/README.md']).selectors.packageArtifactsRequired, false);
});

test('accepted subpath reports select packed contracts even for retired entrypoint names', () => {
  for (const [name, subpath] of [['core', 'retired-typeahead'], ['web', 'theme'], ['react', 'rating']]) {
    const impact = planFor([`packages/${name}/etc/${name}.subpath.${subpath}.api.md`]);
    assert.deepEqual(impact.packageArtifactPackages, [name]);
    assert.equal(impact.selectors.packageArtifactsRequired, true);
    assert.equal(impact.selectors.browserRequired, false);
    assert.equal(impact.repositoryWide, false);
  }
  assert.equal(planFor(['packages/react/etc/vue.subpath.rating.api.md']).selectors.packageArtifactsRequired, false);
});

test('API report evidence composes with narrow component browser evidence', () => {
  const impact = planFor([
    'product/components/composite-widgets/choice-value/rating/react/index.ts',
    'packages/react/etc/react.api.md',
  ]);
  assert.deepEqual(impact.packageArtifactPackages, ['react']);
  assert.deepEqual(impact.browserScopes, [{ port: 'react', components: ['rating'] }]);
  assert.equal(impact.repositoryWide, false);
});

test('application structure source ownership selects the same component and public surfaces', () => {
  const impact = planFor(['product/components/application-structures/app-shell/web/app-shell.css']);
  assert.deepEqual(impact.components, ['app-shell', 'settings-navigation']);
  assert.deepEqual(impact.browserPorts, ['web', 'react', 'angular', 'vue', 'elements']);
  assert.ok(impact.semanticEvidence.includes('visual'));
  assert.equal(impact.selectors.docsRequired, true);
  assert.equal(impact.unknownPaths.length, 0);
});

test('a retired source deletion and its new destination never underselect evidence', () => {
  const oldPath = 'product/components/complex-ui/app-shell/web/app-shell.css';
  const newPath = 'product/components/application-structures/app-shell/web/app-shell.css';
  const impact = planFor([oldPath, newPath]);
  assert.ok(impact.components.includes('app-shell'));
  assert.ok(impact.unknownPaths.includes(oldPath));
  assert.ok(impact.selectors.browserRequired);
  assert.ok(impact.selectors.docsRequired);
  assert.ok(impact.selectors.packageArtifactsRequired);
});

test('pattern evidence changes select only its React browser owner', () => {
  for (const file of [
    'product/patterns/settings-navigation/pattern.json',
    'product/patterns/settings-navigation/test/browser/tests/settings-navigation.spec.mjs',
  ]) {
    const impact = planFor([file]);
    assert.deepEqual(impact.browserScopes, [{ port: 'react', components: ['settings-navigation'] }]);
    assert.deepEqual(impact.unknownPaths, []);
  }
});

test('real React AppShell dependency selects pattern, unrelated evidence and Angular source do not', () => {
  const react = planFor(['product/components/application-structures/app-shell/react/index.ts']);
  assert.ok(react.browserScopes.some((scope) =>
    scope.port === 'react' && scope.components.includes('settings-navigation')));
  const unrelated = planFor(['product/components/application-structures/app-shell/test/browser/tests/optional-navigation.spec.mjs']);
  assert.ok(unrelated.components.includes('app-shell'));
  assert.equal(unrelated.components.includes('settings-navigation'), false);
  const angular = planFor(['product/components/application-structures/app-shell/angular/index.ts']);
  assert.equal(angular.components.includes('settings-navigation'), false);
});

test('unknown and broad safety nets include pattern-owned browser evidence', () => {
  for (const impact of [
    planFor(['mystery/new-root.txt']),
    planFor([], { mode: 'scheduled' }),
    planFor([], { mode: 'release' }),
  ]) {
    assert.ok(impact.browserScopes.some((scope) =>
      scope.port === 'react' && scope.components.includes('settings-navigation')));
  }
});

test('Reference page and docs tooling edits do not select component execution', () => {
  for (const changedPath of [
    'apps/docs/native.css',
    'documentation/README.md',
    'tooling/docs/framework-documentation.mjs',
    'product/components/interactive-controls/button/docs/README.md',
    'product/components/interactive-controls/button/examples/button-react.tsx',
  ]) {
    const impact = planFor([changedPath]);
    assert.equal(impact.selectors.docsRequired, true, changedPath);
    assert.equal(impact.selectors.componentsRequired, false, changedPath);
    assert.equal(impact.selectors.browserRequired, false, changedPath);
    assert.equal(impact.selectors.packageArtifactsRequired, false, changedPath);
    assert.equal(impact.repositoryWide, false, changedPath);
    assert.deepEqual(impact.unknownPaths, [], changedPath);
  }
});

test('component, mixed, shared and unknown changes select the correct independently gated lanes', () => {
  const component = planFor([
    'product/components/interactive-controls/button/angular/index.ts',
  ]);
  assert.equal(component.selectors.componentsRequired, true);
  // Public documentation measurements now depend on the built Angular surface.
  assert.equal(component.selectors.docsRequired, true);

  const mixed = planFor([
    'apps/docs/native.css',
    'product/components/interactive-controls/button/angular/index.ts',
  ]);
  assert.equal(mixed.selectors.componentsRequired, true);
  assert.equal(mixed.selectors.docsRequired, true);

  for (const changedPath of ['pnpm-lock.yaml', 'tooling/impact/classify.mjs', 'unclassified/new-path.txt']) {
    const impact = planFor([changedPath]);
    assert.equal(impact.selectors.componentsRequired, true, changedPath);
    assert.equal(impact.selectors.docsRequired, true, changedPath);
    assert.equal(impact.repositoryWide, true, changedPath);
  }

  const releaseOnly = planFor(['.changeset/docs-only-example.md']);
  assert.equal(releaseOnly.selectors.componentsRequired, false);
  assert.equal(releaseOnly.selectors.docsRequired, false);
  assert.equal(releaseOnly.selectors.releaseRequired, true);
});





test('composite-widget formatting follows its owner, including documentation-only changes', () => {
  for (const path of ['product/components/composite-widgets/collection-selection/combobox/docs/index.md', 'product/components/composite-widgets/collection-selection/combobox/react/index.ts', 'pnpm-lock.yaml', 'unclassified/new-path.txt']) {
    assert.equal(planFor([path]).selectors.compositeFormattingRequired, true, path);
  }
  for (const path of ['apps/docs/native.css', 'product/components/interactive-controls/button/angular/index.ts']) {
    assert.equal(planFor([path]).selectors.compositeFormattingRequired, false, path);
  }
  for (const mode of ['scheduled', 'release']) {
    assert.equal(planFor([], { mode }).selectors.compositeFormattingRequired, true, mode);
  }
});

test('retention evidence follows the actual tooling test scope', () => {
  const retentionFile = 'tooling/ci/run-retention-batches.test.mjs';
  for (const path of ['.github/workflows/actions-retention.yml', 'tooling/ci/retention-cleanup.mjs', retentionFile]) {
    const plan = planFor([path]);
    assert.ok(plan.toolingTestFiles === null || plan.toolingTestFiles.includes(retentionFile), path);
    assert.equal(plan.repositoryWide, false, path);
    assert.equal(plan.selectors.browserRequired, false, path);
  }
  for (const path of ['apps/docs/native.css', 'product/components/interactive-controls/button/angular/index.ts']) {
    const selected = planFor([path]).toolingTestFiles;
    assert.ok(selected && !selected.includes(retentionFile), path);
  }
  for (const path of ['pnpm-lock.yaml', 'unclassified/new-path.txt']) {
    assert.equal(planFor([path]).toolingTestFiles, null, path);
  }
  for (const mode of ['scheduled', 'release']) {
    assert.equal(planFor([], { mode }).toolingTestFiles, null, mode);
  }
});

test('isolated documentation test edits select only their actual browser evidence and no deployment', () => {
  const source = 'apps/docs/test/source/react-guide-policy.test.mjs';
  const browser = 'apps/docs/test/browser/component-playground.spec.mjs';
  const second = 'apps/docs/test/browser/native-docs.spec.mjs';
  const sourceOnly = planFor([source]);
  assert.equal(sourceOnly.selectors.docsRequired, true);
  assert.equal(sourceOnly.selectors.docsBrowserRequired, false);
  assert.equal(sourceOnly.selectors.docsDeployRequired, false);
  assert.deepEqual(sourceOnly.docsBrowserFiles, []);
  assert.deepEqual(sourceOnly.docsSourceTestFiles, [source]);
  assert.deepEqual(planFor([browser]).docsSourceTestFiles, []);
  for (const file of [
    'apps/docs/measurement-callout-routing.test.mjs',
    'apps/docs/src/react/features/developer-studio/measurements/inspection.test.mjs',
  ]) {
    const plan = planFor([file]);
    assert.equal(plan.selectors.docsRequired, true, file);
    assert.equal(plan.selectors.docsDeployRequired, false, file);
    assert.equal(plan.selectors.docsBrowserRequired, false, file);
    assert.deepEqual(plan.docsBrowserFiles, [], file);
    assert.deepEqual(plan.docsSourceTestFiles, [file], file);
  }
  // Deleting or renaming evidence cannot silently skip the old coverage.
  for (const file of ['apps/docs/test/source/deleted.test.mjs', 'apps/docs/test/browser/deleted.spec.mjs']) {
    const plan = planFor([source, file]);
    assert.equal(plan.docsBrowserFiles, null, file);
    assert.equal(plan.docsSourceTestFiles, null, file);
    assert.equal(plan.selectors.docsBrowserRequired, true, file);
    assert.equal(plan.selectors.docsDeployRequired, false, file);
  }
  const tests = planFor([source, second, browser, browser]);
  assert.equal(tests.selectors.docsBrowserRequired, true);
  assert.equal(tests.selectors.docsDeployRequired, false);
  assert.deepEqual(tests.docsBrowserFiles, [browser, second]);
  assert.deepEqual(tests.docsSourceTestFiles, [source]);
  assert.deepEqual(planFor([source, 'apps/docs/measurement-callout-routing.test.mjs', source]).docsSourceTestFiles, ['apps/docs/measurement-callout-routing.test.mjs', source]);
  for (const other of ['apps/docs/native.css', 'apps/docs/test/browser/shared-helper.mjs', 'apps/docs/playwright.config.mjs', 'product/components/interactive-controls/button/react/index.ts', 'unclassified/new.txt']) {
    const plan = planFor([browser, other]);
    assert.equal(plan.docsBrowserFiles, null, other);
    assert.equal(plan.docsSourceTestFiles, null, other);
    assert.equal(plan.selectors.docsBrowserRequired, true, other);
    assert.equal(plan.selectors.docsDeployRequired, true, other);
  }
});

test('audited pure docs test leaves retain lint and exact unit evidence without generated build prerequisites', () => {
  const pure = [
    'apps/docs/measurement-callout-routing.test.mjs',
    'apps/docs/playground-config.test.mjs',
    'apps/docs/src/react/features/developer-studio/components/source-tokens.test.mjs',
    'apps/docs/src/react/features/developer-studio/measurements/inspection.test.mjs',
    'apps/docs/src/react/features/developer-studio/state/configuration.test.mjs',
  ];
  const tooling = 'tooling/testing/browser-file-selection.test.mjs';
  for (const mode of ['pr', 'main', 'local']) {
    for (const file of pure) {
      const plan = planFor([file], { mode });
      assert.equal(plan.selectors.docsRequired, true, file);
      assert.equal(plan.selectors.docsBuildRequired, false, file);
      assert.equal(plan.selectors.docsBrowserRequired, false, file);
      assert.equal(plan.selectors.docsDeployRequired, false, file);
      assert.deepEqual(plan.docsSourceTestFiles, [file]);
      assert.ok(!plan.executionPrerequisites.includes('docs-build-inputs'));
    }
    const mixed = planFor([...pure, tooling], { mode });
    assert.equal(mixed.selectors.docsBuildRequired, false);
    assert.deepEqual(mixed.docsSourceTestFiles, [...pure].sort());
  }
  for (const other of [
    'apps/docs/test/source/browser-selection.test.mjs',
    'apps/docs/test/source/playground-source.test.mjs',
    'apps/docs/test/source/deleted.test.mjs',
    'apps/docs/test/browser/component-playground.spec.mjs',
    'apps/docs/playground-config.mjs',
    'pnpm-lock.yaml',
  ]) {
    const plan = planFor([pure[0], other]);
    assert.equal(plan.selectors.docsBuildRequired, true, other);
    assert.ok(plan.executionPrerequisites.includes('docs-build-inputs'), other);
  }
  for (const options of [{ mode: 'scheduled' }, { mode: 'release' }, { mode: 'main', forceBroad: true }]) {
    assert.equal(planFor(pure, options).selectors.docsBuildRequired, true);
  }
  assert.equal(planFor([tooling]).selectors.docsBuildRequired, false);
});

test('independent product and documentation leaf evidence composes without promotion or unrelated scopes', () => {
  const product = 'product/components/interactive-controls/button/test/browser/tests/button.spec.mjs';
  const browser = 'apps/docs/test/browser/component-playground.spec.mjs';
  const source = 'apps/docs/test/source/react-guide-policy.test.mjs';
  const productOnly = planFor([product]);
  assert.ok(productOnly.browserSpecFiles);
  for (const docs of [[browser], [source], [source, browser]]) {
    const plan = planFor([product, ...docs]);
    assert.equal(plan.selectors.componentLintOnly, true);
    assert.equal(plan.selectors.componentsRequired, true);
    assert.equal(plan.selectors.docsRequired, true);
    assert.equal(plan.selectors.docsDeployRequired, false);
    assert.equal(plan.selectors.docsBrowserRequired, docs.includes(browser));
    assert.deepEqual(plan.docsBrowserFiles, docs.includes(browser) ? [browser] : []);
    assert.deepEqual(plan.docsSourceTestFiles, docs.includes(source) ? [source] : []);
    assert.deepEqual(plan.browserScopes, productOnly.browserScopes);
    assert.deepEqual(plan.browserSpecFiles, productOnly.browserSpecFiles);
  }
  for (const missing of [
    'apps/docs/test/browser/deleted.spec.mjs',
    'product/components/interactive-controls/button/test/browser/tests/deleted.spec.mjs',
  ]) {
    const plan = planFor([product, browser, missing]);
    assert.equal(plan.docsBrowserFiles, null, missing);
    assert.equal(plan.browserSpecFiles, null, missing);
    assert.equal(plan.selectors.docsDeployRequired, false, missing);
  }
  for (const other of [
    'apps/docs/native.css',
    'apps/docs/test/browser/shared-helper.mjs',
    'product/components/interactive-controls/button/test/browser/fixtures.mjs',
    'product/components/interactive-controls/button/react/index.ts',
    'packages/react/test/components/button/ssr.test.mjs',
    'unknown/test/browser/tests/example.spec.mjs',
  ]) {
    const plan = planFor([product, browser, other]);
    assert.equal(plan.docsBrowserFiles, null, other);
    assert.equal(plan.browserSpecFiles, null, other);
    assert.equal(plan.selectors.docsDeployRequired, true, other);
  }
});

test('existing tooling leaf tests compose with docs and product evidence without widening collection or promotion', () => {
  const tooling = 'tooling/testing/browser-file-selection.test.mjs';
  const source = 'apps/docs/test/source/browser-selection.test.mjs';
  const browser = 'apps/docs/test/browser/component-playground.spec.mjs';
  const product = 'product/components/interactive-controls/button/test/browser/tests/button.spec.mjs';
  const productOnly = planFor([product]);
  assert.ok(productOnly.browserSpecFiles);
  for (const mode of ['pr', 'main', 'local']) {
    const options = { mode };
    const unit = planFor([tooling, source], options);
    assert.equal(unit.repositoryWide, false);
    assert.equal(unit.selectors.docsRequired, true);
    assert.equal(unit.selectors.docsBrowserRequired, false);
    assert.equal(unit.selectors.docsDeployRequired, false);
    assert.deepEqual(unit.docsBrowserFiles, []);
    assert.deepEqual(unit.docsSourceTestFiles, [source]);
    assert.equal(unit.selectors.componentsRequired, false);
    assert.ok(unit.toolingTestFiles.includes(tooling));

    const productAndTooling = planFor([product, tooling], options);
    assert.equal(productAndTooling.selectors.componentLintOnly, true);
    assert.equal(productAndTooling.selectors.docsRequired, false);
    assert.deepEqual(productAndTooling.browserScopes, productOnly.browserScopes);
    assert.deepEqual(productAndTooling.browserSpecFiles, productOnly.browserSpecFiles);

    const mixed = planFor([tooling, source, browser, product], options);
    assert.equal(mixed.selectors.componentLintOnly, true);
    assert.equal(mixed.selectors.docsBrowserRequired, true);
    assert.equal(mixed.selectors.docsDeployRequired, false);
    assert.deepEqual(mixed.docsBrowserFiles, [browser]);
    assert.deepEqual(mixed.docsSourceTestFiles, [source]);
    assert.deepEqual(mixed.browserScopes, productOnly.browserScopes);
    assert.deepEqual(mixed.browserSpecFiles, productOnly.browserSpecFiles);
    assert.ok(mixed.toolingTestFiles.includes(tooling));
  }

  for (const file of ['tooling/testing/deleted.test.mjs', 'tooling/testing/browser-file-selection.mjs', 'apps/docs/native.css']) {
    const plan = planFor([source, tooling, file]);
    assert.equal(plan.docsBrowserFiles, null, file);
    assert.equal(plan.selectors.docsBrowserRequired, true, file);
  }
  const deleted = planFor([source, 'tooling/testing/deleted.test.mjs']);
  assert.equal(deleted.repositoryWide, true);
  for (const mode of ['scheduled', 'release']) {
    const plan = planFor([tooling, source, browser, product], { mode });
    assert.equal(plan.repositoryWide, true);
    assert.equal(plan.docsBrowserFiles, null);
    assert.equal(plan.docsSourceTestFiles, null);
    assert.equal(plan.browserSpecFiles, null);
  }
});

test('React-private Studio source omits only the Native-only browser suite', () => {
  const source = 'apps/docs/src/react/features/developer-studio/components/PropertyInspector.tsx';
  const nestedTest = 'apps/docs/src/react/features/developer-studio/measurements/inspection.test.mjs';
  const plan = planFor([source, nestedTest]);
  assert.equal(plan.selectors.docsRequired, true);
  assert.equal(plan.selectors.docsDeployRequired, true);
  assert.equal(plan.selectors.docsBrowserRequired, true);
  const expected = readdirSync('apps/docs/test/browser', { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith('.spec.mjs'))
    .map(entry => path.join(entry.parentPath, entry.name).split(path.sep).join('/'))
    .filter(file => file !== 'apps/docs/test/browser/native-docs.spec.mjs').sort();
  assert.deepEqual(plan.docsBrowserFiles, expected);
  assert.ok(plan.docsBrowserFiles.includes('apps/docs/test/browser/react-component-families.spec.mjs'));
  assert.ok(plan.docsBrowserFiles.includes('apps/docs/test/browser/loading-collection.spec.mjs'));
  for (const other of [
    'apps/docs/native.css',
    'apps/docs/react-reference.mjs',
    'apps/docs/test/browser/native-docs.spec.mjs',
    'product/components/interactive-controls/button/docs/studio.json',
    'apps/docs/src/react/features/developer-studio/components/Deleted.tsx',
    'apps/docs/src/react/features/developer-studio/unknown.txt',
  ]) {
    assert.equal(planFor([source, other]).docsBrowserFiles, null, other);
  }
  assert.equal(planFor([source], { mode: 'scheduled' }).docsBrowserFiles, null);
  assert.equal(planFor([source], { mode: 'release' }).docsBrowserFiles, null);
});

test('main baseline recovery always requires broad evidence including full docs browser coverage', () => {
  const plan = planFor([], { mode: 'main', forceBroad: true });
  assert.equal(plan.repositoryWide, true);
  assert.equal(plan.selectors.componentsRequired, true);
  assert.equal(plan.selectors.docsBrowserRequired, true);
  assert.equal(plan.selectors.docsDeployRequired, true);
  assert.equal(plan.docsBrowserFiles, null);
  assert.equal(plan.selectors.packageArtifactsRequired, true);
  assert.equal(plan.selectors.browserRequired, true);
  assert.equal(plan.selectors.releaseRequired, true);
  assert.throws(() => planFor([], { mode: 'pr', forceBroad: true }));
});





test('package-local Vitest changes select package checks without product browser or documentation fanout', () => {
  const testPath = 'packages/react/test/components/chip/ssr.test.mjs';
  const plan = planFor([testPath]);
  assert.deepEqual(plan.packages, ['react']);
  assert.deepEqual(plan.packageTestFiles, { react: [testPath] });
  assert.equal(plan.selectors.componentsRequired, true);
  assert.equal(plan.selectors.docsRequired, false);
  assert.equal(plan.selectors.browserRequired, false);
  assert.equal(plan.selectors.packageArtifactsRequired, false);
  const product = 'product/components/composite-widgets/collection-selection/combobox/test/browser/tests/combobox.spec.mjs';
  const mixed = planFor([testPath, product]);
  assert.ok(mixed.components.includes('combobox'));
  assert.equal(mixed.packageTestFiles, null);
  assert.equal(mixed.selectors.browserRequired, true);
  assert.equal(mixed.selectors.docsRequired, false);
  for (const path of ['packages/react/src/internal/example.ts', 'packages/react/test/shared-helper.mjs', 'packages/react/package.json']) {
    assert.equal(planFor([testPath, path]).selectors.docsRequired, true, path);
  }
  assert.equal(planFor([testPath, 'apps/docs/native.css']).selectors.docsRequired, true);
});

test('isolated existing package test leaves select exact owner files and retain conservative fallbacks', () => {
  const react = 'packages/react/test/components/chip/ssr.test.mjs';
  const web = 'packages/web/test/foundation/visually-hidden.test.mjs';
  const tooling = 'tooling/testing/browser-file-selection.test.mjs';
  for (const mode of ['pr', 'main', 'local']) {
    const plan = planFor([web, react, react, tooling], { mode });
    assert.deepEqual(plan.packageTestFiles, { react: [react], web: [web] });
    assert.equal(plan.selectors.componentsRequired, true);
    assert.equal(plan.selectors.docsRequired, false);
    assert.equal(plan.selectors.browserRequired, false);
    assert.ok(plan.toolingTestFiles.includes(tooling));
  }
  for (const other of [
    'packages/react/test/components/chip/deleted.test.mjs',
    'packages/react/test/shared-helper.mjs',
    'packages/react/src/internal/example.ts',
    'packages/core/test/nonexistent.test.mjs',
    'apps/docs/test/source/browser-selection.test.mjs',
    'tooling/testing/browser-file-selection.mjs',
    'pnpm-lock.yaml',
    'unknown/file.txt',
  ]) {
    assert.equal(planFor([react, other]).packageTestFiles, null, other);
  }
  for (const options of [{ mode: 'scheduled' }, { mode: 'release' }, { mode: 'main', forceBroad: true }]) {
    assert.equal(planFor([react], options).packageTestFiles, null);
  }
  assert.equal(planFor([tooling]).packageTestFiles, null);
});

test('repository maintenance checks follow their actual inputs and broad safety nets', () => {
  const ordinary = planFor(['README.md']);
  assert.equal(ordinary.selectors.configFormattingRequired, false);
  assert.equal(ordinary.selectors.compatibilityRequired, false);
  assert.ok(!ordinary.toolingTestFiles.includes('tooling/validation/summarize.test.mjs'));
  assert.equal(planFor(['tooling/testing/angular-vitest.setup.mjs']).selectors.configFormattingRequired, true);
  for (const path of ['tooling/verify/compatibility.mjs', 'tooling/testing/compatibility/support-status.json']) {
    assert.equal(planFor([path]).selectors.compatibilityRequired, true, path);
  }
  assert.ok(planFor(['tooling/validation/summarize.test.mjs']).toolingTestFiles.includes('tooling/validation/summarize.test.mjs'));
  for (const plan of [planFor(['package.json']), planFor(['unknown/new-file']), planFor([], { mode: 'scheduled' }), planFor([], { mode: 'release' })]) {
    assert.equal(plan.selectors.configFormattingRequired, true);
    assert.equal(plan.selectors.compatibilityRequired, true);
    assert.equal(plan.toolingTestFiles, null);
  }
});


test('isolated product browser specs require lint and actual browser evidence, not generic conformance unit/typecheck/build tasks', () => {
  const spec = 'product/components/composition-primitives/divider/test/browser/tests/divider.spec.mjs';
  const other = 'product/components/composite-widgets/compound-fields/text-field/test/browser/tests/text-field.spec.mjs';
  for (const paths of [[spec], [spec, other]]) {
    const plan = planFor(paths);
    assert.equal(plan.selectors.componentLintOnly, true);
    assert.equal(plan.selectors.componentsRequired, true);
    assert.equal(plan.selectors.browserRequired, true);
    assert.equal(plan.selectors.docsRequired, false);
    assert.equal(plan.selectors.packageArtifactsRequired, false);
    assert.ok(plan.executionPrerequisites.includes('build:web'));
    assert.ok(plan.executionPrerequisites.includes('build:react'));
  }
  for (const path of [
    'product/components/composition-primitives/divider/test/browser/fixtures.mjs',
    'product/components/composition-primitives/divider/web/divider.css',
    'product/components/composition-primitives/divider/accessibility.json',
    'packages/react/test/components/divider/ssr.test.mjs',
    'unknown/test/browser/tests/example.spec.mjs',
    'tooling/testing/accessibility.mjs',
    'pnpm-lock.yaml',
  ]) {
    assert.equal(planFor([spec, path]).selectors.componentLintOnly, false, path);
  }
  for (const options of [{ mode: 'scheduled' }, { mode: 'release' }, { mode: 'main', forceBroad: true }]) {
    assert.equal(planFor([spec], options).selectors.componentLintOnly, false);
  }
});

test('port-qualified browser specifications select only their explicit supported owner port', () => {
  const root = 'product/components/application-structures/app-shell/';
  const spec = root + 'test/browser/tests/privacy.react.spec.mjs';
  for (const mode of ['pr', 'main', 'local']) {
    const plan = planFor([spec], { mode });
    assert.deepEqual(plan.browserScopes, [{ port: 'react', components: ['app-shell'] }]);
    assert.equal(plan.selectors.componentLintOnly, true);
    assert.equal(plan.selectors.docsRequired, false);
    assert.equal(plan.selectors.packageArtifactsRequired, false);
    assert.equal(plan.selectors.releaseRequired, false);
  }
  const ordinary = root + 'test/browser/tests/app-shell.spec.mjs';
  const all = planFor([ordinary]).browserPorts;
  assert.ok(all.length > 1);
  assert.deepEqual(planFor([spec, ordinary]).browserPorts, all);
  assert.deepEqual(planFor([spec, root + 'test/browser/fixtures.mjs']).browserPorts, all);
  assert.deepEqual(planFor([root + 'test/browser/tests/privacy.unknown.spec.mjs']).browserPorts, all);
  for (const options of [{ mode: 'scheduled' }, { mode: 'release' }, { mode: 'main', forceBroad: true }]) {
    assert.equal(planFor([spec], options).repositoryWide, true);
  }
});

test('browser discovery uses the same port-qualified naming convention as impact selection', () => {
  const root = 'product/components/application-structures/app-shell/test/browser/tests/';
  assert.equal(browserSpecPort(root + 'privacy.react.spec.mjs'), 'react');
  assert.equal(browserSpecPort(root + 'nested/other.vue.spec.mjs'), 'vue');
  assert.equal(browserSpecPort(root + 'app-shell.spec.mjs'), null);
  assert.equal(browserSpecPort(root + 'example.unknown.spec.mjs'), null);
  assert.equal(browserSpecPort('apps/docs/test/browser/privacy.react.spec.mjs'), null);
  assert.equal(browserSpecPort('product/components/example/react/privacy.react.spec.mjs'), null);
  const reactIgnores = otherPortSpecGlobs('react');
  assert.ok(reactIgnores.includes('**/test/browser/tests/**/*.vue.spec.mjs'));
  assert.ok(!reactIgnores.includes('**/test/browser/tests/**/*.react.spec.mjs'));
  assert.ok(otherPortSpecGlobs('web').includes('**/test/browser/tests/**/*.react.spec.mjs'));
  assert.throws(() => otherPortSpecGlobs('unknown'), /Unknown browser port/);
});

test('known browser-only support selects its actual native-control owners without unrelated lanes', () => {
  const support = 'product/_test-support/native-controls/';
  const owners = ['checkbox', 'file-input', 'link', 'native-select', 'radio', 'slider', 'switch', 'toggle-button'];
  const ordinarySpec = 'product/components/composition-primitives/divider/test/browser/tests/divider.spec.mjs';
  for (const helper of ['native-control-browser-tests.mjs', 'native-control-browser-fixture.mjs']) {
    for (const mode of ['pr', 'main', 'local']) {
      const plan = planFor([support + helper], { mode });
      assert.deepEqual(plan.components, owners);
      assert.deepEqual(plan.unknownPaths, []);
      assert.equal(plan.repositoryWide, false);
      assert.equal(plan.selectors.componentLintOnly, true);
      assert.equal(plan.selectors.componentsRequired, true);
      assert.equal(plan.selectors.browserRequired, true);
      for (const owner of owners) {
        assert.ok(plan.browserScopes.some((scope) => scope.components.includes(owner)), owner);
      }
      for (const key of ['docsRequired', 'docsDeployRequired', 'packageArtifactsRequired', 'releaseRequired']) {
        assert.equal(plan.selectors[key], false, key);
      }
    }
    const mixed = planFor([support + helper, ordinarySpec]);
    assert.ok(mixed.components.includes('divider'));
    assert.equal(mixed.selectors.componentLintOnly, true);
    assert.equal(planFor([support + helper, 'packages/react/test/components/chip/ssr.test.mjs']).selectors.componentLintOnly, false);
    assert.equal(planFor([support + helper, 'apps/docs/native.css']).selectors.docsRequired, true);
    for (const options of [{ mode: 'scheduled' }, { mode: 'release' }, { mode: 'main', forceBroad: true }]) {
      assert.equal(planFor([support + helper], options).repositoryWide, true);
    }
  }
  for (const helper of ['native-control-contract.mjs', 'native-control-adapters/react.mjs', 'unknown.mjs']) {
    const plan = planFor([support + helper]);
    assert.equal(plan.repositoryWide, true, helper);
    assert.equal(plan.selectors.componentLintOnly, false, helper);
  }
});

test('browser support discovery rejects missing and non-browser consumers', () => {
  const helper = 'product/_test-support/native-controls/native-control-browser-tests.mjs';
  const root = 'product/components/interactive-controls/example/';
  const component = { component: 'example', root, ports: { web: { browser: true } } };
  const discovery = { components: [component] };
  const spec = root + 'test/browser/tests/example.spec.mjs';
  assert.deepEqual(resolveBrowserSupportOwners(discovery, helper, [spec]), [{ component, ports: ['web'] }]);
  assert.equal(resolveBrowserSupportOwners(discovery, helper, []), null);
  for (const unexpected of [
    root + 'test/browser/fixtures.mjs',
    root + 'test/native-contract.mjs',
    'packages/react/test/components/example/ssr.test.mjs',
    'apps/docs/test/browser/example.spec.mjs',
  ]) {
    assert.equal(resolveBrowserSupportOwners(discovery, helper, [spec, unexpected]), null, unexpected);
  }
});





test('editor-only CSS evidence selects its actual browser consumers and retains broad fallback', () => {
  const helper = 'product/_test-support/browser-css/editor-state-evidence.mjs';
  const owners = ['input', 'textarea'];
  const ports = ['angular', 'react', 'vue', 'web'];
  for (const mode of ['pr', 'main', 'local']) {
    const plan = planFor([helper], { mode });
    assert.deepEqual(plan.components, owners);
    assert.deepEqual([...plan.browserScopes].sort((a, b) => a.port.localeCompare(b.port)), ports.map((port) => ({ port, components: owners })));
    assert.equal(plan.repositoryWide, false);
    assert.equal(plan.selectors.componentLintOnly, true);
    for (const key of ['docsRequired', 'docsDeployRequired', 'packageArtifactsRequired', 'releaseRequired']) {
      assert.equal(plan.selectors[key], false, key);
    }
  }
  for (const options of [{ mode: 'scheduled' }, { mode: 'release' }, { mode: 'main', forceBroad: true }]) {
    assert.equal(planFor([helper], options).repositoryWide, true);
  }
});

test('browser support discovery verifies real Git references and fails closed on unresolved imports', () => {
  const repositoryRoot = mkdtempSync(path.join(tmpdir(), 'vf-browser-support-'));
  const helper = 'product/_test-support/browser-css/editor-state-evidence.mjs';
  const owner = 'product/components/interactive-controls/example/';
  const component = { component: 'example', root: owner, ports: { web: { browser: true }, react: { browser: true } } };
  const fake = { components: [component] };
  const witness = owner + 'test/browser/tests/example.web.spec.mjs';
  const relative = path.posix.relative(path.posix.dirname(witness), helper);
  const write = (file, content) => {
    mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    writeFileSync(path.join(repositoryRoot, file), content);
  };
  const find = () => findBrowserSupportOwners(fake, helper, { repositoryRoot });
  try {
    execFileSync('git', ['init', '-q'], { cwd: repositoryRoot });
    write(helper, 'export const witness = 1;');
    assert.equal(find(), null, 'no consumers');
    write(witness, "import { witness } from '" + relative + "';\n");
    assert.deepEqual(find(), [{ component, ports: ['web'] }]);
    write('unexpected-consumer.sh', 'echo editor-state-evidence.mjs\n');
    assert.equal(find(), null, 'untracked non-JS reference');
    rmSync(path.join(repositoryRoot, 'unexpected-consumer.sh'));
    write(witness, "// from '" + relative + "'\n");
    assert.equal(find(), null, 'comment is not an import');
    write(witness, "await import('" + relative + "');\n");
    assert.equal(find(), null, 'dynamic reference is not a proven static import');
    write(witness, "import { witness } from './editor-state-evidence.mjs';\n");
    assert.equal(find(), null, 'wrong relative path');
    rmSync(path.join(repositoryRoot, helper));
    assert.equal(find(), null, 'missing helper');
  } finally {
    rmSync(repositoryRoot, { recursive: true, force: true });
  }
});

test('shared Web CSS evidence helpers use only the ports of their real qualified spec owners', () => {
  for (const [file, owners] of [
    ['anchor-placement-evidence.mjs', ['menu', 'popover', 'preview-card', 'tooltip']],
    ['medium-inline-inset-evidence.mjs', ['combobox', 'listbox', 'number-field', 'select', 'split-button', 'toggle-group']],
  ]) {
    const helper = 'product/_test-support/browser-css/' + file;
    const plan = planFor([helper]);
    assert.deepEqual(plan.components, owners);
    assert.deepEqual(plan.browserScopes, [{ port: 'web', components: owners }]);
    assert.equal(plan.selectors.componentLintOnly, true);
    assert.equal(plan.selectors.docsRequired, false);
    assert.equal(plan.selectors.packageArtifactsRequired, false);
    assert.equal(plan.browserSpecFiles, null);
  }
  const component = { component: 'example', root: 'product/components/interactive-controls/example/', ports: { web: { browser: true }, react: { browser: true } } };
  const discovery = { components: [component] };
  const helper = 'product/_test-support/browser-css/anchor-placement-evidence.mjs';
  const prefix = component.root + 'test/browser/tests/example';
  assert.deepEqual(resolveBrowserSupportOwners(discovery, helper, [prefix + '.web.spec.mjs']), [{ component, ports: ['web'] }]);
  assert.deepEqual(resolveBrowserSupportOwners(discovery, helper, [prefix + '.web.spec.mjs', prefix + '.spec.mjs']), [{ component, ports: ['react', 'web'] }]);
  assert.equal(resolveBrowserSupportOwners(discovery, helper, [prefix + '.vue.spec.mjs']), null);
});

test('tooling-only test changes select their evidence without product or deployment fanout', () => {
  for (const file of [
    'tooling/verify/workflow-action-refs.test.mjs',
    'tooling/testing/browser-fixtures.test.mjs',
    'tooling/tokens/model.test.mjs',
    'tooling/product/product-graph.test.mjs',
    'tooling/docs/framework-documentation.test.mjs',
    'tooling/release/changesets.test.mjs',
  ]) {
    const plan = planFor([file]);
    assert.equal(plan.repositoryWide, false, file);
    assert.ok(plan.toolingTestFiles.includes(file), file);
    for (const key of ['componentsRequired', 'browserRequired', 'docsRequired', 'docsDeployRequired', 'packageArtifactsRequired', 'releaseRequired']) {
      assert.equal(plan.selectors[key], false, key + ': ' + file);
    }
  }
  assert.equal(planFor(['tooling/testing/removed.test.mjs']).repositoryWide, true);
});

test('isolated documentation tooling test retirement recovers to complete tooling evidence without product fanout', () => {
  const removed = 'tooling/docs/removed-migration.test.mjs';
  const retained = 'tooling/docs/studio-configuration.test.mjs';
  for (const mode of ['pr', 'main', 'local']) {
    for (const paths of [[removed], [removed, retained]]) {
      const plan = planFor(paths, { mode });
      assert.equal(plan.repositoryWide, false);
      assert.equal(plan.toolingTestFiles, null);
      assert.equal(plan.selectors.standaloneDocsToolingLintRequired, true);
      for (const key of ['componentsRequired', 'browserRequired', 'docsRequired', 'docsDeployRequired', 'packageArtifactsRequired', 'releaseRequired']) {
        assert.equal(plan.selectors[key], false, key);
      }
    }
  }
  for (const file of [
    'tooling/testing/removed.test.mjs',
    'tooling/docs/studio-configuration.mjs',
    'apps/docs/test/browser/native-docs.spec.mjs',
    'packages/react/test/workspace-import.test.mjs',
    'pnpm-lock.yaml',
    'unknown/path',
  ]) {
    assert.equal(planFor([removed, file]).repositoryWide, true, file);
  }
  for (const options of [{ mode: 'scheduled' }, { mode: 'release' }, { mode: 'main', forceBroad: true }]) {
    assert.equal(planFor([removed], options).repositoryWide, true);
  }
});

test('tooling selection keeps independent maintenance and release regressions in one run', () => {
  const release = planFor(['.changeset/example.md']);
  assert.ok(release.toolingTestFiles.includes('tooling/release/changesets.test.mjs'));
  const retention = planFor(['.github/workflows/actions-retention.yml']);
  assert.ok(retention.toolingTestFiles.includes('tooling/ci/run-retention-batches.test.mjs'));
  assert.ok(retention.toolingTestFiles.includes('tooling/ci/github-api.test.mjs'));
  assert.ok(!retention.toolingTestFiles.includes('tooling/ci/pages-promotion.test.mjs'));
  const promotion = planFor(['.github/workflows/docs-pages.yml']);
  assert.ok(promotion.toolingTestFiles.includes('tooling/ci/pages-promotion.test.mjs'));
  const reporting = planFor(['tooling/validation/summarize.mjs']);
  assert.equal(reporting.toolingTestFiles, null);
  assert.equal(reporting.repositoryWide, false);
  assert.equal(reporting.selectors.browserRequired, false);
  assert.equal(reporting.selectors.docsRequired, false);
  assert.equal(reporting.selectors.packageArtifactsRequired, false);
});


test('retired or unregistered package roots broaden without selecting nonexistent package targets', () => {
  const paths = ['packages/retired-package/package.json', 'packages/retired-package/src/index.js'];
  const impact = planFor(paths);
  assert.equal(impact.repositoryWide, true);
  assert.deepEqual(impact.unknownPaths, paths);
  assert.deepEqual(impact.packageArtifactPackages, ['angular', 'core', 'elements', 'icons', 'react', 'vue', 'web']);
  assert.equal(impact.packages.includes('retired-package'), false);
  assert.equal(impact.selectors.packageArtifactsRequired, true);
  assert.equal(impact.selectors.docsRequired, true);
});


test('isolated owner SSR helper changes select real consumer packages, not browsers or publication', () => {
  const helper = 'product/components/composite-widgets/transient-surfaces/dialog/test/ssr/dialog-ssr-contract.mjs';
  const ports = ['angular', 'react', 'vue'];
  const consumers = ports.map((port) => 'packages/' + port + '/test/components/dialog/ssr.test.mjs');
  assert.deepEqual(resolveOwnerSsrPackages(discovery, helper, consumers), ports);
  for (const invalid of [[], consumers.slice(1), [...consumers, 'apps/docs/test/browser/dialog.spec.mjs'], [...consumers, 'product/_test-support/ssr/other.mjs']]) {
    assert.equal(resolveOwnerSsrPackages(discovery, helper, invalid), null);
  }
  for (const mode of ['pr', 'main', 'local']) {
    const plan = planFor([helper], { mode });
    assert.deepEqual(plan.ssrOnlyPackages, ports);
    assert.deepEqual(plan.packages, ports);
    assert.equal(plan.repositoryWide, false);
    assert.equal(plan.selectors.componentsRequired, true);
    assert.deepEqual(plan.browserScopes, []);
    for (const key of ['browserRequired', 'docsRequired', 'docsDeployRequired', 'packageArtifactsRequired', 'releaseRequired']) assert.equal(plan.selectors[key], false, key);
    assert.deepEqual(planFor([helper, consumers[0]], { mode }).ssrOnlyPackages, ports);
  }
  for (const options of [{ mode: 'scheduled' }, { mode: 'release' }, { mode: 'main', forceBroad: true }]) {
    const plan = planFor([helper], options);
    assert.equal(plan.repositoryWide, true);
    assert.equal(plan.ssrOnlyPackages, null);
    assert.equal(plan.selectors.browserRequired, true);
  }
  for (const paths of [[helper, 'apps/docs/native.css'], [helper, 'unknown/file'], [helper, 'product/components/interactive-controls/button/react/index.ts'], [helper.replace('dialog-ssr-contract', 'missing-ssr-contract')]]) {
    const plan = planFor(paths);
    assert.equal(plan.ssrOnlyPackages, null);
    assert.equal(plan.selectors.browserRequired, true);
  }
});


test('SSR support discovery checks actual Git references including unexpected untracked files and malformed imports', () => {
  const repositoryRoot = mkdtempSync(path.join(tmpdir(), 'vf-ssr-support-'));
  const root = 'product/components/interactive-controls/example/';
  const helper = root + 'test/ssr/example-ssr-contract.mjs';
  const witness = 'packages/react/test/components/example/ssr.test.mjs';
  const fake = { components: [{
    component: 'example',
    root,
    ports: { react: { ssr: witness, paths: ['packages/react/test/components/example/'] } },
  }] };
  const write = (file, content) => {
    mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    writeFileSync(path.join(repositoryRoot, file), content);
  };
  const find = () => findOwnerSsrPackages(fake, helper, { repositoryRoot });
  try {
    execFileSync('git', ['init', '-q'], { cwd: repositoryRoot });
    write(helper, 'export const example = 1;');
    const specifier = path.posix.relative(path.posix.dirname(witness), helper);
    write(witness, "import { example } from '" + specifier + "';\n");
    assert.deepEqual(find(), ['react']);
    write('unexpected-consumer.sh', 'echo example-ssr-contract.mjs\n');
    assert.equal(find(), null);
    rmSync(path.join(repositoryRoot, 'unexpected-consumer.sh'));
    write(witness, "// from '" + specifier + "'\n");
    assert.equal(find(), null);
    rmSync(path.join(repositoryRoot, helper));
    assert.equal(find(), null);
  } finally {
    rmSync(repositoryRoot, { recursive: true, force: true });
  }
});

test('shared native SSR support selects the explicit SSR consumers and product conformance only', () => {
  const support = 'product/_test-support/native-controls/';
  const ports = ['angular', 'react', 'vue'];
  for (const name of ['native-control-ssr.mjs', 'native-control-ssr-markup.mjs', 'native-control-ssr-markup.test.mjs']) {
    const helper = support + name;
    assert.deepEqual(findNativeSsrPackages(discovery, helper), ports, helper);
    for (const mode of ['pr', 'main', 'local']) {
      const plan = planFor([helper], { mode });
      assert.deepEqual(plan.ssrOnlyPackages, ports);
      assert.deepEqual(plan.packages, ports);
      assert.equal(plan.repositoryWide, false);
      assert.equal(plan.selectors.componentsRequired, true);
      assert.deepEqual(plan.browserScopes, []);
      for (const key of ['browserRequired', 'docsRequired', 'docsDeployRequired', 'packageArtifactsRequired', 'releaseRequired']) {
        assert.equal(plan.selectors[key], false, key);
      }
    }
    for (const options of [{ mode: 'scheduled' }, { mode: 'release' }, { mode: 'main', forceBroad: true }]) {
      assert.equal(planFor([helper], options).repositoryWide, true);
    }
    for (const mixed of ['apps/docs/native.css', support + 'native-control-contract.mjs', 'unknown/file', 'product/components/application-structures/app-shell/test/browser/tests/privacy.react.spec.mjs']) {
      const plan = planFor([helper, mixed]);
      assert.equal(plan.ssrOnlyPackages, null);
      assert.equal(plan.repositoryWide, true);
      assert.equal(plan.browserSpecFiles, null);
    }
  }
});

test('shared native SSR discovery fails closed on missing, unexpected and non-static references', () => {
  const repositoryRoot = mkdtempSync(path.join(tmpdir(), 'vf-native-ssr-support-'));
  const support = 'product/_test-support/native-controls/';
  const registrar = support + 'native-control-ssr.mjs';
  const oracle = support + 'native-control-ssr-markup.mjs';
  const oracleTest = support + 'native-control-ssr-markup.test.mjs';
  const owners = ['checkbox', 'file-input', 'link', 'native-select', 'radio', 'slider', 'switch', 'toggle-button'];
  const ports = ['angular', 'react', 'vue'];
  const fake = { components: owners.map((component) => ({
    component,
    ports: Object.fromEntries(ports.map((port) => [port, { ssr: 'packages/' + port + '/test/components/' + component + '/ssr.test.mjs' }])),
  })) };
  const write = (file, content) => {
    mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    writeFileSync(path.join(repositoryRoot, file), content);
  };
  const importFrom = (file, target) => {
    const relative = path.posix.relative(path.posix.dirname(file), target);
    return "import { witness } from '" + (relative.startsWith('.') ? relative : './' + relative) + "';\n";
  };
  const find = () => findNativeSsrPackages(fake, oracle, { repositoryRoot });
  try {
    execFileSync('git', ['init', '-q'], { cwd: repositoryRoot });
    write(oracle, 'export const witness = 1;');
    write(registrar, importFrom(registrar, oracle));
    write(oracleTest, importFrom(oracleTest, oracle));
    for (const component of fake.components) {
      for (const port of ports) {
        const file = component.ports[port].ssr;
        write(file, importFrom(file, registrar));
      }
    }
    assert.deepEqual(find(), ports);
    const extra = 'unexpected-consumer.sh';
    write(extra, 'echo native-control-ssr\n');
    assert.equal(find(), null);
    write(extra, 'echo native-control-ssr-markup.test.mjs\n');
    assert.equal(find(), null);
    rmSync(path.join(repositoryRoot, extra));
    const witness = fake.components[0].ports.react.ssr;
    write(witness, '// ' + importFrom(witness, registrar));
    assert.equal(find(), null);
    write(witness, importFrom(witness, registrar));
    rmSync(path.join(repositoryRoot, oracleTest));
    assert.equal(find(), null);
  } finally {
    rmSync(repositoryRoot, { recursive: true, force: true });
  }
});


test('unknown CI helpers and shared CI promotion infrastructure still fail closed to broad evidence', () => {
  for (const file of ['tooling/ci/new-retention-helper.mjs', 'tooling/ci/new-retention-helper.test.mjs', 'tooling/ci/pages-promotion.mjs']) {
    const impact = planFor([file]);
    assert.equal(impact.repositoryWide, true, file);
    assert.equal(impact.selectors.browserRequired, true, file);
    assert.equal(impact.selectors.packageArtifactsRequired, true, file);
    assert.equal(impact.selectors.docsRequired, true, file);
    assert.equal(impact.toolingTestFiles, null, file);
  }
});


test('modified compiler-owned React and product type witnesses compose without runtime or Pages evidence', () => {
  const files = [
    'packages/react/test/components/file-input/api.types.ts',
    'packages/react/test/components/link/api.types.ts',
    'packages/react/test/components/native-select/api.types.ts',
    'product/components/interactive-controls/slider/test/conformance/public-api.types.ts',
  ];
  for (const mode of ['pr', 'main']) {
    const impact = planFor(files, { mode, modifiedPaths: files });
    assert.deepEqual(impact.typeOnlyProjects, ['@vyrnforge/react', 'product-conformance']);
    assert.equal(impact.selectors.componentsRequired, true);
    for (const selector of ['browserRequired', 'docsRequired', 'docsBuildRequired', 'docsBrowserRequired', 'docsDeployRequired', 'packageArtifactsRequired', 'releaseRequired']) {
      assert.equal(impact.selectors[selector], false, selector);
    }
    assert.equal(impact.repositoryWide, false);
    assert.ok(selectedScope(impact, 'type-level', 'react'));
    assert.ok(selectedScope(impact, 'type-level', 'product-conformance'));
    assert.ok(impact.executionPrerequisites.includes('typecheck:product-conformance'));
  }
  assert.deepEqual(planFor([files[0]], { modifiedPaths: [files[0]] }).typeOnlyProjects, ['@vyrnforge/react']);
  assert.deepEqual(planFor([files[3]], { modifiedPaths: [files[3]] }).typeOnlyProjects, ['product-conformance']);
  for (const [changed, modifiedPaths] of [
    [files, null],
    [files, files.slice(1)],
    [[...files, 'packages/react/test/components/link/removed/api.types.ts'], [...files, 'packages/react/test/components/link/removed/api.types.ts']],
    [[...files, 'product/_test-support/unknown.ts'], [...files, 'product/_test-support/unknown.ts']],
    [[...files, 'packages/react/src/index.ts'], [...files, 'packages/react/src/index.ts']],
    [[...files, 'unknown/path.txt'], [...files, 'unknown/path.txt']],
  ]) {
    const impact = planFor(changed, { modifiedPaths });
    assert.equal(impact.typeOnlyProjects, null);
    assert.equal(impact.repositoryWide, true);
    assert.equal(impact.selectors.browserRequired, true);
    assert.equal(impact.selectors.docsRequired, true);
  }
  for (const mode of ['scheduled', 'release']) {
    assert.equal(planFor(files, { mode, modifiedPaths: files }).repositoryWide, true);
  }
  assert.equal(planFor(files, { mode: 'main', modifiedPaths: files, forceBroad: true }).repositoryWide, true);
});

test('independent existing leaves omit unrelated planner regression only with Git modification proof', () => {
  const react = 'packages/react/test/components/chip/ssr.test.mjs';
  const web = 'packages/web/test/foundation/visually-hidden.test.mjs';
  for (const file of ['README.md', react, web]) {
    const plan = planFor([file], { modifiedPaths: [file] });
    assert.deepEqual(plan.toolingTestFiles, []);
    assert.equal(plan.independentLeafProfile.kind, file === 'README.md' ? 'repository-markdown' : 'package-js');
    assert.ok(planFor([file]).toolingTestFiles.includes('tooling/impact/'));
    assert.equal(planFor([file], { modifiedPaths: [] }).independentLeafProfile, null);
  }
  const packagePlan = planFor([react, web], { modifiedPaths: [react, web] });
  assert.deepEqual(packagePlan.independentLeafProfile.buildProjects, ['@vyrnforge/icons', '@vyrnforge/react', '@vyrnforge/web']);
  for (const other of ['AGENTS.md', 'tooling/impact/plan.test.mjs', 'packages/react/package.json', 'unknown/file.txt']) {
    assert.equal(planFor([react, other], { modifiedPaths: [react, other] }).independentLeafProfile, null);
  }
  assert.equal(planFor([react], { mode: 'main', modifiedPaths: [react], forceBroad: true }).independentLeafProfile, null);
});

test('real product unit leaves use owner-local source evidence; runtime and unproven changes retain browser/affected evidence', () => {
  const files = [
    'product/components/composite-widgets/choice-value/range-slider/test/unit/interval.test.mjs',
    'product/components/composite-widgets/content-navigation/carousel/test/unit/bounded-index.test.mjs',
    'product/components/composite-widgets/interactive-layout/split-panel/test/unit/size-request.test.mjs',
  ];
  const impact = planFor(files, { modifiedPaths: files });
  assert.deepEqual(impact.independentLeafProfile, { kind: 'product-unit', buildProjects: [], testFiles: [...files].sort() });
  assert.deepEqual(impact.components, ['carousel', 'range-slider', 'split-panel']);
  assert.equal(impact.selectors.componentsRequired, true);
  assert.equal(impact.selectors.browserRequired, false);
  assert.equal(impact.selectors.docsRequired, false);
  assert.equal(impact.selectors.packageArtifactsRequired, false);
  assert.deepEqual(impact.toolingTestFiles, []);
  for (const [paths, modifiedPaths] of [
    [files, []],
    [[files[0], 'product/components/composite-widgets/choice-value/range-slider/shared/interval.ts'], [files[0], 'product/components/composite-widgets/choice-value/range-slider/shared/interval.ts']],
    [[files[0], 'README.md'], [files[0], 'README.md']],
  ]) {
    const fallback = planFor(paths, { modifiedPaths });
    assert.equal(fallback.independentLeafProfile, null);
    assert.equal(fallback.selectors.browserRequired, true);
  }
});
