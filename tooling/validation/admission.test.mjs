import { strict as assert } from 'node:assert';
import { test } from 'vitest';
import { verifyEvidence, verifyPolicy } from './admission.mjs';

const context = { revision: 'a'.repeat(40), runId: '100', runAttempt: '1', targetedResult: 'success', policyResult: 'success' };
function fixture(browser = false) {
  const plan = {
    mode: 'pr',
    headRevision: context.revision,
    baseRevision: 'b'.repeat(40),
    changedPaths: ['test.ts'],
    browserScopes: browser ? [{ port: 'react', components: ['button'] }] : [],
    browserSpecFiles: null,
    typeOnlyProjects: browser ? null : ['@vyrnforge/react'],
    validationScopes: [{ scope: 'architecture', selected: true }],
    executionPrerequisites: ['dependencies'],
    selectors: {
      componentsRequired: true, packageArtifactsRequired: false, releaseRequired: false,
      docsRequired: false, browserRequired: browser,
    },
  };
  const metric = (name, result = 'success') => ({ name, result });
  const records = browser ? [
    { schemaVersion: 1, scope: 'browser-prerequisites', revision: context.revision, browserProfile: 'chromium',
      metrics: [metric('browser-runtime', 'reused'), metric('build-prerequisite')] },
    { schemaVersion: 1, scope: 'browser-port', revision: context.revision, port: 'react', components: ['button'],
      specFiles: null, cache: { buildArtifactRestored: true }, report: { expected: 1, unexpected: 0, flaky: 0, skipped: 0, sha256: 'a'.repeat(64) },
      metrics: [metric('browser-runtime-recovery', 'reused'), metric('browser-runner-dependencies'),
        metric('build-artifact-restore'), metric('browser-test')] },
  ] : [];
  const report = {
    schemaVersion: 2, mode: 'pr', revision: context.revision, baseRevision: plan.baseRevision,
    runId: context.runId, runAttempt: context.runAttempt, changedPaths: plan.changedPaths,
    result: 'pass', productImpact: { browserScopes: plan.browserScopes, typeOnlyProjects: plan.typeOnlyProjects },
    validation: { selectedScopes: plan.validationScopes, skippedScopes: [], executionPrerequisites: plan.executionPrerequisites,
      executionMetrics: records, evidence: [
        ['repository-contracts', true], ['components', true], ['package-artifacts', false],
        ['release-intent', false], ['documentation', false], ['browser', browser],
      ].map(([id, required]) => ({ id, required, result: required ? 'success' : 'skipped', disposition: required ? 'pass' : 'not-selected' })) },
  };
  return { plan, report };
}

test('shadow admission accepts exact compiler-only and browser plans', () => {
  for (const browser of [false, true]) {
    const { plan, report } = fixture(browser);
    verifyPolicy(plan, report, structuredClone(plan), context);
    verifyEvidence(plan, report, context);
  }
});

test('policy rejects stale identity, missing selector, duplicate lane, failed repository and plan drift', () => {
  const cases = [
    (p, r) => { r.revision = 'stale'; },
    (p, r) => { r.runId = '99'; },
    (p, r) => { r.runAttempt = '2'; },
    (p) => { delete p.selectors.docsRequired; },
    (p, r) => { r.validation.evidence[1] = r.validation.evidence[0]; },
    (p, r) => { r.validation.evidence[0].result = 'failure'; },
    (p, r, recomputed) => { recomputed.changedPaths = ['runtime.ts']; },
  ];
  for (const mutate of cases) {
    const { plan, report } = fixture();
    const recomputed = structuredClone(plan);
    mutate(plan, report, recomputed);
    assert.throws(() => verifyPolicy(plan, report, recomputed, context));
  }
});

test('evidence rejects cancellation, absent required lane, unexpected optional result and missing browser evidence', () => {
  for (const result of ['cancelled', 'failure', 'skipped']) {
    const { plan, report } = fixture();
    report.validation.evidence[1].result = result;
    assert.throws(() => verifyEvidence(plan, report, context));
  }
  const cases = [
    (p, r) => { r.validation.evidence.pop(); },
    (p, r) => { r.validation.evidence[4].result = 'failure'; },
    (p, r) => { r.validation.executionMetrics.pop(); },
    (p, r) => { r.validation.executionMetrics[1] = r.validation.executionMetrics[0]; },
    (p, r) => { delete r.validation.executionMetrics[1].revision; },
    (p, r) => { r.validation.executionMetrics[1].components = ['slider']; },
    (p, r) => { r.validation.executionMetrics[1].specFiles = ['wrong.spec.ts']; },
    (p, r) => { r.validation.executionMetrics[1].cache.buildArtifactRestored = false; },
    (p, r) => { r.validation.executionMetrics[1].metrics.at(-1).result = 'failure'; },
  ];
  for (const mutate of cases) {
    const { plan, report } = fixture(true);
    mutate(plan, report);
    assert.throws(() => verifyEvidence(plan, report, context));
  }
  const { plan, report } = fixture();
  assert.throws(() => verifyEvidence(plan, report, { ...context, targetedResult: 'cancelled' }));

});

test('grouped admission requires one shared build and real per-port result reports', () => {
  const { plan, report } = fixture(true);
  plan.browserExecution = 'grouped';
  const [producer, consumer] = report.validation.executionMetrics;
  producer.execution = 'grouped';
  producer.metrics.push({ name: 'browser-runner-dependencies', result: 'success' });
  consumer.execution = 'grouped';
  consumer.cache = { sameRunnerBuild: true };
  consumer.metrics = [{ name: 'browser-test', result: 'success' }];
  verifyEvidence(plan, report, context);
  consumer.report.expected = 0;
  assert.throws(() => verifyEvidence(plan, report, context), /no executed/);
  consumer.report.expected = 1;
  consumer.cache.sameRunnerBuild = false;
  assert.throws(() => verifyEvidence(plan, report, context), /co-located/);
});
