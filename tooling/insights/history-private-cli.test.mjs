import assert from 'node:assert/strict';
import { test } from 'vitest';
import { privateReportManifest, privateFailureManifest, privateManifestDigest, privateRecoveryInputs, privatePublishExitCode } from './history-private-cli.mjs';

const input = { source: 'a'.repeat(40), base: 'b'.repeat(40), runId: '1', runAttempt: '1' };
const reports = { source: { fixture: 1 }, distribution: { fixture: 2 }, bundle: { fixture: 3 },
  change: { fixture: 4 }, replay: { fixture: 5 } };
test('private handoff commits to every report and exact dispatch identity', () => {
  const manifest = privateReportManifest(input, reports);
  const digest = privateManifestDigest(manifest);
  assert.equal(digest.length, 64);
  assert.equal(privateManifestDigest(privateReportManifest(input, structuredClone(reports))), digest);
  assert.notEqual(privateManifestDigest(privateReportManifest({ ...input, runAttempt: '2' }, reports)), digest);
  assert.notEqual(privateManifestDigest(privateReportManifest(input, { ...reports, replay: { fixture: 6 } })), digest);
  const { replay: _replay, ...partial } = reports;
  assert.throws(() => privateReportManifest(input, partial));
  assert.throws(() => privateReportManifest(input, { ...reports, unexpected: {} }));
});

test('failed handoff is bound to the dispatch and rejects raw diagnostics', () => {
  const failure = { input, stage: 'capture', reason: 'capture-stage-failed', failedAt: '2026-01-01T00:00:00.000Z' };
  const digest = privateManifestDigest(privateFailureManifest(input, failure));
  assert.notEqual(digest, privateManifestDigest(privateReportManifest(input, reports)));
  assert.throws(() => privateFailureManifest({ ...input, runAttempt: '2' }, failure));
  assert.throws(() => privateFailureManifest(input, { ...failure, reason: 'raw error text' }));
  assert.throws(() => privateFailureManifest(input, { ...failure, report: {} }));
});

test('recovery binds the original sealed capture rather than the new dispatch identity', () => {
  const env = { GITHUB_JOB: 'recover', VF_INSIGHTS_TRUST_MODE: 'owner-reviewed',
    VF_INSIGHTS_SOURCE_SHA: 'c'.repeat(40), VF_INSIGHTS_BASE_SHA: input.base,
    GITHUB_RUN_ID: '2', GITHUB_RUN_ATTEMPT: '1',
    VF_INSIGHTS_RECOVERY_SOURCE_SHA: input.source, VF_INSIGHTS_RECOVERY_BASE_SHA: input.base,
    VF_INSIGHTS_RECOVERY_RUN_ID: input.runId, VF_INSIGHTS_RECOVERY_RUN_ATTEMPT: input.runAttempt,
    VF_INSIGHTS_MANIFEST_SHA256: privateManifestDigest(privateReportManifest(input, reports)) };
  assert.deepEqual(privateRecoveryInputs(env), input);
  assert.equal(privateManifestDigest(privateReportManifest(privateRecoveryInputs(env), reports)), env.VF_INSIGHTS_MANIFEST_SHA256);
  for (const bad of [{ GITHUB_JOB: 'publish' }, { VF_INSIGHTS_TRUST_MODE: 'protected' },
    { VF_INSIGHTS_RECOVERY_RUN_ID: '2' }, { VF_INSIGHTS_RECOVERY_RUN_ATTEMPT: '' },
    { VF_INSIGHTS_RECOVERY_SOURCE_SHA: 'main' }, { VF_INSIGHTS_MANIFEST_SHA256: '' }]) {
    assert.throws(() => privateRecoveryInputs({ ...env, ...bad }));
  }
});

test('publishing exit contract distinguishes a saved partial batch from rejection', () => {
  assert.equal(privatePublishExitCode('equal'), 0);
  assert.equal(privatePublishExitCode('partial'), 3);
  for (const status of ['different', 'incompatible', 'unavailable']) {
    assert.equal(privatePublishExitCode(status), 2);
  }
  assert.throws(() => privatePublishExitCode('unknown'));
});
