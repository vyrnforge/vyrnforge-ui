import { test } from 'vitest';
import assert from 'node:assert/strict';
import { assertProductGraph } from './discover-product-graph.mjs';

// Read-only regression snapshot for the already migrated product contracts.
// Discover and validate once; do not rescan the repository for every family.
const graph = assertProductGraph();

test('Product Graph schema and exact Button package projections remain stable', () => {
  assert.equal(graph.schemaVersion, 3);

  for (const id of ['button', 'tabs', 'dialog', 'icon']) {
    assert.ok(graph.components.some((component) => component.unitId === id), `${id} should exist`);
  }

  const reactPackage = graph.packages.find((pkg) => pkg.id === 'react');
  assert.ok(reactPackage);
  assert.equal(reactPackage.manifest.name, '@vyrnforge/react');
  assert.ok(reactPackage.manifest.exports['./button']);

  const button = graph.components.find((component) => component.unitId === 'button');
  assert.ok(button);
  assert.equal(button.id, 'component:button');
  assert.equal(button.responsibility, 'interactive-controls');
  assert.equal(button.family, null);
  assert.equal(button.documentationGroup, 'actions');
  for (const port of ['react', 'angular', 'vue']) {
    assert.deepEqual(button.surfaces[port].authoringPaths, [
      `product/components/interactive-controls/button/${port}/`,
      'product/components/interactive-controls/button/shared/',
    ]);
    assert.ok(button.surfaces[port].publicEntrypoints.includes(`@vyrnforge/${port}/button`));
  }
  assert.deepEqual(button.surfaces.web.authoringPaths, ['product/components/interactive-controls/button/web/']);
  assert.equal(button.surfaces.react.projectionPath, 'packages/react/src/components/button/');
  assert.equal(button.surfaces.angular.projectionPath, 'packages/angular/button/src/');
  assert.equal(button.surfaces.web.projectionPath, 'packages/web/src/components/button/');
  assert.ok(button.surfaces.react.publicEntrypoints.includes('@vyrnforge/react/button'));
  assert.ok(button.surfaces.web.publicEntrypoints.includes('@vyrnforge/web/styles/button.css'));
});

const expectedRoots = {
  button: 'interactive-controls/button',
  icon: 'elemental-primitives/media/icon',
  text: 'elemental-primitives/typography/text',
};

const compositeFamily = Object.freeze({
  disclosure: 'disclosure-view-switching',
  accordion: 'disclosure-view-switching',
  tabs: 'disclosure-view-switching',
  dialog: 'transient-surfaces',
  'alert-dialog': 'transient-surfaces',
  drawer: 'transient-surfaces',
  popover: 'transient-surfaces',
  tooltip: 'transient-surfaces',
  'preview-card': 'transient-surfaces',
  menu: 'commands-actions',
  'context-menu': 'commands-actions',
  menubar: 'commands-actions',
  toolbar: 'commands-actions',
  'split-button': 'commands-actions',
  listbox: 'collection-selection',
  select: 'collection-selection',
  combobox: 'collection-selection',
  'multi-select': 'collection-selection',
  'tag-group': 'collection-selection',
  'toggle-group': 'choice-value',
  'segmented-control': 'choice-value',
  rating: 'choice-value',
  'range-slider': 'choice-value',
  'search-field': 'compound-fields',
  'password-field': 'compound-fields',
  'number-field': 'compound-fields',
  'color-picker': 'compound-fields',
  'otp-field': 'compound-fields',
  'file-uploader': 'compound-fields',
  pagination: 'content-navigation',
  carousel: 'content-navigation',
  'split-panel': 'interactive-layout',
  toast: 'feedback',
});

const expectedSurfaces = {
  button: ['angular', 'react', 'vue', 'web'],
  icon: ['angular', 'elements', 'react', 'vue', 'web'],
  text: ['angular', 'react', 'vue', 'web'],
};

test('canonical component migrations have one product owner', () => {

  for (const [id, surfaces] of Object.entries(expectedSurfaces)) {
    const component = graph.components.find((candidate) => candidate.unitId === id);
    assert.ok(component, `${id} should exist in the Product Graph`);
    const canonicalRoot = `product/components/${expectedRoots[id]}/`;
    assert.equal(component.facets.canonicalRoot, canonicalRoot);
    assert.ok(component.responsibility, `${id} must have an approved source responsibility`);
    assert.equal(component.facets.legacyRoot, null);
    assert.equal(component.metadataSource, 'product-unit');
    assert.equal(component.migration.state, 'product-unit');
    assert.deepEqual(Object.keys(component.surfaces).sort(), surfaces);

    for (const surface of Object.values(component.surfaces)) {
      assert.equal(surface.authoringMode, 'product-unit');
      assert.equal(surface.legacyPaths.length, 0);
      assert.ok(surface.authoringPaths[0].startsWith(canonicalRoot));
      assert.ok(surface.projectionPath?.startsWith(`packages/${surface.package}/`));
    }
  }

});

test('Icon component projections remain separate from the icon catalog package', () => {
  const icon = graph.components.find((component) => component.unitId === 'icon');
  assert.ok(icon);
  assert.equal(icon.packages.includes('icons'), false);
  assert.ok(graph.packages.some((pkg) => pkg.id === 'icons'));
});

test('retired inherited elemental-primitive candidates stay out of the Product Graph and public package surfaces', () => {
  for (const id of ['surface', 'separator', 'visually-hidden', 'color-swatch']) {
    assert.equal(graph.components.some((entry) => entry.unitId === id), false, id + ' must not be a standalone component product unit');
  }
  for (const pkg of graph.packages) {
    assert.equal(Boolean(pkg.manifest.exports?.['./surface']), false, pkg.name + ' must not export Surface');
    assert.equal(Boolean(pkg.manifest.exports?.['./styles/surface.css']), false, pkg.name + ' must not export Surface CSS');
    assert.equal(Boolean(pkg.manifest.exports?.['./separator']), false, pkg.name + ' must not export generic Separator');
    assert.equal(Boolean(pkg.manifest.exports?.['./visually-hidden']), false, pkg.name + ' must not export VisuallyHidden wrappers');
    assert.equal(Boolean(pkg.manifest.exports?.['./styles/separator.css']), false, pkg.name + ' must not export generic Separator CSS');
    assert.equal(Boolean(pkg.manifest.exports?.['./styles/visually-hidden.css']), false, pkg.name + ' must not export redundant VisuallyHidden CSS');
    assert.equal(Boolean(pkg.manifest.exports?.['./styles/color-swatch.css']), false, pkg.name + ' must not export standalone ColorSwatch CSS');
  }
});

test('Native-first interactive controls retain stable package projections after source migration', () => {
  for (const id of ['link', 'checkbox', 'switch', 'native-select', 'slider', 'file-input', 'input', 'textarea', 'radio', 'toggle-button']) {
    const component = graph.components.find((entry) => entry.unitId === id);
    assert.ok(component, id + ' must remain discoverable');
    assert.equal(component.id, 'component:' + id);
    assert.equal(component.responsibility, 'interactive-controls');
    assert.equal(component.facets.canonicalRoot, 'product/components/interactive-controls/' + id + '/');
    assert.equal(component.facets.legacyRoot, null);
    assert.equal(component.metadataSource, 'product-unit');
    assert.equal(component.migration.state, 'product-unit');
    assert.deepEqual(Object.keys(component.surfaces).sort(), ['angular', 'react', 'vue', 'web']);
    for (const surface of Object.values(component.surfaces)) {
      assert.equal(surface.authoringMode, 'product-unit');
      assert.deepEqual(surface.legacyPaths, []);
      assert.ok(surface.authoringPaths[0].startsWith(component.facets.canonicalRoot));
      assert.ok(surface.projectionPath?.startsWith('packages/' + surface.package + '/'));
      assert.ok(surface.publicEntrypoints.length > 0);
    }
  }
});

test('Composite families retain canonical ownership and stable five-port projections', () => {
  for (const id of Object.keys(compositeFamily)) {
    const component = graph.components.find((entry) => entry.unitId === id);
    assert.ok(component, id + ' must be discovered');
    assert.equal(component.id, 'component:' + id);
    assert.equal(component.responsibility, 'composite-widgets');
    assert.equal(component.family, compositeFamily[id]);
    assert.equal(component.facets.canonicalRoot, 'product/components/composite-widgets/' + compositeFamily[id] + '/' + id + '/');
    assert.equal(component.facets.legacyRoot, null);
    assert.equal(component.metadataSource, 'product-unit');
    assert.equal(component.migration.state, 'product-unit');
    assert.deepEqual(Object.keys(component.surfaces).sort(), ['angular', 'elements', 'react', 'vue', 'web']);
    for (const surface of Object.values(component.surfaces)) {
      assert.equal(surface.authoringMode, 'product-unit');
      assert.deepEqual(surface.legacyPaths, []);
      assert.ok(surface.authoringPaths[0].startsWith(component.facets.canonicalRoot));
      assert.ok(surface.projectionPath?.startsWith('packages/' + surface.package + '/'));
      assert.ok(surface.publicEntrypoints.length > 0);
    }
  }
});

test('AppShell and SideNav retain canonical five-port projections', () => {
  for (const id of ['app-shell', 'side-nav']) {
    const component = graph.components.find((entry) => entry.unitId === id);
    assert.ok(component, id + ' must be discovered');
    assert.equal(component.responsibility, 'application-structures');
    assert.equal(component.facets.canonicalRoot, 'product/components/application-structures/' + id + '/');
    assert.equal(component.facets.legacyRoot, null);
    assert.equal(component.migration.state, 'product-unit');
    assert.deepEqual(Object.keys(component.surfaces).sort(), ['angular', 'elements', 'react', 'vue', 'web']);
  }
});

test('Layout keeps Web as styling authority and projects only thin React authoring components', () => {
  const component = graph.components.find((entry) => entry.unitId === 'layout');
  assert.ok(component);
  assert.equal(component.responsibility, 'composition-primitives');
  assert.equal(component.facets.canonicalRoot, 'product/components/composition-primitives/layout/');
  assert.equal(component.facets.legacyRoot, null);
  assert.equal(component.migration.state, 'product-unit');
  assert.deepEqual(Object.keys(component.surfaces).sort(), ['react', 'web']);
  assert.deepEqual(component.surfaces.web.publicEntrypoints, ['@vyrnforge/web/styles/layout.css']);
  assert.deepEqual(component.surfaces.react.publicEntrypoints, ['@vyrnforge/react/layout']);

  for (const pkg of graph.packages) {
    assert.equal(Boolean(pkg.manifest.exports?.['./layout']), pkg.id === 'react',
      pkg.name + ' must not clone React layout adapters in other ports');
  }
});

test('Shared behavior uses canonical Core capability ownership without component-shaped runtime units', () => {

  for (const id of ['collection-navigation', 'typeahead-matching']) {
    const capability = graph.units.find((entry) => entry.id === `capability:${id}`);
    assert.ok(capability, id + ' must be a canonical Core capability');
    assert.equal(capability.kind, 'capability');
    assert.equal(capability.authoringMode, 'product-unit');
    assert.equal(capability.migration.state, 'product-unit');
    assert.equal(capability.legacyNodes.length, 0);
    assert.deepEqual(capability.packages, ['core']);
    assert.deepEqual(Object.keys(capability.surfaces), ['core']);
    assert.deepEqual(capability.surfaces.core.authoringPaths, [`product/capabilities/${id}/core/`]);
    assert.equal(capability.surfaces.core.projectionPath, `packages/core/src/capabilities/${id}/`);
    assert.ok(capability.surfaces.core.publicEntrypoints.includes(`@vyrnforge/core/${id}`));
  }

  for (const retired of ['portal', 'presence']) {
    assert.equal(graph.components.some((entry) => entry.unitId === retired), false);
  }

});

test('Elemental-primitives responsibility families preserve deliberate Native Web product ownership', () => {
  assert.equal(graph.components.some((entry) => entry.unitId === 'elemental-primitives'), false);
  assert.equal(graph.components.some((entry) => entry.unitId === 'media'), false);
  assert.equal(graph.components.some((entry) => entry.unitId === 'mark'), false);

  for (const id of ['code', 'kbd']) {
    const component = graph.components.find((entry) => entry.unitId === id);
    assert.ok(component, id + ' must be discovered as specialized Typography');
    assert.equal(component.id, 'component:' + id);
    assert.equal(component.responsibility, 'elemental-primitives');
    assert.equal(component.facets.canonicalRoot, 'product/components/elemental-primitives/typography/' + id + '/');
    assert.equal(component.facets.legacyRoot, null);
    assert.equal(component.metadataSource, 'product-unit');
    assert.equal(component.migration.state, 'product-unit');
    assert.deepEqual(Object.keys(component.surfaces), ['web', 'react']);
    assert.deepEqual(component.surfaces.react.authoringPaths, ['product/components/elemental-primitives/typography/' + id + '/react/']);
    assert.equal(component.surfaces.react.projectionPath, 'packages/react/src/components/' + id + '/');
    assert.ok(component.surfaces.react.publicEntrypoints.includes('@vyrnforge/react/' + id));
    assert.deepEqual(component.surfaces.web.authoringPaths, ['product/components/elemental-primitives/typography/' + id + '/web/']);
    assert.equal(component.surfaces.web.projectionPath, 'packages/web/src/components/' + id + '/');
    assert.ok(component.surfaces.web.publicEntrypoints.includes('@vyrnforge/web/styles/' + id + '.css'));
  }

  const image = graph.components.find((entry) => entry.unitId === 'image');
  assert.ok(image, 'image must be discovered as native-backed Media');
  assert.equal(image.id, 'component:image');
  assert.equal(image.responsibility, 'elemental-primitives');
  assert.equal(image.facets.canonicalRoot, 'product/components/elemental-primitives/media/image/');
  assert.equal(image.facets.legacyRoot, null);
  assert.equal(image.metadataSource, 'product-unit');
  assert.equal(image.migration.state, 'product-unit');
  assert.deepEqual(Object.keys(image.surfaces).sort(), ['react', 'web']);
  assert.deepEqual(image.surfaces.web.authoringPaths, ['product/components/elemental-primitives/media/image/web/']);
  assert.equal(image.surfaces.web.projectionPath, 'packages/web/src/components/image/');
  assert.ok(image.surfaces.web.publicEntrypoints.includes('@vyrnforge/web/styles/image.css'));

  const icon = graph.components.find((entry) => entry.unitId === 'icon');
  assert.ok(icon, 'icon must be discovered as genuine Media primitive');
  assert.equal(icon.responsibility, 'elemental-primitives');
  assert.equal(icon.facets.canonicalRoot, 'product/components/elemental-primitives/media/icon/');
  assert.deepEqual(Object.keys(icon.surfaces).sort(), ['angular', 'elements', 'react', 'vue', 'web']);


  assert.ok(graph.components.some((entry) => entry.unitId === 'skeleton'));
  assert.ok(graph.components.some((entry) => entry.unitId === 'progress'));
  assert.equal(graph.components.some((entry) => entry.unitId === 'loading'), false);

  const loading = graph.patterns.find((entry) => entry.unitId === 'loading');
  assert.ok(loading, 'loading must own async feedback as a Pattern outside component ownership');
  assert.equal(loading.id, 'pattern:loading');
  assert.equal(loading.kind, 'pattern');
  assert.equal(loading.responsibility, null);
  assert.equal(loading.facets.canonicalRoot, 'product/patterns/loading/');
  assert.equal(loading.facets.legacyRoot, null);
  assert.equal(loading.metadataPath, 'product/patterns/loading/pattern.json');
  assert.equal(loading.metadataSource, 'product-unit');
  assert.equal(loading.migration.state, 'product-unit');
  assert.deepEqual(Object.keys(loading.surfaces), ['web', 'react']);
  assert.ok(loading.surfaces.react.publicEntrypoints.includes('@vyrnforge/react/loading'));
  assert.ok(loading.surfaces.web.publicEntrypoints.includes('@vyrnforge/web/styles/loading.css'));
});

test('settings pattern is documentation-only and references existing React evidence', () => {
  const pattern = graph.patterns.find((entry) => entry.id === 'pattern:settings-navigation');
  assert.ok(pattern.documentationAvailable);
  assert.deepEqual(pattern.surfaces, {});
  assert.deepEqual(pattern.publicEntrypoints, []);
  assert.deepEqual(pattern.packages, []);
  const reference = pattern.exampleReferences[0];
  assert.equal(reference.id, 'app-shell/settings-navigation');
  assert.equal(reference.owner, 'component:app-shell');
  assert.deepEqual(reference.frameworks.map((entry) => entry.framework), ['react']);
  assert.equal(reference.evidence.port, 'react');
  assert.equal(reference.evidence.fixtureUrl, '/components/app-shell/settings-navigation-react.html');
  assert.equal(reference.evidence.testName, 'settings navigation preserves deep links, route history, title and focus while local state remains local');
  assert.deepEqual([...new Set(reference.frameworks[0].usage.map((entry) => entry.component))].sort(), ['app-shell', 'button', 'drawer', 'icon', 'input', 'link', 'side-nav', 'tabs', 'text', 'tooltip']);
  assert.ok(graph.patterns.find((entry) => entry.id === 'pattern:loading').publicEntrypoints.includes('@vyrnforge/web/styles/loading.css'));
  const closure = reference.frameworks[0].usageClosure;
  assert.ok(closure.some((edge) => edge.component === 'dialog' && edge.port === 'react'));
  assert.ok(closure.some((edge) => edge.component === 'dialog' && edge.port === 'web'));
  assert.ok(!closure.some((edge) => edge.port === 'vue'));
});

test('retired native-control specializations stay out of the Product Graph', () => {
  for (const id of ['number-input', 'color-input', 'temporal-input', 'theme-toggle']) {
    assert.equal(graph.components.some((entry) => entry.unitId === id), false, id + ' must not remain a standalone component product unit');
  }
});


test('retired TemporalField stays out of the Product Graph and public package surfaces', () => {
  assert.equal(graph.components.some((entry) => entry.unitId === 'temporal-field'), false);
  for (const pkg of graph.packages) {
    assert.equal(Boolean(pkg.manifest.exports?.['./temporal-field']), false, pkg.name + ' must not export retired TemporalField');
    assert.equal(Boolean(pkg.manifest.exports?.['./styles/temporal-field.css']), false, pkg.name + ' must not export retired TemporalField CSS');
  }
});
