import { strict as assert } from 'node:assert';
import { test } from 'vitest';
import { browserExecution, coLocateDocsEvidence, coLocatePrSummary } from './execution-policy.mjs';
test('adaptive execution groups the measured small closure but retains broad and large parallel assurance', () => {
  const scopes = ['web', 'react', 'vue', 'angular'].map(port => ({ port, components: ['checkbox', 'radio', 'switch'] }));
  const plan = { mode: 'pr', repositoryWide: false, browserScopes: scopes };
  assert.equal(browserExecution(plan), 'grouped');
  for (const mode of ['scheduled', 'release']) assert.equal(browserExecution({ ...plan, mode }), 'matrix');
  assert.equal(browserExecution({ ...plan, repositoryWide: true }), 'matrix');
  assert.equal(browserExecution({ ...plan, browserScopes: [scopes[0]] }), 'matrix');
  assert.equal(browserExecution({ ...plan, browserScopes: [...scopes, { port: 'elements', components: ['checkbox'] }] }), 'matrix');
  assert.equal(browserExecution({ ...plan, browserScopes: [] }), 'none');
});

test('co-location never suppresses build, deployment, mixed or uncertain documentation evidence', () => {
  const plan = { repositoryWide: false, docsSourceTestFiles: ['apps/docs/example.test.mjs'], selectors: {
    docsRequired: true, docsBuildRequired: false, docsBrowserRequired: false, docsDeployRequired: false,
    componentsRequired: false, packageArtifactsRequired: false, browserRequired: false, releaseRequired: false,
  } };
  assert.equal(coLocateDocsEvidence(plan), true);
  for (const key of Object.keys(plan.selectors).filter(key => key !== 'docsRequired')) {
    assert.equal(coLocateDocsEvidence({ ...plan, selectors: { ...plan.selectors, [key]: true } }), false);
    assert.equal(coLocateDocsEvidence({ ...plan, selectors: { ...plan.selectors, [key]: undefined } }), false);
  }
  assert.equal(coLocateDocsEvidence({ ...plan, repositoryWide: true }), false);
  assert.equal(coLocateDocsEvidence({ ...plan, docsSourceTestFiles: null }), false);
  assert.equal(coLocateDocsEvidence({ ...plan, selectors: { ...plan.selectors, docsRequired: false } }), false);
});

test('PR summary co-location is limited to already executed runner-local lanes', () => {
  const plan = { mode: 'pr', repositoryWide: false, ssrOnlyPackages: null, typeOnlyProjects: null, packageTestFiles: null,
    selectors: { componentsRequired: false, componentLintOnly: false, docsRequired: false, docsBuildRequired: false,
      docsBrowserRequired: false, docsDeployRequired: false, packageArtifactsRequired: false, browserRequired: false, releaseRequired: false } };
  assert.equal(coLocatePrSummary(plan), true);
  const compiler = { ...plan, typeOnlyProjects: ['@vyrnforge/react'], selectors: { ...plan.selectors, componentsRequired: true } };
  assert.equal(coLocatePrSummary(compiler), true);
  const pkg = { ...compiler, typeOnlyProjects: null, packageTestFiles: { react: ['packages/react/test/button.test.mjs'] } };
  assert.equal(coLocatePrSummary(pkg), true);
  const sourceUnit = { ...plan, independentLeafProfile: { kind: 'product-unit', buildProjects: [], testFiles: ['product/components/composite-widgets/choice-value/range-slider/test/unit/interval.test.mjs'] }, selectors: { ...plan.selectors, componentsRequired: true } };
  assert.equal(coLocatePrSummary(sourceUnit), true);
  assert.equal(coLocatePrSummary({ ...sourceUnit, selectors: { ...sourceUnit.selectors, browserRequired: true } }), false);
  assert.equal(coLocatePrSummary({ ...sourceUnit, independentLeafProfile: { kind: 'product-unit', testFiles: [] } }), false);
  assert.equal(coLocatePrSummary({ ...plan, mode: 'merge-group' }), true);
  assert.equal(coLocatePrSummary({ ...plan, mode: 'main' }), false);
  assert.equal(coLocatePrSummary({ ...plan, repositoryWide: true }), false);
  assert.equal(coLocatePrSummary({ ...plan, selectors: { ...plan.selectors, componentsRequired: true } }), false);
  assert.equal(coLocatePrSummary({ ...pkg, ssrOnlyPackages: ['react'] }), false);
  assert.equal(coLocatePrSummary({ ...pkg, typeOnlyProjects: ['@vyrnforge/react'] }), false);
  const docs = { ...plan, docsSourceTestFiles: ['apps/docs/example.test.mjs'], selectors: { ...plan.selectors, docsRequired: true } };
  assert.equal(coLocatePrSummary(docs), true);
  for (const key of ['packageArtifactsRequired', 'browserRequired', 'releaseRequired', 'docsBuildRequired', 'docsBrowserRequired', 'docsDeployRequired']) {
    for (const value of [true, undefined]) {
      assert.equal(coLocatePrSummary({ ...plan, selectors: { ...plan.selectors, [key]: value } }), false);
      assert.equal(coLocatePrSummary({ ...docs, selectors: { ...docs.selectors, [key]: value } }), false);
    }
  }
});
