import assert from 'node:assert/strict';
import { test } from 'vitest';
import { privateReportManifest, privateManifestDigest } from './history-private-cli.mjs';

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
