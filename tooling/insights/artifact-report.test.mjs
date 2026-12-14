import assert from 'node:assert/strict';
import { test } from 'vitest';
import { normalizeMeasurement, comparableMeasurements, canonicalJson } from './contract.mjs';
import { createArtifactMeasurement, rootSubpathComparisons } from './artifact-report.mjs';
import { bundleTotals } from './artifact-validation.mjs';
import { byteCounts } from './package-archive.mjs';

const context = { repository: 'example/synthetic', commitSha: 'a'.repeat(40), graphSchemaVersion: 3,
  toolchain: { node: 'synthetic' }, configuration: {}, lockfileSha256: 'b'.repeat(64),
  resolvedExternalDependenciesSha256: 'c'.repeat(64), artifactSetSha256: 'd'.repeat(64),
  measuredAt: '2026-01-01T00:00:00.000Z' };
const subject = { kind: 'consumerScenario', id: 'component:synthetic:react' };
function scenario(route = 'root') {
  return { id: 'synthetic:react:' + route + ':minified', version: 1, route,
    imports: [{ specifier: '@vyrnforge/synthetic' + (route === 'subpath' ? '/selected' : ''), exports: ['Selected'] }],
    css: [], external: [], minify: true };
}
function payload() {
  const bytes = Buffer.from('export const Selected=1;');
  const inputs = [{ path: 'node_modules/@vyrnforge/synthetic/index.js', bytes: bytes.length, sha256: byteCounts(bytes).sha256 }];
  const files = [{ path: 'out/index.js', category: 'javascript', ...byteCounts(bytes),
    retainedInputs: [{ path: inputs[0].path, bytesInOutput: 10 }], externalImports: [], exports: ['Selected'] }];
  return { files, inputs, totals: bundleTotals(files, inputs) };
}
test('v1 artifact identity binds exact artifact set; unavailable observations are not zero', () => {
  const a = createArtifactMeasurement(context, 'consumerBundle', subject, scenario(), payload());
  const b = createArtifactMeasurement({ ...context, artifactSetSha256: 'e'.repeat(64) }, 'consumerBundle', subject, scenario(), payload());
  assert.notEqual(a.measurementId, b.measurementId);
  assert.equal(canonicalJson(normalizeMeasurement(a)), canonicalJson(a));
  assert.equal(comparableMeasurements(a, createArtifactMeasurement(context, 'consumerBundle', subject, scenario('subpath'), payload())), false);
  const unavailable = createArtifactMeasurement(context, 'consumerBundle', subject, scenario(), null, 'unsupported', ['synthetic reason']);
  assert.ok(unavailable.metrics.every(metric => metric.value === null));
  assert.equal(comparableMeasurements(a, unavailable), false);
  const wrong = structuredClone(a);
  wrong.consumerBundle.data.totals.javascript.bytes += 1;
  assert.throws(() => normalizeMeasurement(wrong));
  const unsafe = structuredClone(a);
  unsafe.consumerBundle.data.files[0].path = '../escape.js';
  assert.throws(() => normalizeMeasurement(unsafe));
});
test('root and subpath require equivalent named selections and report explicit unavailable comparisons', () => {
  const make = (route, overrides = {}) => {
    const s = { ...scenario(route), ...overrides };
    return { scenario: s, measurement: createArtifactMeasurement(context, 'consumerBundle', subject, s, payload()) };
  };
  const root = make('root');
  const subpath = make('subpath');
  assert.equal(rootSubpathComparisons([root, subpath])[0].status, 'measured');
  assert.throws(() => rootSubpathComparisons([root]));
  assert.throws(() => rootSubpathComparisons([root, make('subpath', { minify: false })]));
  const missing = { ...subpath, measurement: createArtifactMeasurement(context, 'consumerBundle', subject, subpath.scenario, null, 'unsupported', ['no export']) };
  assert.equal(rootSubpathComparisons([root, missing])[0].deltas, null);
});

test('Web root inapplicability retains null metrics and does not erase a failed subpath', () => {
  const web = route => ({ ...scenario(route), surface: 'web',
    id: 'synthetic:web:' + route + ':minified',
    imports: [{ specifier: '@vyrnforge/web' + (route === 'subpath' ? '/selected' : ''), exports: ['Selected'] }] });
  const root = { scenario: web('root'), measurement: createArtifactMeasurement(context, 'consumerBundle',
    subject, web('root'), null, 'notApplicable', ['No named runtime exports']) };
  const subpath = { scenario: web('subpath'), measurement: createArtifactMeasurement(context, 'consumerBundle',
    subject, web('subpath'), payload()) };
  assert.ok(root.measurement.metrics.every(metric => metric.status === 'notApplicable' && metric.value === null));
  const [comparison] = rootSubpathComparisons([root, subpath]);
  assert.equal(comparison.status, 'notApplicable');
  assert.equal(comparison.deltas, null);
  const failed = { ...subpath, measurement: createArtifactMeasurement(context, 'consumerBundle',
    subject, subpath.scenario, null, 'failed', ['Build failed']) };
  assert.equal(rootSubpathComparisons([root, failed])[0].status, 'unsupported');
  assert.throws(() => createArtifactMeasurement(context, 'consumerBundle', subject, web('subpath'),
    null, 'notApplicable', ['No export']));
  assert.throws(() => createArtifactMeasurement(context, 'consumerBundle', subject, scenario(),
    null, 'notApplicable', ['No export']));
});
