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


test('required private graphics evidence cannot be skipped or treated as public browser success', () => withTemp((directory) => {
  const planPath = path.join(directory, 'plan.json');
  const outputDir = path.join(directory, 'out');
  const graphics = plan();
  graphics.selectors.graphicsPreviewRequired = true;
  graphics.selectors.docsRequired = true;
  writeFileSync(planPath, JSON.stringify(graphics));
  const result = spawnSync(process.execPath, [script, '--plan', planPath, '--output-dir', outputDir], {
    env: { ...passingEnvironment(), VF_RESULT_GRAPHICS: 'skipped' }, encoding: 'utf8',
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /graphics-preview=skipped/);
  const report = JSON.parse(readFileSync(path.join(outputDir, 'validation-summary.json'), 'utf8'));
  assert.equal(report.validation.evidence.find((entry) => entry.id === 'graphics-preview').disposition, 'fail');
  assert.equal(report.validation.evidence.find((entry) => entry.id === 'graphics').disposition, 'not-selected');
  execFileSync(process.execPath, [script, '--plan', planPath, '--output-dir', outputDir], {
    env: { ...passingEnvironment(), VF_RESULT_DOCS: 'success', VF_RESULT_GRAPHICS: 'skipped' }, stdio: 'pipe',
  });
  const passing = JSON.parse(readFileSync(path.join(outputDir, 'validation-summary.json'), 'utf8'));
  assert.equal(passing.validation.evidence.find((entry) => entry.id === 'graphics-preview').disposition, 'pass');
  graphics.selectors.graphicsCandidateRequired = true;
  writeFileSync(planPath, JSON.stringify(graphics));
  const candidate = spawnSync(process.execPath, [script, '--plan', planPath, '--output-dir', outputDir], {
    env: { ...passingEnvironment(), VF_RESULT_DOCS: 'success', VF_RESULT_GRAPHICS: 'skipped' }, encoding: 'utf8',
  });
  assert.notEqual(candidate.status, 0);
  assert.match(candidate.stderr, /graphics=skipped/);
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
