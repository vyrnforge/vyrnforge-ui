import assert from 'node:assert/strict';
import { test } from 'vitest';
import { classifySource, ownershipIndex } from './source-classification.mjs';

const root = 'product/components/interactive-controls/example/';
const graph = {
  packages: ['core', 'web', 'react', 'vue'].map(id => ({ id, manifest: { exports: { '.': './dist/index.js' } } })),
  units: [], components: [], patterns: [],
};
const component = {
  id: 'component:example', kind: 'component', unitId: 'example', responsibility: 'interactive-controls',
  facets: { root, shared: root + 'shared/' },
  surfaces: Object.fromEntries(['react', 'vue'].map(target => [target, {
    target, package: target, authoringMode: 'product-unit',
    authoringPaths: [root + target + '/', root + 'shared/'], legacyPaths: [],
    publicEntrypoints: target === 'react' ? ['@vyrnforge/react/example'] : [],
    projectionPath: 'packages/' + target + '/src/components/example/',
  }])),
};
graph.units.push(component);
graph.components.push(component);
const index = ownershipIndex('/synthetic', graph);
const classify = (path, text = 'export const x = 1;') => classifySource({ path, kind: 'file' }, text, index);

test('shared authored source belongs to the component once; only admitted projections count', () => {
  const shared = classify(root + 'shared/logic.ts');
  assert.equal(shared.owner.id, 'component:example');
  assert.equal(shared.category, 'componentShared');
  assert.equal(shared.surface, 'shared');
  assert.deepEqual(shared.packageRefs, ['react']);
  assert.equal(shared.availability, 'included');
  const draft = classify(root + 'vue/index.ts');
  assert.equal(draft.availability, 'draft');
  assert.deepEqual(draft.packageRefs, []);
  assert.equal(draft.surface, 'vue');
});
test('facets take precedence over extension and projection source is excluded', () => {
  for (const [path, category] of [
    [root + 'react/docs/example.ts', 'documentation'],
    [root + 'examples/demo.ts', 'example'],
    [root + 'test/browser/example.ts', 'test'],
    [root + 'component.json', 'contract'],
    ['packages/react/src/components/example/index.ts', 'generatedProjection'],
    ['packages/web/src/styles/tokens.css', 'generatedSource'],
    ['tooling/tokens/source.mjs', 'tokens'],
    ['tooling/tokens/generate.mjs', 'tooling'],
  ]) {
    const content = category === 'generatedSource' ? '/* Generated from tooling/tokens/source.mjs. Do not edit directly. */' : 'export const x = 1;';
    assert.equal(classify(path, content).category, category);
  }
});
test('unknown, conflicting, unowned and type-only source do not become runtime implementation', () => {
  assert.equal(classify(root + 'unrecognized.ts').category, 'unknown');
  assert.equal(classify('product/components/unknown/react/index.ts').owner.state, 'unowned');
  assert.equal(classify(root + 'react/types.ts', 'export interface X { n: number }').category, 'publicTypes');
  const conflicting = { ...index, units: [...index.units, { ...component, id: 'component:other' }] };
  assert.equal(classifySource({ path: root + 'react/index.ts', kind: 'file' }, 'const x = 1;', conflicting).owner.state, 'ambiguous');
});

test('legacy non-admitted Web styling and authored package build inputs remain distinct from output', () => {
  const legacy = classify('packages/web/styles/index.css', '@layer reset;');
  assert.equal(legacy.owner.id, 'package:web');
  assert.equal(legacy.category, 'styling');
  assert.equal(legacy.availability, 'draft');
  assert.deepEqual(legacy.packageRefs, []);
  assert.equal(classify('packages/web/build/copy-assets.mjs').category, 'tooling');
  assert.equal(classify('packages/web/build/public-css-variable-debt.json', '{}').category, 'tooling');
  assert.equal(classify('packages/web/dist/styles.css').category, 'buildArtifact');
  assert.equal(classify('packages/web/unknown.css').category, 'unknown');
});
