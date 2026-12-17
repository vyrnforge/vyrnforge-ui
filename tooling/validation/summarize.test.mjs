import { strict as assert } from 'node:assert';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'vitest';

const script = path.resolve('tooling/validation/summarize.mjs');

function plan(overrides = {}) {
  return {
    mode: 'pr',
    headRevision: 'abc123',
    changedPaths: ['packages/react/src/components/button/index.ts'],
    components: ['button'],
    packages: ['react'],
    ownedUnits: [],
    browserScopes: [{ port: 'react', components: ['button'] }],
    packageArtifactPackages: [],
    repositoryWide: false,
    toolingTestFiles: ['tooling/impact/'],
    unknownPaths: [],
    validationScopes: [
      { scope: 'architecture', selected: true, because: 'repository invariants are always validated' },
      { scope: 'browser-behavior', selected: true, owner: 'react', because: 'react/button requires browser evidence' },
      { scope: 'package-public-entrypoint', selected: false, because: 'not selected for this impact' },
    ],
    executionPrerequisites: ['dependencies', 'browser-runtime:chromium', 'build:react', 'fixture:react:button'],
    selectors: {
      componentsRequired: true,
      packageArtifactsRequired: false,
      browserRequired: true,
      docsRequired: false,
      releaseRequired: false,
    },
    ...overrides,
  };
}

function withTemp(callback) {
  const directory = mkdtempSync(path.join(tmpdir(), 'vf-validation-summary-'));
  try { return callback(directory); }
  finally { rmSync(directory, { recursive: true, force: true }); }
}

function passingEnvironment(head = 'abc123') {
  return {
    ...process.env,
    VF_HEAD_SHA: head,
    VF_RESULT_REPOSITORY: 'success',
    VF_RESULT_COMPONENTS: 'success',
    VF_RESULT_PACKAGES: 'skipped',
    VF_RESULT_RELEASE: 'skipped',
    VF_RESULT_DOCS: 'skipped',
    VF_RESULT_BROWSER: 'success',
  };
}

test('summary records selected and skipped evidence without inventing package validation', () => withTemp((directory) => {
  const planPath = path.join(directory, 'plan.json');
  const outputDir = path.join(directory, 'out');
  writeFileSync(planPath, `${JSON.stringify(plan(), null, 2)}\n`);
  execFileSync(process.execPath, [script, '--plan', planPath, '--output-dir', outputDir], {
    env: passingEnvironment(),
    stdio: 'pipe',
  });
  const report = JSON.parse(readFileSync(path.join(outputDir, 'validation-summary.json'), 'utf8'));
  assert.equal(report.result, 'pass');
  assert.equal(report.schemaVersion, 2);
  assert.equal(report.revision, 'abc123');
  assert.deepEqual(report.productImpact.toolingTestFiles, ['tooling/impact/']);
  assert.deepEqual(report.productImpact.maintenanceChecks, { configFormatting: true, compatibility: true });
  assert.deepEqual(report.productImpact.browserScopes, [{ port: 'react', components: ['button'] }]);
  assert.equal(report.validation.evidence.find((item) => item.id === 'browser').disposition, 'pass');
  assert.equal(report.validation.evidence.find((item) => item.id === 'package-artifacts').disposition, 'not-selected');
  assert.deepEqual(report.validation.executionMetrics, []);
  assert.ok(readFileSync(path.join(outputDir, 'validation-summary.md'), 'utf8').includes('Relevant skipped scopes'));
}));

test('summary retains executor timing and cache reuse metrics', () => withTemp((directory) => {
  const planPath = path.join(directory, 'plan.json');
  const outputDir = path.join(directory, 'out');
  const metricsDir = path.join(directory, 'metrics');
  mkdirSync(metricsDir);
  writeFileSync(planPath, `${JSON.stringify(plan(), null, 2)}\n`);
  writeFileSync(path.join(metricsDir, 'browser-prerequisites.json'), `${JSON.stringify({
    schemaVersion: 1,
    scope: 'browser-prerequisites',
    revision: 'abc123',
    browserProfile: 'chromium',
    metrics: [
      { name: 'browser-runtime', durationSeconds: 18, result: 'success', cacheHit: false },
      { name: 'build-prerequisite', durationSeconds: 22, result: 'success', reused: false },
    ],
  })}\n`);
  writeFileSync(path.join(metricsDir, 'browser-react.json'), `${JSON.stringify({
    schemaVersion: 1,
    scope: 'browser-port',
    revision: 'abc123',
    port: 'react',
    components: ['button'],
    cache: { browserRuntimeHit: true, buildArtifactRestored: true },
    metrics: [
      { name: 'browser-runner-dependencies', durationSeconds: 8, result: 'success' },
      { name: 'build-artifact-restore', durationSeconds: 3, result: 'success' },
      { name: 'browser-test', durationSeconds: 41, result: 'success' },
    ],
  })}\n`);

  execFileSync(process.execPath, [script, '--plan', planPath, '--metrics-dir', metricsDir, '--output-dir', outputDir], {
    env: passingEnvironment(),
    stdio: 'pipe',
  });
  const report = JSON.parse(readFileSync(path.join(outputDir, 'validation-summary.json'), 'utf8'));
  assert.equal(report.validation.executionMetrics.length, 2);
  assert.equal(report.validation.executionMetrics.find((item) => item.port === 'react').cache.buildArtifactRestored, true);
  const markdown = readFileSync(path.join(outputDir, 'validation-summary.md'), 'utf8');
  assert.ok(markdown.includes('Execution timing'));
  assert.ok(markdown.includes('browser-test'));
  assert.ok(markdown.includes('exact-revision build artifact restored'));
}));

test('summary rejects executor metrics from a different revision', () => withTemp((directory) => {
  const planPath = path.join(directory, 'plan.json');
  const outputDir = path.join(directory, 'out');
  const metricsDir = path.join(directory, 'metrics');
  mkdirSync(metricsDir);
  writeFileSync(planPath, `${JSON.stringify(plan(), null, 2)}\n`);
  writeFileSync(path.join(metricsDir, 'browser-react.json'), `${JSON.stringify({
    schemaVersion: 1,
    scope: 'browser-port',
    revision: 'wrong-revision',
    port: 'react',
    metrics: [{ name: 'browser-test', durationSeconds: 10, result: 'success' }],
  })}\n`);
  const result = spawnSync(process.execPath, [script, '--plan', planPath, '--metrics-dir', metricsDir, '--output-dir', outputDir], {
    env: passingEnvironment(),
    encoding: 'utf8',
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /validation metrics revision mismatch/);
}));

test('summary is still written and exits non-zero when required evidence fails', () => withTemp((directory) => {
  const planPath = path.join(directory, 'plan.json');
  const outputDir = path.join(directory, 'out');
  writeFileSync(planPath, `${JSON.stringify(plan(), null, 2)}\n`);
  const result = spawnSync(process.execPath, [script, '--plan', planPath, '--output-dir', outputDir], {
    env: {
      ...passingEnvironment(),
      VF_RESULT_BROWSER: 'failure',
    },
    encoding: 'utf8',
  });
  assert.notEqual(result.status, 0);
  const report = JSON.parse(readFileSync(path.join(outputDir, 'validation-summary.json'), 'utf8'));
  assert.equal(report.result, 'fail');
  assert.equal(report.validation.evidence.find((item) => item.id === 'browser').disposition, 'fail');
}));


test('Pages-only plan passes while component suites are deliberately skipped', () => withTemp((directory) => {
  const planPath = path.join(directory, 'plan.json');
  const outputDir = path.join(directory, 'out');
  const pagesPlan = plan({
    changedPaths: ['apps/docs/native.css'],
    components: [],
    packages: [],
    browserScopes: [],
    selectors: {
      componentsRequired: false,
      packageArtifactsRequired: false,
      browserRequired: false,
      docsRequired: true,
      releaseRequired: false,
    },
  });
  writeFileSync(planPath, `${JSON.stringify(pagesPlan, null, 2)}\n`);
  execFileSync(process.execPath, [script, '--plan', planPath, '--output-dir', outputDir], {
    env: {
      ...passingEnvironment(),
      VF_RESULT_COMPONENTS: 'skipped',
      VF_RESULT_DOCS: 'success',
      VF_RESULT_BROWSER: 'skipped',
    },
    stdio: 'pipe',
  });
  const report = JSON.parse(readFileSync(path.join(outputDir, 'validation-summary.json'), 'utf8'));
  assert.equal(report.result, 'pass');
  assert.equal(report.validation.evidence.find((entry) => entry.id === 'repository-contracts').disposition, 'pass');
  assert.equal(report.validation.evidence.find((entry) => entry.id === 'components').disposition, 'not-selected');
  assert.equal(report.validation.evidence.find((entry) => entry.id === 'documentation').disposition, 'pass');
}));

test('required component lane failure is never mistaken for an allowed Pages-only skip', () => withTemp((directory) => {
  const planPath = path.join(directory, 'plan.json');
  const outputDir = path.join(directory, 'out');
  writeFileSync(planPath, `${JSON.stringify(plan(), null, 2)}\n`);
  const result = spawnSync(process.execPath, [script, '--plan', planPath, '--output-dir', outputDir], {
    env: { ...passingEnvironment(), VF_RESULT_COMPONENTS: 'failure' },
    encoding: 'utf8',
  });
  assert.notEqual(result.status, 0);
  const report = JSON.parse(readFileSync(path.join(outputDir, 'validation-summary.json'), 'utf8'));
  assert.equal(report.result, 'fail');
  assert.equal(report.validation.evidence.find((entry) => entry.id === 'components').disposition, 'fail');
}));


test('summary fails closed on a mismatched or missing producer plan revision', () => withTemp((directory) => {
  const planPath = path.join(directory, 'plan.json');
  const outputDir = path.join(directory, 'out');
  for (const headRevision of ['stale-revision', undefined]) {
    writeFileSync(planPath, JSON.stringify(plan({ headRevision })));
    const result = spawnSync(process.execPath, [script, '--plan', planPath, '--output-dir', outputDir], {
      env: passingEnvironment(),
      encoding: 'utf8',
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /semantic impact plan revision mismatch/);
  }
}));

test('Main reports admitted evidence reuse separately, never reusing a failed lane or deployment-producing docs', () => withTemp((directory) => {
  const planPath = path.join(directory, 'plan.json');
  const outputDir = path.join(directory, 'out');
  const mainPlan = plan({ mode: 'main', typeOnlyProjects: ['@vyrnforge/react'], selectors: { componentsRequired: true, packageArtifactsRequired: false, browserRequired: false, docsRequired: false, releaseRequired: false } });
  writeFileSync(planPath, JSON.stringify(mainPlan));
  const env = { ...passingEnvironment(), VF_REUSE_ADMITTED_EVIDENCE: 'true', VF_RECEIPT_RUN: '123', VF_RESULT_COMPONENTS: 'skipped', VF_RESULT_BROWSER: 'skipped' };
  execFileSync(process.execPath, [script, '--plan', planPath, '--output-dir', outputDir], { env, stdio: 'pipe' });
  const report = JSON.parse(readFileSync(path.join(outputDir, 'validation-summary.json'), 'utf8'));
  assert.equal(report.reusedAdmissionRun, '123');
  assert.equal(report.validation.evidence.find(item => item.id === 'components').disposition, 'reused');
  assert.equal(report.validation.evidence.find(item => item.id === 'repository-contracts').disposition, 'pass');
  for (const invalid of [{ ...env, VF_RESULT_COMPONENTS: 'failure' }, { ...env, VF_RESULT_REPOSITORY: 'skipped' }, { ...env, VF_RECEIPT_RUN: '' }]) {
    const result = spawnSync(process.execPath, [script, '--plan', planPath, '--output-dir', outputDir], { env: invalid, encoding: 'utf8' });
    assert.notEqual(result.status, 0);
  }
  mainPlan.selectors.docsRequired = true;
  mainPlan.selectors.docsDeployRequired = true;
  writeFileSync(planPath, JSON.stringify(mainPlan));
  assert.notEqual(spawnSync(process.execPath, [script, '--plan', planPath, '--output-dir', outputDir], { env, encoding: 'utf8' }).status, 0);
}));

test('runner-local summary uses the same report and fails closed on missing required markers', () => withTemp(directory => {
  const planPath = path.join(directory, 'plan.json');
  const local = path.join(directory, 'local');
  const separate = path.join(directory, 'separate');
  const localPlan = plan({ browserScopes: [], typeOnlyProjects: ['@vyrnforge/react'], selectors: {
    componentsRequired: true, packageArtifactsRequired: false, browserRequired: false, docsRequired: false, releaseRequired: false,
  } });
  writeFileSync(planPath, JSON.stringify(localPlan));
  const env = { PATH: process.env.PATH, GITHUB_RUN_ID: '12', GITHUB_RUN_ATTEMPT: '1', VF_HEAD_SHA: 'abc123',
    VF_RESULT_REPOSITORY: 'success', VF_RESULT_COMPONENTS: 'success', VF_COMPILER_ENVIRONMENT: JSON.stringify({ node: 'v26.1.0' }) };
  execFileSync(process.execPath, [script, '--plan', planPath, '--output-dir', local], { env, stdio: 'pipe' });
  execFileSync(process.execPath, [script, '--plan', planPath, '--output-dir', separate], { env: {
    ...env, VF_RESULT_PACKAGES: 'skipped', VF_RESULT_RELEASE: 'skipped', VF_RESULT_DOCS: 'skipped', VF_RESULT_BROWSER: 'skipped',
  }, stdio: 'pipe' });
  assert.deepEqual(JSON.parse(readFileSync(path.join(local, 'validation-summary.json'))),
    JSON.parse(readFileSync(path.join(separate, 'validation-summary.json'))));
  for (const marker of ['VF_RESULT_REPOSITORY', 'VF_RESULT_COMPONENTS']) {
    const incomplete = { ...env }; delete incomplete[marker];
    assert.notEqual(spawnSync(process.execPath, [script, '--plan', planPath, '--output-dir', local], { env: incomplete }).status, 0);
  }
}));
