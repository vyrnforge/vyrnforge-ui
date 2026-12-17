import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fullDocsShards, verifyDocsCoverage } from './docs-shards.mjs';

const laneSelectors = {
  'repository-contracts': null,
  components: 'componentsRequired',
  'package-artifacts': 'packageArtifactsRequired',
  'release-intent': 'releaseRequired',
  documentation: 'docsRequired',
  browser: 'browserRequired',
};

function identity(plan, report, context) {
  assert.match(context.revision, /^[0-9a-f]{40}$/, 'missing exact candidate revision');
  assert.match(context.runId, /^[1-9][0-9]*$/, 'missing workflow run identity');
  assert.match(context.runAttempt, /^[1-9][0-9]*$/, 'missing workflow attempt identity');
  assert.equal(plan.mode, context.mode ?? 'pr', 'unexpected admission plan mode');
  assert.ok(['pr', 'merge-group'].includes(plan.mode), 'invalid admission mode');
  assert.equal(report.mode, plan.mode, 'summary mode mismatch');
  assert.equal(plan.headRevision, context.revision, 'plan revision mismatch');
  assert.equal(report.revision, context.revision, 'summary revision mismatch');
  assert.match(plan.baseRevision, /^[0-9a-f]{40}$/, 'missing exact baseline');
  assert.equal(report.baseRevision, plan.baseRevision, 'summary baseline mismatch');
  assert.equal(report.runId, context.runId, 'summary run mismatch');
  assert.equal(report.runAttempt, context.runAttempt, 'summary attempt mismatch; full rerun required');
  assert.equal(report.schemaVersion, 2, 'unexpected summary schema');
  assert.deepEqual(report.changedPaths, plan.changedPaths, 'changed-path mismatch');
  assert.deepEqual(report.productImpact.browserScopes, plan.browserScopes, 'browser scope mismatch');
  assert.deepEqual(report.productImpact.typeOnlyProjects, plan.typeOnlyProjects ?? null, 'compiler scope mismatch');
  // Compare concrete execution scopes, not just the high-level lane booleans.
  // This is especially important when a receipt may later stand in for a lane.
  for (const key of ['packageTestFiles', 'independentLeafProfile', 'ssrOnlyPackages', 'toolingTestFiles', 'browserSpecFiles', 'docsBrowserFiles', 'docsSourceTestFiles']) {
    assert.deepEqual(report.productImpact[key] ?? null, plan[key] ?? null, 'execution scope mismatch: ' + key);
  }
  assert.equal(report.productImpact.componentLintOnly ?? false, plan.selectors.componentLintOnly ?? false, 'lint-only scope mismatch');
  assert.deepEqual(report.validation.selectedScopes, plan.validationScopes.filter((scope) => scope.selected), 'selected scope mismatch');
  assert.deepEqual(report.validation.skippedScopes, plan.validationScopes.filter((scope) => !scope.selected), 'skipped scope mismatch');
  assert.deepEqual(report.validation.executionPrerequisites, plan.executionPrerequisites, 'prerequisite mismatch');
  for (const selector of Object.values(laneSelectors).filter(Boolean)) {
    assert.equal(typeof plan.selectors[selector], 'boolean', 'missing or invalid selector: ' + selector);
  }
  assert.equal(Array.isArray(report.validation.evidence), true, 'missing lane evidence');
  assert.equal(report.validation.evidence.length, Object.keys(laneSelectors).length, 'incorrect lane count');
  const evidence = new Map(report.validation.evidence.map((lane) => [lane.id, lane]));
  for (const [id, selector] of Object.entries(laneSelectors)) {
    const lane = evidence.get(id);
    assert.ok(lane, 'missing or duplicate lane: ' + id);
    assert.equal(lane.required, selector === null || plan.selectors[selector], 'lane selection mismatch: ' + id);
  }
  return evidence;
}

export function verifyPolicy(plan, report, recomputed, context) {
  const evidence = identity(plan, report, context);
  assert.deepEqual(plan, recomputed, 'producer plan differs from recomputed exact candidate');
  assert.equal(evidence.get('repository-contracts').result, 'success', 'repository policy evidence did not pass');
}

function metric(record, name, accepted) {
  const entries = record.metrics.filter((entry) => entry.name === name);
  assert.equal(entries.length, 1, 'missing or duplicate browser metric: ' + name);
  assert.ok(accepted.includes(entries[0].result), 'unsuccessful browser metric: ' + name);
}

export function verifyEvidence(plan, report, context) {
  const evidence = identity(plan, report, context);
  assert.equal(context.targetedResult, 'success', 'targeted validation did not pass');
  assert.equal(report.result, 'pass', 'selected evidence summary failed');
  for (const lane of evidence.values()) {
    assert.equal(lane.result, lane.required ? 'success' : 'skipped', 'unexpected execution result: ' + lane.id);
    assert.equal(lane.disposition, lane.required ? 'pass' : 'not-selected', 'unexpected disposition: ' + lane.id);
  }

  if (fullDocsShards(plan)) {
    verifyDocsCoverage(report.validation.docsShardEvidence, context);
  } else assert.equal(report.validation.docsShardEvidence ?? null, null, 'unexpected documentation shard evidence');

  // Admission deliberately rejects partial-attempt evidence until
  // exact prior-attempt provenance can be established. Full reruns remain safe.
  const records = report.validation.executionMetrics;
  assert.ok(Array.isArray(records), 'missing execution metrics');
  assert.equal(plan.selectors.browserRequired, plan.browserScopes.length > 0, 'inconsistent browser selection');
  assert.equal(records.length, plan.selectors.browserRequired ? 1 + plan.browserScopes.length : 0, 'missing or extra browser metric records');
  if (!plan.selectors.browserRequired) return;
  for (const record of records) {
    assert.equal(record.schemaVersion, 1, 'unknown browser metric schema');
    assert.equal(record.revision, context.revision, 'stale or missing browser metric revision');
    assert.ok(Array.isArray(record.metrics), 'missing browser metrics');
  }
  const producers = records.filter((record) => record.scope === 'browser-prerequisites');
  assert.equal(producers.length, 1, 'missing or duplicate browser prerequisite evidence');
  assert.equal(producers[0].browserProfile, 'chromium', 'wrong browser profile');
  metric(producers[0], 'browser-runtime', ['success', 'reused']);
  metric(producers[0], 'build-prerequisite', ['success']);
  const grouped = plan.browserExecution === 'grouped';
  if (grouped) {
    assert.equal(producers[0].execution, 'grouped');
    metric(producers[0], 'browser-runner-dependencies', ['success']);
  } else assert.notEqual(producers[0].execution, 'grouped');
  for (const scope of plan.browserScopes) {
    const consumers = records.filter((record) => record.scope === 'browser-port' && record.port === scope.port);
    assert.equal(consumers.length, 1, 'missing or duplicate browser consumer: ' + scope.port);
    const consumer = consumers[0];
    assert.deepEqual(consumer.components, scope.components, 'browser component scope mismatch');
    assert.deepEqual(consumer.specFiles, plan.browserSpecFiles?.[scope.port] ?? null, 'browser test file scope mismatch');
    assert.ok(consumer.report && /^[a-f0-9]{64}$/.test(consumer.report.sha256), 'missing retained browser result report');
    assert.ok(['expected', 'unexpected', 'flaky', 'skipped'].every(key => Number.isSafeInteger(consumer.report[key]) && consumer.report[key] >= 0), 'invalid browser report counts');
    assert.equal(consumer.report.unexpected, 0);
    assert.ok(consumer.report.expected + consumer.report.flaky > 0, 'no executed browser cases');
    if (grouped) {
      assert.equal(consumer.execution, 'grouped');
      assert.equal(consumer.cache?.sameRunnerBuild, true, 'missing co-located build');
    } else {
      assert.notEqual(consumer.execution, 'grouped');
      assert.equal(consumer.cache?.buildArtifactRestored, true, 'browser build artifact not restored');
      metric(consumer, 'browser-runtime-recovery', ['success', 'reused']);
      for (const name of ['browser-runner-dependencies', 'build-artifact-restore']) metric(consumer, name, ['success']);
    }
    metric(consumer, 'browser-test', ['success']);
  }
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const [mode, planPath, reportPath, recomputedPath] = process.argv.slice(2);
  const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
  const context = {
    mode: process.env.GITHUB_EVENT_NAME === 'merge_group' ? 'merge-group' : 'pr',
    revision: process.env.GITHUB_SHA ?? '',
    runId: process.env.GITHUB_RUN_ID ?? '',
    runAttempt: process.env.GITHUB_RUN_ATTEMPT ?? '',
    targetedResult: process.env.TARGETED_VALIDATION,
  };
  if (mode === 'policy') verifyPolicy(read(planPath), read(reportPath), read(recomputedPath), context);
  else if (mode === 'evidence') verifyEvidence(read(planPath), read(reportPath), context);
  else throw new Error('unknown admission mode');
  console.log('Shadow admission passed: ' + mode);
}
