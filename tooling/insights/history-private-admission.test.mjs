import assert from 'node:assert/strict';
import { test } from 'vitest';
import { privateHistoryRepository, privateWorkflowIdentity, verifyPrivateWorkflow } from './history-private-admission.mjs';

const env = {
  GITHUB_ACTIONS: 'true', GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_REPOSITORY: privateHistoryRepository,
  GITHUB_REF: 'refs/heads/main', GITHUB_REF_PROTECTED: 'true',
  GITHUB_WORKFLOW_REF: privateHistoryRepository + '/.github/workflows/insights-capture.yml@refs/heads/main',
  GITHUB_REPOSITORY_ID: '12345', GITHUB_ACTOR: 'synthetic-owner', GITHUB_TRIGGERING_ACTOR: 'synthetic-owner', VF_INSIGHTS_OWNER_LOGIN: 'synthetic-owner',
  VF_INSIGHTS_COST_ATTESTATION: 'no-incremental-paid-usage-verified',
  VF_INSIGHTS_VISIBILITY_ATTESTATION: 'private-visibility-restricted', VF_INSIGHTS_WRITER_TOKEN: 'synthetic_token',
};
const repo = { full_name: privateHistoryRepository, id: 12345, private: true, visibility: 'private',
  owner: { login: 'vyrnforge' }, archived: false };
const owner = { permission: 'admin', user: { login: 'synthetic-owner' } };

test('private history refuses public, automatic, unprotected and unattested workflows', () => {
  for (const change of [
    { GITHUB_REPOSITORY: 'vyrnforge/vyrnforge-ui' }, { GITHUB_EVENT_NAME: 'pull_request' },
    { GITHUB_EVENT_NAME: 'schedule' }, { GITHUB_REF_PROTECTED: 'false' },
    { GITHUB_REF: 'refs/heads/other' }, { GITHUB_WORKFLOW_REF: 'other' },
    { VF_INSIGHTS_COST_ATTESTATION: '' }, { VF_INSIGHTS_VISIBILITY_ATTESTATION: '' },
    { VF_INSIGHTS_OWNER_LOGIN: 'another-owner' }, { GITHUB_TRIGGERING_ACTOR: 'another-user' }, { VF_INSIGHTS_WRITER_TOKEN: '' },
  ]) assert.throws(() => privateWorkflowIdentity({ ...env, ...change }));
  assert.deepEqual(privateWorkflowIdentity(env), { repositoryId: '12345', actor: 'synthetic-owner' });
});

test('private admission verifies repository identity, privacy and named owner administration', async () => {
  const request = (r = repo, o = owner) => async (url, options) => {
    assert.ok(url.startsWith('https://api.github.com/repos/' + privateHistoryRepository));
    assert.equal(options.redirect, 'error');
    return { ok: true, json: async () => url.endsWith('/permission') ? o : r };
  };
  assert.deepEqual(await verifyPrivateWorkflow(env, request()), { repositoryId: '12345', actor: 'synthetic-owner' });
  for (const change of [
    { id: 12346 }, { private: false }, { visibility: 'internal' }, { full_name: 'other/repo' },
    { owner: { login: 'other' } }, { archived: true },
  ]) await assert.rejects(verifyPrivateWorkflow(env, request({ ...repo, ...change })));
  await assert.rejects(verifyPrivateWorkflow(env, request(repo, { ...owner, permission: 'write' })));
  await assert.rejects(verifyPrivateWorkflow(env, async () => ({ ok: false })));
  let calls = 0;
  await assert.rejects(verifyPrivateWorkflow({ ...env, GITHUB_EVENT_NAME: 'push' }, async () => { calls++; }));
  assert.equal(calls, 0);
});

test('measurement stage admits the private context only without writer credentials', () => {
  const uncredentialed = { ...env, VF_INSIGHTS_WRITER_TOKEN: '' };
  assert.deepEqual(privateWorkflowIdentity(uncredentialed, { writer: false }), { repositoryId: '12345', actor: 'synthetic-owner' });
  for (const change of [{ VF_INSIGHTS_WRITER_TOKEN: 'synthetic' }, { GH_TOKEN: 'synthetic' }, { GITHUB_TOKEN: 'synthetic' }]) {
    assert.throws(() => privateWorkflowIdentity({ ...uncredentialed, ...change }, { writer: false }));
  }
});
