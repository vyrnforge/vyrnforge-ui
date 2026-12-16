import { strict as assert } from 'node:assert';
import { test } from 'vitest';
import { browserExecution } from './execution-policy.mjs';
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
