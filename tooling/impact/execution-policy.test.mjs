import { strict as assert } from 'node:assert';
import { test } from 'vitest';
import { browserExecution, coLocateDocsEvidence } from './execution-policy.mjs';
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
