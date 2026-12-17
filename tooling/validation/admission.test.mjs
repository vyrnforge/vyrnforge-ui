import { strict as assert } from 'node:assert';
import { test } from 'vitest';
import { verifyEvidence, verifyPolicy } from './admission.mjs';
import { makeMergeGroupReceipt, verifyArtifactInventory, verifyProducerIds, verifyReadinessEvidence } from './integration-receipt.mjs';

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

test('queue admission accepts only exact active group and complete group-specific evidence', () => {
  const { plan, report } = fixture();
  plan.mode = report.mode = 'merge-group';
  const mode = { ...context, mode: 'merge-group' };
  verifyPolicy(plan, report, structuredClone(plan), mode);
  verifyEvidence(plan, report, mode);
  assert.throws(() => verifyEvidence(plan, report, context), /unexpected admission plan mode/);
  const ref = 'refs/heads/gh-readonly-queue/main/pr-42-example';
  const params = { plan, report, group: { base_sha: plan.baseRevision, head_sha: context.revision, base_ref: 'refs/heads/main', head_ref: ref }, candidate: context.revision,
    tree: 'c'.repeat(40), activeHead: context.revision, runRef: ref, repository: 'example/ui', runId: context.runId, attempt: context.runAttempt, results: ['success', 'success', 'success'] };
  assert.equal(makeMergeGroupReceipt(params).kind, 'merge-group');
  for (const overrides of [{ activeHead: 'd'.repeat(40) }, { runRef: 'refs/heads/other' }, { results: ['success', 'cancelled', 'success'] },
    { group: { ...params.group, base_sha: 'd'.repeat(40) } }, { group: { ...params.group, head_sha: 'd'.repeat(40) } }]) {
    assert.throws(() => makeMergeGroupReceipt({ ...params, ...overrides }));
  }
  const artifacts = ['semantic-impact-merge-group-attempt-1', 'validation-summary-merge-group-attempt-1'].map((name, index) => ({ name, id: index + 1, expired: false, size_in_bytes: 10, digest: 'sha256:' + 'a'.repeat(64) }));
  assert.equal(verifyArtifactInventory(plan, artifacts, 1).length, 2);
  assert.throws(() => verifyArtifactInventory(plan, artifacts.map(item => ({ ...item, name: item.name.replace('merge-group', 'pr') })), 1));
});

test('parallel readiness independently rejects failed, stale or divergent evidence before issuing a receipt', () => {
  const { plan, report } = fixture();
  assert.deepEqual(verifyReadinessEvidence(plan, report, structuredClone(plan), context), ['success', 'success', 'success']);
  for (const mutate of [
    (p, r, q) => { q.changedPaths = ['different.ts']; },
    (p, r) => { r.runAttempt = '2'; },
    (p, r) => { r.validation.evidence[0].result = 'failure'; },
    (p, r) => { r.validation.evidence[1].result = 'cancelled'; },
    (p, r) => { r.validation.evidence.pop(); },
  ]) {
    const { plan, report } = fixture();
    const recomputed = structuredClone(plan);
    mutate(plan, report, recomputed);
    assert.throws(() => verifyReadinessEvidence(plan, report, recomputed, context));
  }
  assert.throws(() => verifyReadinessEvidence(plan, report, structuredClone(plan), { ...context, targetedResult: 'cancelled' }));
});

test('admission rejects a missing or divergent concrete execution scope before receipt issuance', () => {
  for (const [key, value] of Object.entries({
    packageTestFiles: { react: ['packages/react/test/button.test.mjs'] },
    ssrOnlyPackages: ['react'],
    toolingTestFiles: ['tooling/impact/'],
    browserSpecFiles: { react: ['button.spec.ts'] },
    docsBrowserFiles: ['button.spec.ts'],
    docsSourceTestFiles: ['button.test.ts'],
  })) {
    const { plan, report } = fixture();
    plan[key] = value;
    report.productImpact[key] = structuredClone(value);
    verifyReadinessEvidence(plan, report, structuredClone(plan), context);
    delete report.productImpact[key];
    assert.throws(() => verifyReadinessEvidence(plan, report, structuredClone(plan), context), /execution scope mismatch/);
    report.productImpact[key] = [];
    assert.throws(() => verifyReadinessEvidence(plan, report, structuredClone(plan), context), /execution scope mismatch/);
  }
  const { plan, report } = fixture();
  plan.selectors.componentLintOnly = true;
  assert.throws(() => verifyReadinessEvidence(plan, report, structuredClone(plan), context), /lint-only scope mismatch/);
});

test('receipt inventory rejects two required names sharing one artifact ID', () => {
  const { plan } = fixture();
  const artifacts = ['semantic-impact-pr-attempt-1', 'validation-summary-pr-attempt-1'].map(name => ({
    name, id: 42, expired: false, size_in_bytes: 10, digest: 'sha256:' + 'a'.repeat(64),
  }));
  assert.throws(() => verifyArtifactInventory(plan, artifacts, 1), /aliased evidence artifact identity/);
  artifacts[1].id = 43;
  assert.equal(verifyArtifactInventory(plan, artifacts, 1).length, 2);
});

test('receipt inventory binds exact distinct producer IDs for local and parallel execution', () => {
  const artifacts = [{ id: 42 }, { id: 43 }];
  assert.doesNotThrow(() => verifyProducerIds(artifacts, '42', '43'));
  for (const [plan, summary] of [['43', '42'], ['42', '42'], ['', '43'], ['42', '44']]) {
    assert.throws(() => verifyProducerIds(artifacts, plan, summary));
  }
});

test('admission rejects missing or changed independent leaf build-root proof', () => {
  const { plan, report } = fixture();
  plan.independentLeafProfile = { kind: 'package-js', buildProjects: ['@vyrnforge/icons', '@vyrnforge/react'] };
  assert.throws(() => verifyPolicy(plan, report, structuredClone(plan), context), /independentLeafProfile/);
  report.productImpact.independentLeafProfile = structuredClone(plan.independentLeafProfile);
  verifyPolicy(plan, report, structuredClone(plan), context);
  report.productImpact.independentLeafProfile.buildProjects.pop();
  assert.throws(() => verifyPolicy(plan, report, structuredClone(plan), context), /independentLeafProfile/);
});
