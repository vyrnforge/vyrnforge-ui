import { afterEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { assertProductPreparation, discoverProductUnits, productPreparationProblems } from '../testing/discover-product-units.mjs';

const temporaryRoots = [];
function fixtureRoot(prefix) {
  const root = mkdtempSync(path.join(os.tmpdir(), prefix));
  temporaryRoots.push(root);
  return root;
}
afterEach(() => {
  for (const root of temporaryRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function writer(root) { return (relativePath, content = '') => { const target = path.join(root, relativePath); mkdirSync(path.dirname(target), { recursive: true }); writeFileSync(target, content); }; }

test('current Button is discovered from its canonical product unit', () => {
  const { components } = assertProductPreparation();
  const button = components.find((entry) => entry.component === 'button');
  assert.ok(button);
  assert.deepEqual(Object.keys(button.ports).sort(), ['angular', 'react', 'vue', 'web']);
  assert.equal(button.root, 'product/components/interactive-controls/button/');
  assert.equal(button.ports.react.paths[0], 'product/components/interactive-controls/button/react/');
  assert.equal(button.ports.react.types, 'packages/react/test/components/button/api.types.ts');
  assert.equal(button.ports.react.ssr, 'packages/react/test/components/button/ssr.test.mjs');
  assert.equal(button.documentationSource, 'product/components/interactive-controls/button/docs/index.md');
  assert.deepEqual(button.documentationSources, ['product/components/interactive-controls/button/docs/index.md']);
  assert.match(button.exampleManifests[0], /^product\/components\/interactive-controls\/button\/examples\//);
  assert.equal(button.browser.fixture, 'product/components/interactive-controls/button/test/browser/fixtures.mjs');
  assert.equal(button.accessibilityPath, 'product/components/interactive-controls/button/accessibility.json');
  assert.ok(button.browser.paths.includes(button.accessibilityPath));
});

test('shared Web foundation stylesheet exports are not component products', () => {
  const root = fixtureRoot('vf-foundation-style-discovery-');
  const write = writer(root);
  write('package.json', JSON.stringify({ workspaces: ['packages/web'] }));
  write('packages/web/package.json', JSON.stringify({
    name: '@vyrnforge/web',
    exports: {
      '.': './dist/index.js',
      './styles.css': './dist/styles.css',
      './styles/tokens.css': './dist/styles/tokens.css',
      './styles/foundation.css': './dist/styles/foundation.css',
      './styles/reset.css': './dist/styles/reset.css',
    },
  }));
  write('packages/web/src/styles/tokens.css');
  write('packages/web/src/styles/foundation.css');
  write('packages/web/src/styles/reset.css');
  const discovery = discoverProductUnits(root);
  assert.deepEqual(discovery.components, []);
  assert.deepEqual(productPreparationProblems(root), []);
});

test('a newly exposed component automatically requires its owned evidence', () => {
  const root = fixtureRoot('vf-product-discovery-');
  const write = writer(root);
  write('package.json', JSON.stringify({ workspaces: ['packages/core', 'packages/web', 'packages/react'] }));
  write('packages/core/package.json', JSON.stringify({ name: '@vyrnforge/core', exports: { '.': './dist/index.js' } }));
  write('packages/web/package.json', JSON.stringify({ name: '@vyrnforge/web', exports: { '.': './dist/index.js', './styles/tabs.css': './dist/components/tabs/tabs.css' } }));
  write('packages/react/package.json', JSON.stringify({ name: '@vyrnforge/react', exports: { '.': './dist/index.js', './tabs': './dist/components/tabs/index.js' } }));
  write('product/components/composite-widgets/disclosure-view-switching/tabs/component.json', JSON.stringify({ group: 'controls' }));
  write('product/components/composite-widgets/disclosure-view-switching/tabs/react/index.ts', 'export const Tabs = null;\n');
  write('product/components/composite-widgets/disclosure-view-switching/tabs/web/tabs.css', '[data-vf-tabs] {}\n');
  write('product/components/composite-widgets/disclosure-view-switching/tabs/docs/index.html', '<h2>Overview</h2>');
  write('product/components/composite-widgets/disclosure-view-switching/tabs/examples/basic/example.json', JSON.stringify({ id: 'tabs/basic' }));
  write('product/components/composite-widgets/disclosure-view-switching/tabs/changes/add-tabs.md', '---\ntype: minor\n---\n\nAdd Tabs.\n');
  const tabs = discoverProductUnits(root).components.find((entry) => entry.component === 'tabs');
  assert.ok(tabs);
  assert.deepEqual(Object.keys(tabs.ports).sort(), ['react', 'web']);
  assert.equal(tabs.documentationSource, 'product/components/composite-widgets/disclosure-view-switching/tabs/docs/index.html');
  assert.deepEqual(tabs.documentationSources, ['product/components/composite-widgets/disclosure-view-switching/tabs/docs/index.html']);
  assert.equal(tabs.accessibilityPath, 'product/components/composite-widgets/disclosure-view-switching/tabs/accessibility.json');
  assert.ok(tabs.browser.paths.includes(tabs.accessibilityPath));
  const problems = productPreparationProblems(root);
  assert.ok(problems.some((problem) => problem.includes('packages/react/test/components/tabs/api.types.ts')));
  assert.ok(problems.some((problem) => problem.includes('packages/react/test/components/tabs/ssr.test.mjs')));
  assert.ok(problems.some((problem) => problem.includes('product/components/composite-widgets/disclosure-view-switching/tabs/test/browser/fixtures.mjs')));
  const registry = 'packages/react/test/workspace-import-cases.json';
  const suite = 'packages/react/test/workspace-import.test.mjs';
  write(registry, JSON.stringify([{ component: 'tabs', export: 'Tabs' }]));
  assert.throws(() => discoverProductUnits(root), /Workspace import suite missing/);
  write(suite, 'export {};');
  const grouped = discoverProductUnits(root).components.find((entry) => entry.component === 'tabs');
  assert.equal(grouped.ports.react.workspaceImport, suite);
  assert.equal(grouped.ports.react.ssr, undefined);
  assert.ok(!productPreparationProblems(root).some((problem) => problem.includes('/tabs/ssr.test.mjs')));
  write(registry, JSON.stringify([{ component: 'tabs' }]));
  assert.throws(() => discoverProductUnits(root), /Invalid or duplicate workspace import case/);
  write(registry, JSON.stringify([{ component: 'tabs', export: 'not-an-identifier' }]));
  assert.throws(() => discoverProductUnits(root), /Invalid or duplicate workspace import case/);
  write(registry, JSON.stringify([{ component: 'unknown', export: 'Unknown' }]));
  assert.throws(() => discoverProductUnits(root), /no public component owner/);
  write(registry, JSON.stringify([{ component: 'tabs', export: 'Tabs' }, { component: 'tabs', export: 'Tabs' }]));
  assert.throws(() => discoverProductUnits(root), /Invalid or duplicate workspace import case/);
  write(registry, JSON.stringify([{ component: 'tabs', export: 'Tabs' }]));
  write('packages/react/test/components/tabs/ssr.test.mjs', 'export {};');
  assert.throws(() => discoverProductUnits(root), /Competing workspace import and component SSR evidence/);
});

test('component discovery rejects competing model and HTML primary documentation sources', () => {
  const root = fixtureRoot('vf-product-doc-source-discovery-');
  const write = writer(root);
  write('package.json', JSON.stringify({ workspaces: ['packages/web'] }));
  write('packages/web/package.json', JSON.stringify({ name: '@vyrnforge/web', exports: { '.': './dist/index.js', './styles/button.css': './dist/components/button/button.css' } }));
  write('product/components/interactive-controls/button/web/button.css', '[data-vf-button] {}\n');
  write('product/components/interactive-controls/button/component.json', JSON.stringify({ documentation: { group: 'Actions' } }));
  write('product/components/interactive-controls/button/docs/index.json', JSON.stringify({ format: 'vyrnforge.docs.content.v1', lede: 'Button', sections: [] }));
  write('product/components/interactive-controls/button/docs/index.html', '<h2>Button</h2>');
  write('product/components/interactive-controls/button/examples/basic/example.json', JSON.stringify({ id: 'button/basic' }));
  const button = discoverProductUnits(root).components.find((entry) => entry.component === 'button');
  assert.ok(button);
  assert.deepEqual(button.documentationSources, ['product/components/interactive-controls/button/docs/index.json', 'product/components/interactive-controls/button/docs/index.html']);
  const problems = productPreparationProblems(root);
  assert.ok(problems.some((problem) => problem.includes('competing primary component documentation sources')));
});

test('native-html-first discovers Markdown docs without requiring placeholder pages for every component', () => {
  const root = fixtureRoot('vf-native-doc-rollout-');
  const write = writer(root);
  write('package.json', JSON.stringify({ workspaces: ['packages/web'] }));
  write('documentation/site/registry.json', JSON.stringify({ mode: 'native-html-first', framework: 'native-web' }));
  write('packages/web/package.json', JSON.stringify({
    name: '@vyrnforge/web',
    exports: {
      '.': './dist/index.js',
      './styles/button.css': './dist/components/button/button.css',
      './styles/checkbox.css': './dist/components/checkbox/checkbox.css',
    },
  }));
  for (const component of ['button', 'checkbox']) {
    write(`product/components/interactive-controls/${component}/web/${component}.css`, `[data-vf-${component}] {}\n`);
    write(`product/components/interactive-controls/${component}/component.json`, JSON.stringify({ group: 'controls' }));
    write(`product/components/interactive-controls/${component}/examples/basic/example.json`, JSON.stringify({ id: `${component}/basic` }));
  }
  write('product/components/interactive-controls/button/docs/index.md', '# Button\n\nNative Button guidance.\n');
  const discovery = discoverProductUnits(root);
  const button = discovery.components.find((entry) => entry.component === 'button');
  const checkbox = discovery.components.find((entry) => entry.component === 'checkbox');
  assert.equal(button.documentationSource, 'product/components/interactive-controls/button/docs/index.md');
  assert.equal(checkbox.documentationSource, null);
  const problems = productPreparationProblems(root);
  assert.ok(!problems.some((problem) => problem.includes('missing component documentation')));
  write('product/components/interactive-controls/button/docs/index.html', '<h2>Legacy</h2>');
  const conflicting = productPreparationProblems(root);
  assert.ok(conflicting.some((problem) => problem.includes('unsupported legacy component documentation')));
  assert.ok(conflicting.some((problem) => problem.includes('competing primary component documentation sources')));
  write('documentation/site/registry.json', JSON.stringify({ mode: 'native-html-first-reset' }));
  assert.ok(productPreparationProblems(root).some((problem) => problem.includes('retains component documentation during native-html-first-reset')));
});

test('package-owned capabilities are auto-discovered with inferred dependency edges', () => {
  const root = fixtureRoot('vf-unit-discovery-');
  const write = writer(root);
  write('package.json', JSON.stringify({ workspaces: ['packages/core'] }));
  write('packages/core/package.json', JSON.stringify({ name: '@vyrnforge/core', exports: { '.': './dist/index.js' } }));
  write('packages/core/src/capabilities/eligibility/index.ts', 'export const eligible = () => true;\n');
  write('packages/core/test/capabilities/eligibility/eligibility.test.mjs', 'export {};\n');
  write('packages/core/src/capabilities/navigation/index.ts', "import { eligible } from '../eligibility/index.js';\nexport const next = eligible;\n");
  write('packages/core/test/capabilities/navigation/navigation.test.mjs', 'export {};\n');
  const units = discoverProductUnits(root).ownedUnits;
  const navigation = units.find((unit) => unit.id === 'navigation');
  assert.ok(navigation);
  assert.deepEqual(navigation.dependencies, ['unit:core:capabilities:eligibility']);
  assert.deepEqual(productPreparationProblems(root), []);
});

test('component ports infer owned-unit dependencies from workspace public subpaths', () => {
  const root = fixtureRoot('vf-public-unit-dependency-');
  const write = writer(root);
  write('package.json', JSON.stringify({ workspaces: ['packages/core', 'packages/react'] }));
  write('packages/core/package.json', JSON.stringify({
    name: '@vyrnforge/core',
    exports: {
      '.': './dist/index.js',
      './collection-navigation': {
        types: './dist/capabilities/collection-navigation/index.d.ts',
        import: './dist/capabilities/collection-navigation/index.js',
      },
    },
  }));
  write('packages/react/package.json', JSON.stringify({ name: '@vyrnforge/react', exports: { '.': './dist/index.js', './tabs': './dist/components/tabs/index.js' } }));
  write('product/capabilities/collection-navigation/core/index.ts', 'export const next = () => 0;\n');
  write('product/capabilities/collection-navigation/test/navigation.test.mjs', 'export {};\n');
  write('product/components/composite-widgets/disclosure-view-switching/tabs/component.json', JSON.stringify({ group: 'controls' }));
  write('product/components/composite-widgets/disclosure-view-switching/tabs/react/index.ts', "import { next } from '@vyrnforge/core/collection-navigation';\nexport const Tabs = next;\n");
  const tabs = discoverProductUnits(root).components.find((entry) => entry.component === 'tabs');
  assert.ok(tabs);
  assert.deepEqual(tabs.ports.react.dependencies, ['capability:collection-navigation']);
});

test('aggregate and native-element Web styles stay outside component discovery', () => {
  const root = fixtureRoot('vf-non-component-style-discovery-');
  const write = writer(root);
  write('package.json', JSON.stringify({ workspaces: ['packages/web'] }));
  write('packages/web/package.json', JSON.stringify({
    name: '@vyrnforge/web',
    exports: {
      '.': './dist/index.js',
      './styles/elemental-primitives.css': './dist/styles/elemental-primitives.css',
      './styles/native-elements.css': './dist/styles/native-elements.css',
    },
  }));
  write('packages/web/src/styles/elemental-primitives.css');
  write('packages/web/src/styles/native-elements.css');
  const result = discoverProductUnits(root);
  assert.deepEqual(result.components, []);
  assert.deepEqual(productPreparationProblems(root), []);
});
