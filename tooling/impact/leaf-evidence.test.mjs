import { strict as assert } from 'node:assert';
import { test } from 'vitest';
import { selectIndependentLeafProfile, selectProductUnitLeafProfile } from './leaf-evidence.mjs';

const react = 'packages/react/test/components/kbd/ssr.test.mjs';
const web = 'packages/web/test/foundation/visually-hidden.test.mjs';
const docs = {
  'tsconfig.base.json': { compilerOptions: {} },
  'nx.json': { targetDefaults: { test: { dependsOn: ['build'] }, build: { dependsOn: ['^build'] } } },
};
for (const owner of ['react', 'web', 'icons']) {
  const build = { options: { command: 'node tooling/product/build-projected-package.mjs ' + owner } };
  docs['packages/' + owner + '/project.json'] = {
    name: '@vyrnforge/' + owner, targets: {
      build,
      typecheck: { options: { command: 'node tooling/product/typecheck-projected-package.mjs ' + owner + ' && pnpm exec tsc -p packages/' + owner + '/tsconfig.test.json && node tooling/verify/api-reports.mjs --packages ' + owner } },
      test: { executor: 'nx:run-commands', options: { command: 'pnpm exec vitest run --project ' + owner }, dependsOn: owner === 'react' ? ['build', { projects: ['@vyrnforge/icons'], target: 'build' }] : ['build'] },
    },
  };
  docs['packages/' + owner + '/tsconfig.test.json'] = { extends: '../../tsconfig.base.json', compilerOptions: {}, include: ['test/**/*.types.ts'] };
}
const fixture = (overrides = {}, configs = docs) => selectIndependentLeafProfile({
  paths: [react], modifiedPaths: [react], packageTestFiles: { react: [react] }, repositoryWide: false, mode: 'pr',
  fileExists: () => true, readJson: file => structuredClone(configs[file]), ...overrides,
});
test('Git-proven independent roots and required Nx build dependencies are selected', () => {
  assert.deepEqual(fixture(), { kind: 'package-js', buildProjects: ['@vyrnforge/icons', '@vyrnforge/react'] });
  assert.deepEqual(fixture({ paths: [react, web], modifiedPaths: [react, web], packageTestFiles: { react: [react], web: [web] } }),
    { kind: 'package-js', buildProjects: ['@vyrnforge/icons', '@vyrnforge/react', '@vyrnforge/web'] });
  assert.deepEqual(fixture({ paths: ['README.md'], modifiedPaths: ['README.md'], packageTestFiles: null }),
    { kind: 'repository-markdown', buildProjects: [] });
});
test('unproven, new/deleted, mixed and broad scopes never omit evidence', () => {
  for (const overrides of [
    { modifiedPaths: undefined }, { modifiedPaths: [] }, { fileExists: () => false }, { repositoryWide: true },
    { mode: 'scheduled' }, { mode: 'release' }, { mode: 'local' }, { packageTestFiles: null },
    { paths: [react, 'tooling/impact/plan.test.mjs'], modifiedPaths: [react, 'tooling/impact/plan.test.mjs'] },
    { paths: ['AGENTS.md'], modifiedPaths: ['AGENTS.md'], packageTestFiles: null },
  ]) assert.equal(fixture(overrides), null);
});
test('changed or unknown compiler, execution and build dependency contracts fail closed', () => {
  for (const mutate of [
    c => { c['tsconfig.base.json'].compilerOptions.allowJs = true; },
    c => { c['packages/react/tsconfig.test.json'].include.push('test/**/*.mjs'); },
    c => { c['packages/react/project.json'].targets.test.dependsOn.push('prepare'); },
    c => { c['packages/react/project.json'].targets.typecheck.options.command += ' && new-check'; },
    c => { c['nx.json'].targetDefaults.test.dependsOn.push('lint'); },
    c => { delete c['packages/icons/project.json']; },
  ]) { const configs = structuredClone(docs); mutate(configs); assert.equal(fixture({}, configs), null); }
});

const root = 'product/components/composite-widgets/choice-value/range-slider/';
const unit = root + 'test/unit/interval.test.mjs';
const source = root + 'shared/interval.ts';
const unitConfigs = {
  'product/project.json': { name: 'product-conformance', targets: {
    test: { executor: 'nx:run-commands', options: { command: 'pnpm exec vitest run --project product' } },
    lint: { options: { command: 'pnpm exec eslint product --max-warnings=0' } },
    typecheck: { options: { command: 'pnpm exec tsc -p product/tsconfig.conformance.json' } },
  } },
  'product/tsconfig.conformance.json': { extends: '../tsconfig.base.json', compilerOptions: {}, include: ['components/**/test/conformance/public-api.types.ts'] },
  'tsconfig.base.json': { compilerOptions: {} },
  'nx.json': { targetDefaults: { test: { dependsOn: ['build'] } } },
};
const unitTexts = {
  'vitest.config.mjs': `name: 'product',
          environment: 'node',
          include: [
            'product/_test-support/**/*.test.mjs',
            'product/capabilities/**/test/**/*.test.mjs',
            'product/components/**/test/unit/**/*.test.mjs',
          ],
          exclude: ['product/*/test/browser/**'],
          testTimeout: 30_000,`,
  [unit]: "import assert from 'node:assert/strict';\nimport { test } from 'vitest';\nimport { bounds } from '../../shared/interval.ts';\ntest('bounds', () => assert.ok(bounds(1, 2, 1)));",
  [source]: 'export function bounds(a: number, b: number) { return [a, b]; }',
};
const productUnit = (overrides = {}, configs = unitConfigs, texts = unitTexts) => selectProductUnitLeafProfile({
  paths: [unit], modifiedPaths: [unit], mode: 'pr', ownerRoot: () => root,
  fileExists: file => Object.hasOwn(texts, file), readJson: file => structuredClone(configs[file]), readText: file => texts[file],
  ...overrides,
});
test('Git-proven graph-owned source-only unit witness selects exact test without a build', () => {
  assert.deepEqual(productUnit(), { kind: 'product-unit', buildProjects: [], testFiles: [unit] });
  assert.deepEqual(productUnit({ mode: 'main' }), productUnit());
});
test('unproven, mixed, source, unknown and artifact-consuming unit changes retain conventional evidence', () => {
  for (const overrides of [
    { modifiedPaths: [] }, { modifiedPaths: undefined }, { mode: 'scheduled' }, { mode: 'local' }, { ownerRoot: () => null },
    { paths: [unit, source], modifiedPaths: [unit, source] }, { paths: [source], modifiedPaths: [source] },
    { fileExists: () => false },
  ]) assert.equal(productUnit(overrides), null);
  for (const changed of [
    { [unit]: unitTexts[unit] + "\nimport { render } from '@vyrnforge/react';" },
    { [unit]: unitTexts[unit] + "\nawait import('../../shared/interval.ts');" },
    { [source]: "import { thing } from '@vyrnforge/core'; export const bounds = thing;" },
    { 'vitest.config.mjs': 'unknown config' },
  ]) assert.equal(productUnit({}, unitConfigs, { ...unitTexts, ...changed }), null);
  for (const mutate of [
    c => { c['product/project.json'].targets.build = {}; },
    c => { c['product/project.json'].targets.test.dependsOn = ['prepare']; },
    c => { c['product/tsconfig.conformance.json'].include.push('**/*.mjs'); },
    c => { c['tsconfig.base.json'].compilerOptions.checkJs = true; },
    c => { c['nx.json'].targetDefaults.test.dependsOn.push('lint'); },
  ]) { const configs = structuredClone(unitConfigs); mutate(configs); assert.equal(productUnit({}, configs), null); }
});
