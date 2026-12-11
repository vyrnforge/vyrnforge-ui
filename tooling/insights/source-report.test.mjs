import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'vitest';
import { createSourceReport, serializeSourceReport, validateSourceReport } from './source-report.mjs';
import { parseSourceArgs, writeRestrictedReport } from './source-cli.mjs';

const digest = 'b'.repeat(64);
const sha = 'a'.repeat(40);
const owner = { state: 'owned', id: 'component:synthetic', candidates: [], reason: null };
const unknownOwner = { state: 'unowned', id: null, candidates: [], reason: 'synthetic unowned file' };
const noOwner = { state: 'notApplicable', id: null, candidates: [], reason: null };
const lines = (sloc, blank = 0, comment = 0) => ({ status: 'measured', physical: sloc + blank + comment, blank, comment, sloc });
const unavailable = status => ({ status, physical: null, blank: null, comment: null, sloc: null });
const record = (path, extra = {}) => ({
  path, owner, category: 'componentShared', availability: 'included', surface: 'shared',
  language: 'typescript', responsibility: 'interactive-controls', family: null, classificationReason: null,
  packageRefs: ['react', 'vue'], surfaceRefs: ['react', 'vue'], lines: lines(2, 1, 1), ...extra,
});
const lock = record('pnpm-lock.yaml', {
  owner: noOwner, category: 'tooling', availability: 'notApplicable', surface: null, language: 'yaml',
  responsibility: null, packageRefs: [], surfaceRefs: [], lines: unavailable('unsupported'),
});
function fixture(extra = [], measuredAt = '2026-01-01T00:00:00.000Z') {
  const records = [record('product/synthetic/shared.ts'), lock, ...extra];
  const entries = records.map(row => ({ path: row.path, oid: sha, kind: 'file', bytes: 12, contentSha256: digest }))
    .sort((a, b) => a.path < b.path ? -1 : 1);
  return createSourceReport({
    inventory: { commitSha: sha, treeSha: sha, treeListingSha256: digest, entries },
    records, configuration: { fixture: true }, toolchain: { parser: 'synthetic' },
    graphSchemaVersion: 3, lockfileSha256: digest, measuredAt, repository: 'synthetic/example',
  });
}

test('partial report keeps covered implementation distinct from repository and nonadditive views', () => {
  const value = fixture([
    record('product/synthetic/react.ts', { category: 'framework', surface: 'react', packageRefs: ['react'], surfaceRefs: ['react'], lines: lines(3) }),
    record('product/synthetic/draft.ts', { availability: 'draft', packageRefs: [], surfaceRefs: [], lines: lines(9) }),
    record('product/synthetic/test.ts', { category: 'test', availability: 'notApplicable', packageRefs: [], surfaceRefs: [], lines: lines(7) }),
  ]);
  assert.equal(value.measurement.status, 'partial');
  assert.equal(value.measurement.source.coveredImplementationSloc, 5);
  assert.equal(value.views.includedRuntime.coveredSloc, 5);
  assert.equal(value.views.includedRuntime.lineStatus, 'measured');
  assert.equal(value.views.draftRuntime.coveredSloc, 9);
  assert.equal(value.views.repository.coveredSloc, 21);
  assert.equal(value.views.packageSourceContribution.nonAdditive, true);
  assert.equal(value.views.packageSourceContribution.groups.react.coveredSloc, 5);
  assert.equal(value.views.packageSourceContribution.groups.vue.coveredSloc, 2);
  assert.equal(value.views.byExclusiveSurface.shared.coveredSloc, 2);
  assert.equal(value.views.byExclusiveSurface.react.coveredSloc, 3);
  assert.equal(value.views.byComponent['component:synthetic'].coveredSloc, 5);
  assert.equal(value.measurement.metrics.find(metric => metric.name === 'implementationSloc').value, null);
  assert.equal(validateSourceReport(value).measurementId, value.measurement.measurementId);
});
test('unknown classification prevents an authoritative implementation subtotal', () => {
  const value = fixture([record('unowned.ts', {
    category: 'unknown', owner: unknownOwner, availability: 'notApplicable',
    surface: null, packageRefs: [], surfaceRefs: [], classificationReason: 'synthetic unknown', lines: unavailable('unsupported'),
  })]);
  assert.equal(value.views.includedRuntime.lineStatus, 'partial');
  assert.equal(value.measurement.source.coverage.unknownPaths, 1);
});
test('report rejects tampered aggregates, metrics, provenance, and missing or duplicate inventory paths', () => {
  const value = fixture();
  const variants = [
    report => { report.views.repository.coveredSloc++; },
    report => { report.measurement.metrics.find(metric => metric.name === 'repositoryFileCount').value++; },
    report => { report.inventory.entries[0].contentSha256 = 'c'.repeat(64); },
    report => { report.inventory.entries.pop(); },
    report => { report.inventory.entries.push(report.inventory.entries[0]); },
    report => { report.configuration.fixture = false; },
  ];
  for (const mutate of variants) {
    const copy = structuredClone(value);
    mutate(copy);
    assert.throws(() => validateSourceReport(copy));
  }
});
test('measurement identity is stable while attempt timestamp can differ', () => {
  const a = fixture();
  const b = fixture([], '2026-01-02T00:00:00.000Z');
  assert.equal(a.measurement.measurementId, b.measurement.measurementId);
  assert.notEqual(serializeSourceReport(a), serializeSourceReport(b));
  assert.equal(serializeSourceReport(a), serializeSourceReport(fixture()));
});
test('restricted CLI rejects CI output, implicit output, and incompatible flags', () => {
  assert.throws(() => parseSourceArgs([], {}));
  assert.throws(() => parseSourceArgs(['--output', '/synthetic/report.json'], { CI: 'true' }));
  assert.throws(() => parseSourceArgs(['--output', '/synthetic/report.json'], { GITHUB_ACTIONS: 'true' }));
  assert.throws(() => parseSourceArgs(['--verify-only', '--summary'], {}));
  assert.deepEqual(parseSourceArgs(['--verify-only'], { CI: 'true' }), { verifyOnly: true, output: null, summary: false });
});
test('output creation refuses repo paths, symlink traversal into repo and overwrites', () => {
  const temp = mkdtempSync(join(tmpdir(), 'vf-insights-output-synthetic-'));
  try {
    const repo = join(temp, 'repo');
    mkdirSync(repo);
    const file = join(temp, 'report.json');
    writeFileSync(join(repo, 'tracked.txt'), 'keep');
    assert.throws(() => writeRestrictedReport(join(repo, 'tracked.txt'), 'replace', repo));
    assert.throws(() => writeRestrictedReport(join(repo, 'new.json'), 'replace', repo));
    if (process.platform !== 'win32') {
      symlinkSync(repo, join(temp, 'link'));
      assert.throws(() => writeRestrictedReport(join(temp, 'link', 'new.json'), 'replace', repo));
    }
    writeRestrictedReport(file, 'synthetic', repo);
    assert.equal(readFileSync(file, 'utf8'), 'synthetic');
    assert.throws(() => writeRestrictedReport(file, 'replace', repo));
    assert.equal(readFileSync(join(repo, 'tracked.txt'), 'utf8'), 'keep');
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('legacy graph identities aggregate under their normalized product-unit kind', () => {
  const value = fixture([record('packages/core/src/foundations/example/index.ts', {
    owner: { state: 'owned', id: 'unit:core:foundations:example', candidates: [], reason: null },
    category: 'foundation', surface: 'shared', packageRefs: ['core'], surfaceRefs: ['core'], lines: lines(3),
  })]);
  assert.equal(value.views.byUnitKind.foundation.coveredSloc, 3);
  assert.equal(value.views.byUnitKind.component.coveredSloc, 2);
  assert.equal(value.views.byUnitKind.unit, undefined);
});
