import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'vitest';
import { consumerEntry, measureConsumerBundle, missingBundleRouteStatus } from './bundle-engine.mjs';
import { consumerScenarios } from './bundle-scenarios.mjs';

test('same named export through root and granular entry; actual retained inputs and CSS side effects', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'vf-bundle-fixture-'));
  try {
    const pkg = path.join(root, 'node_modules/@vyrnforge/synthetic');
    mkdirSync(pkg, { recursive: true });
    const put = (file, value) => writeFileSync(path.join(pkg, file), value);
    put('package.json', JSON.stringify({ name: '@vyrnforge/synthetic', type: 'module',
      exports: { '.': './index.js', './selected': './selected.js', './unused': './unused.js' },
      sideEffects: ['*.css'] }));
    put('index.js', "export { Selected } from './selected.js'; export { Unused } from './unused.js';");
    put('selected.js', "import './selected.css'; export const Selected = 'selected';");
    put('unused.js', "export const Unused = 'unused';");
    put('selected.css', '.selected { color: red; }');
    const scenario = { imports: [{ specifier: '@vyrnforge/synthetic', exports: ['Selected'] }],
      css: [], external: [], minify: true };
    const a = await measureConsumerBundle(root, scenario);
    const b = await measureConsumerBundle(root, { ...scenario,
      imports: [{ specifier: '@vyrnforge/synthetic/selected', exports: ['Selected'] }] });
    assert.deepEqual(a.totals, b.totals);
    assert.ok(a.files.some(file => file.category === 'css'));
    const retained = value => value.files.flatMap(file => file.retainedInputs).filter(input => input.bytesInOutput > 0);
    assert.ok(!retained(a).some(input => input.path.endsWith('unused.js')));
    const combined = await measureConsumerBundle(root, { ...scenario,
      imports: [{ specifier: '@vyrnforge/synthetic', exports: ['Selected', 'Unused'] }] });
    assert.ok(retained(combined).some(input => input.path.endsWith('unused.js')));
    assert.deepEqual(await measureConsumerBundle(root, scenario), a);
    await assert.rejects(measureConsumerBundle(root, { ...scenario,
      imports: [{ specifier: '@vyrnforge/synthetic', exports: ['Missing'] }] }));
    assert.throws(() => consumerEntry([{ specifier: '@vyrnforge/synthetic', exports: ['x;'] }], []));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('peer policies preserve exact emitted evidence and combined shared dependencies', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'vf-bundle-peer-fixture-'));
  try {
    const pkg = path.join(root, 'node_modules/@vyrnforge/synthetic');
    const peer = path.join(root, 'node_modules/synthetic-peer');
    mkdirSync(pkg, { recursive: true });
    mkdirSync(peer, { recursive: true });
    writeFileSync(path.join(peer, 'package.json'), JSON.stringify({ name: 'synthetic-peer', type: 'module', exports: './index.js' }));
    writeFileSync(path.join(peer, 'index.js'), 'export function peer(x) { return x.toUpperCase(); }');
    writeFileSync(path.join(pkg, 'package.json'), JSON.stringify({ name: '@vyrnforge/synthetic', type: 'module', exports: { '.': './index.js' }, sideEffects: false }));
    writeFileSync(path.join(pkg, 'index.js'), "import { peer } from 'synthetic-peer'; export function A(x) { return peer(x); } export function B(x) { return peer(x + '!'); }");
    const scenario = { imports: [{ specifier: '@vyrnforge/synthetic', exports: ['A'] }], css: [], external: ['synthetic-peer'], minify: true };
    const excluded = await measureConsumerBundle(root, scenario);
    const included = await measureConsumerBundle(root, { ...scenario, external: [] });
    assert.ok(excluded.files.some(file => file.externalImports.includes('synthetic-peer')));
    assert.ok(!excluded.inputs.some(input => input.path.includes('/synthetic-peer/')));
    assert.ok(included.inputs.some(input => input.path.includes('/synthetic-peer/')));
    assert.ok(!included.files.some(file => file.externalImports.includes('synthetic-peer')));
    const combined = await measureConsumerBundle(root, { ...scenario, external: [],
      imports: [{ specifier: '@vyrnforge/synthetic', exports: ['A', 'B'] }] });
    assert.equal(combined.inputs.filter(input => input.path.includes('/synthetic-peer/')).length, 1);
    assert.equal(combined.files.find(file => file.category === 'javascript').exports.length, 2);
    const raw = await measureConsumerBundle(root, { ...scenario, external: [], minify: false });
    assert.notEqual(raw.files.find(file => file.category === 'javascript').sha256, included.files.find(file => file.category === 'javascript').sha256);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('empty Web root is not applicable, but missing exports and failed discovery are not', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'vf-bundle-route-'));
  try {
    const pkg = path.join(root, 'node_modules/@vyrnforge/web');
    mkdirSync(pkg, { recursive: true });
    writeFileSync(path.join(pkg, 'package.json'), JSON.stringify({ name: '@vyrnforge/web', type: 'module',
      exports: { '.': './index.js', './selected': './selected.js' } }));
    writeFileSync(path.join(pkg, 'index.js'), 'export {};');
    writeFileSync(path.join(pkg, 'selected.js'), 'export const Selected = 1;');
    const scenario = { surface: 'web', route: 'root', imports: [{ specifier: '@vyrnforge/web', exports: ['Selected'] }],
      css: [], external: [], minify: true };
    const classify = async value => {
      try { await measureConsumerBundle(root, value); } catch (error) { return missingBundleRouteStatus(root, value, error); }
      throw new Error('Expected missing export');
    };
    assert.equal(await classify(scenario), 'notApplicable');
    const subpath = { ...scenario, route: 'subpath', imports: [{ specifier: '@vyrnforge/web/selected', exports: ['Selected'] }] };
    assert.ok((await measureConsumerBundle(root, subpath)).files.length);
    assert.equal(await classify({ ...subpath, imports: [{ specifier: '@vyrnforge/web/selected', exports: ['Missing'] }] }), 'unsupported');
    assert.equal(await classify({ ...scenario, surface: 'react' }), 'unsupported');
    writeFileSync(path.join(pkg, 'index.js'), 'export const Other = 1;');
    assert.equal(await classify(scenario), 'unsupported');
    assert.equal(await missingBundleRouteStatus(root, scenario, new Error('Unexpected build failure')), 'failed');
    writeFileSync(path.join(pkg, 'index.js'), 'import "absent-dependency"; export {};');
    assert.equal(await missingBundleRouteStatus(root, scenario, { errors: [{ text: 'No matching export' }] }), 'failed');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('only reviewed type-only Web Input with CSS is an inapplicable runtime route', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'vf-type-only-route-'));
  try {
    const pkg = path.join(root, 'node_modules/@vyrnforge/web');
    mkdirSync(pkg, { recursive: true });
    writeFileSync(path.join(pkg, 'package.json'), JSON.stringify({ name: '@vyrnforge/web', type: 'module',
      exports: { './input': './input.js', './other': './other.js', './styles/input.css': './input.css' } }));
    writeFileSync(path.join(pkg, 'input.js'), 'export {};');
    writeFileSync(path.join(pkg, 'other.js'), 'export {};');
    writeFileSync(path.join(pkg, 'input.css'), 'input { color: red; }');
    const component = (id, css) => ({ id: 'component:' + id, unitId: id,
      surfaces: { web: { package: 'web', publicEntrypoints: ['@vyrnforge/web/' + id, ...(css ? ['@vyrnforge/web/styles/input.css'] : [])], authoringPaths: [] } } });
    const graph = { components: [component('input', true), component('other', true)],
      packages: [{ id: 'web', name: '@vyrnforge/web', manifest: { exports: {} } }] };
    const plan = await consumerScenarios(graph, root, { allComponents: true });
    const web = plan.unavailable.filter(row => row.surface === 'web');
    assert.equal(web.find(row => row.component === 'component:input').status, 'notApplicable');
    assert.equal(web.find(row => row.component === 'component:other').status, 'unsupported');
    const css = plan.scenarios.filter(row => row.component === 'component:input');
    assert.equal(css.length, 2);
    assert.ok((await measureConsumerBundle(root, css[0])).files.some(file => file.category === 'css'));
    graph.components[0] = component('input', false);
    const noCss = await consumerScenarios(graph, root, { allComponents: true });
    assert.equal(noCss.unavailable.find(row => row.component === 'component:input' && row.surface === 'web').status, 'unsupported');
    graph.components[0] = component('input', true);
    writeFileSync(path.join(pkg, 'input.js'), 'import "absent-dependency"; export {};');
    const broken = await consumerScenarios(graph, root, { allComponents: true });
    assert.equal(broken.unavailable.find(row => row.component === 'component:input' && row.surface === 'web').status, 'failed');
  } finally { rmSync(root, { recursive: true, force: true }); }
});
