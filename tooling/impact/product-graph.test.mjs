import { strict as assert } from 'node:assert';
import { test } from 'vitest';
import { createSemanticImpact } from './plan.mjs';
import { impactProductView } from '../product/product-graph-view.mjs';

// These cases classify a stable repository snapshot. Filesystem discovery is
// independently tested; do not reconstruct the same graph for every scenario.
const discovery = impactProductView();
const planFor = (paths, options = {}) => createSemanticImpact(paths, { discovery, ...options });

test('canonical React source stays port-local while selecting its actual docs consumer', () => {
  const discovery = {
    packages: [{ name: 'react', manifest: {} }],
    components: [{
      component: 'button',
      status: 'implemented',
      root: 'product/components/interactive-controls/button/',
      roots: ['product/components/interactive-controls/button/'],
      ports: {
        react: {
          paths: ['product/components/interactive-controls/button/react/'],
          browser: true,
          dependencies: [],
          types: null,
          ssr: null,
        },
      },
      metadataPath: 'product/components/interactive-controls/button/component.json',
      documentationGroup: 'actions',
    }],
    ownedUnits: [],
  };

  const impact = createSemanticImpact(
    ['product/components/interactive-controls/button/react/index.ts'],
    { discovery },
  );

  assert.deepEqual(impact.components, ['button']);
  assert.deepEqual(impact.packages, ['react']);
  assert.deepEqual(impact.browserPorts, ['react']);
  assert.deepEqual(impact.browserScopes, [{ port: 'react', components: ['button'] }]);
  assert.equal(impact.repositoryWide, false);
  assert.equal(impact.selectors.docsRequired, true);
  assert.equal(impact.selectors.packageArtifactsRequired, false);
});

test('Product Graph infrastructure changes fail closed to broad evidence', () => {
  const impact = planFor(['tooling/product/discover-product-graph.mjs']);
  assert.equal(impact.repositoryWide, true);
  assert.ok(impact.semanticEvidence.includes('impact'));
  assert.equal(impact.selectors.packageArtifactsRequired, true);
  assert.equal(impact.selectors.browserRequired, true);
  assert.equal(impact.selectors.docsRequired, true);
  assert.equal(impact.selectors.releaseRequired, true);
});


test('pattern-owned settings evidence follows actual example dependencies, not unrelated ports', () => {
  const graph = planFor(['product/patterns/settings-navigation/docs/index.md']);
  assert.ok(graph.selectors.docsRequired);
  assert.ok(!graph.browserScopes.some((scope) => scope.components.includes('settings-navigation')));
  const drawer = planFor(['product/components/composite-widgets/transient-surfaces/drawer/react/index.ts']);
  assert.ok(drawer.browserScopes.some((scope) => scope.port === 'react' && scope.components.includes('settings-navigation')));
  assert.equal(drawer.selectors.docsRequired, true);
  const source = planFor(['product/components/application-structures/app-shell/examples/settings-navigation/react.tsx']);
  assert.ok(source.browserScopes.some((scope) => scope.port === 'react' && scope.components.includes('settings-navigation')));
  assert.ok(source.selectors.docsRequired);
  const shared = planFor(['product/capabilities/collection-navigation/core/index.ts']);
  assert.ok(shared.browserScopes.some((scope) => scope.port === 'react' && scope.components.includes('settings-navigation')));
  const unrelated = planFor(['product/components/interactive-controls/button/vue/index.ts']);
  assert.ok(!unrelated.browserScopes.some((scope) => scope.port === 'react' && scope.components.includes('settings-navigation')));
});


test('pattern-owned settings task selects transitive Dialog React and Web CSS changes without unrelated port fanout', () => {
  for (const path of [
    'product/components/composite-widgets/transient-surfaces/dialog/react/index.ts',
    'product/components/composite-widgets/transient-surfaces/dialog/web/dialog.css',
  ]) {
    const impact = planFor([path]);
    assert.ok(impact.browserScopes.some((scope) => scope.port === 'react' && scope.components.includes('settings-navigation')), path);
    assert.equal(impact.repositoryWide, false);
    assert.deepEqual(impact.unknownPaths, []);
  }
  const unrelated = planFor(['product/components/composite-widgets/transient-surfaces/dialog/vue/index.ts']);
  assert.ok(!unrelated.browserScopes.some((scope) => scope.port === 'react' && scope.components.includes('settings-navigation')));
});
