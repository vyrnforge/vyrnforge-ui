import assert from 'node:assert/strict';
import { test } from 'vitest';
import { comparableMeasurements, measurementIdentity, normalizeMeasurement, serializeMeasurement } from './contract.mjs';

const sha = 'a'.repeat(40);
const digest = 'b'.repeat(64);
const owner = { state: 'owned', id: 'component:example', candidates: [], reason: null };

function record(path = 'product/example/shared/logic.ts', overrides = {}) {
  return {
    path, category: 'componentShared', availability: 'included', language: 'typescript',
    owner, surface: 'shared', responsibility: 'interactive-controls', family: null, classificationReason: null, packageRefs: ['react', 'vue'], surfaceRefs: ['react', 'vue'],
    lines: { status: 'measured', physical: 4, blank: 1, comment: 1, sloc: 2 },
    ...overrides,
  };
}

function envelope(overrides = {}) {
  const value = {
    schemaVersion: 1, measurementKind: 'source', repository: 'example/synthetic',
    commitSha: sha, baseSha: null, comparisonMode: null,
    subject: { kind: 'repository', id: 'example/synthetic' }, graphSchemaVersion: 3,
    scenario: { id: 'source', version: 1 }, toolchain: { node: 'test', parser: 'synthetic' },
    configurationSha256: digest, lockfileSha256: digest,
    measuredAt: '2026-01-01T00:00:00.000Z', status: 'measured',
    evidence: [{ reference: 'synthetic/fixture.json', sha256: digest, runId: null, runAttempt: null }], limitations: [],
    metrics: [{ name: 'implementationSloc', unit: 'lines', status: 'measured', value: 2 }],
    source: { coverage: { expectedPaths: 1, observedPaths: 1, coveredPaths: 1, unknownPaths: 0 },
      records: [record()], coveredImplementationSloc: 2 },
    ...overrides,
  };
  return { ...value, measurementId: measurementIdentity(value) };
}

test('valid envelope; shared source counted once despite multiple surface and package references', () => {
  const value = normalizeMeasurement(envelope());
  assert.equal(value.source.coveredImplementationSloc, 2);
  assert.equal(value.source.records.length, 1);
  assert.deepEqual(value.source.records[0].surfaceRefs, ['react', 'vue']);
});

test('reject unsupported schema, invalid provenance, changed identity and malformed evidence', () => {
  assert.throws(() => envelope({ schemaVersion: 2 }), /schema/);
  assert.throws(() => envelope({ commitSha: 'main' }), /commit/);
  assert.throws(() => envelope({ configurationSha256: null }), /digest/);
  assert.throws(() => envelope({ subject: null }), /subject/);
  assert.throws(() => normalizeMeasurement({ ...envelope(), measurementId: digest }), /identity/);
  assert.throws(() => normalizeMeasurement(envelope({ measuredAt: '2026-02-30T00:00:00.000Z' })), /timestamp/);
  assert.throws(() => normalizeMeasurement(envelope({ evidence: [] })), /evidence/);
});

test('identity excludes attempt time; serialization sorts semantic sets and record paths', () => {
  const a = envelope();
  const b = envelope({ measuredAt: '2026-01-02T00:00:00.000Z', toolchain: { parser: 'synthetic', node: 'test' } });
  assert.equal(a.measurementId, b.measurementId);
  assert.notEqual(a.measurementId, envelope({ commitSha: 'c'.repeat(40) }).measurementId);
  const reordered = envelope({ source: { ...a.source, records: [record(undefined, {
    surfaceRefs: ['vue', 'react'], packageRefs: ['vue', 'react'],
  })] } });
  assert.equal(serializeMeasurement(a), serializeMeasurement(reordered));
  const second = record('product/example/shared/another.ts');
  const multi = envelope({ source: { coverage: { expectedPaths: 2, observedPaths: 2, coveredPaths: 2, unknownPaths: 0 },
    records: [record(), second], coveredImplementationSloc: 4 },
    metrics: [{ name: 'implementationSloc', unit: 'lines', status: 'measured', value: 4 }] });
  assert.equal(serializeMeasurement(multi), serializeMeasurement({ ...multi, source: { ...multi.source, records: [second, record()] } }));
});

test('observed zero and unavailable values remain distinct for every unavailable status', () => {
  const zero = envelope({ source: { coverage: { expectedPaths: 1, observedPaths: 1, coveredPaths: 1, unknownPaths: 0 },
    records: [record(undefined, { lines: { status: 'measured', physical: 0, blank: 0, comment: 0, sloc: 0 } })],
    coveredImplementationSloc: 0 }, metrics: [{ name: 'implementationSloc', unit: 'lines', status: 'measured', value: 0 }] });
  assert.equal(normalizeMeasurement(zero).metrics[0].value, 0);
  for (const status of ['unsupported', 'notApplicable', 'failed', 'missing']) {
    const unavailable = envelope({ status, limitations: ['synthetic reason'], evidence: [],
      source: { coverage: { expectedPaths: 1, observedPaths: 0, coveredPaths: 0, unknownPaths: 0 },
        records: [], coveredImplementationSloc: null },
      metrics: [{ name: 'implementationSloc', unit: 'lines', status, value: null }] });
    assert.equal(normalizeMeasurement(unavailable).metrics[0].value, null);
    assert.throws(() => normalizeMeasurement({ ...unavailable, metrics: [{ ...unavailable.metrics[0], value: 0 }] }), /value/);
  }
});

test('reject negative counts and accept signed change deltas only for change kind', () => {
  assert.throws(() => normalizeMeasurement(envelope({ metrics: [{ name: 'implementationSloc', unit: 'lines', status: 'measured', value: -1 }] })), /value/);
  const change = envelope({ measurementKind: 'change', baseSha: 'c'.repeat(40), comparisonMode: 'revision',
    source: null, metrics: [{ name: 'net', unit: 'lineDelta', status: 'measured', value: -3 }] });
  assert.equal(normalizeMeasurement(change).metrics[0].value, -3);
  assert.throws(() => normalizeMeasurement(envelope({ metrics: change.metrics })), /Signed/);
});

test('excluded generated projection, generated source, draft, types, docs, tests and examples do not increase implementation subtotal', () => {
  const a = envelope();
  const excluded = ['generatedProjection', 'generatedSource', 'publicTypes', 'documentation', 'test', 'example']
    .map((category, i) => record('other/' + i + '.ts', { category, availability: 'notApplicable' }));
  const draft = record('product/example/shared/draft.ts', { availability: 'draft' });
  const records = [...a.source.records, ...excluded, draft];
  const value = envelope({ source: { records, coveredImplementationSloc: 2,
    coverage: { expectedPaths: records.length, observedPaths: records.length, coveredPaths: records.length, unknownPaths: 0 } } });
  assert.equal(normalizeMeasurement(value).source.coveredImplementationSloc, 2);
});

test('duplicate paths and conflicting exclusive ownership fail closed', () => {
  const value = envelope();
  assert.throws(() => normalizeMeasurement({ ...value, source: { ...value.source, records: [record(), record()] } }), /Duplicate source path/);
  assert.throws(() => normalizeMeasurement({ ...value, source: { ...value.source, records: [
    record(undefined, { owner: { ...owner, candidates: ['component:other'] } }),
  ] } }), /ownership/);
  assert.throws(() => normalizeMeasurement({ ...value, source: { ...value.source, records: [
    record('../escape.ts'),
  ] } }), /path/);
});

test('partial coverage retains covered subtotal and explicit unresolved records, not a false full total', () => {
  const unknown = record('unknown.ts', { category: 'unknown', availability: 'notApplicable', surface: null, classificationReason: 'synthetic conflict',
    owner: { state: 'ambiguous', id: null, candidates: ['component:b', 'component:a'], reason: 'synthetic conflict' },
    lines: { status: 'missing', physical: null, blank: null, comment: null, sloc: null } });
  const unsupported = record('unsupported.ts', { lines: { status: 'unsupported', physical: null, blank: null, comment: null, sloc: null } });
  const value = envelope({ status: 'partial', limitations: ['incomplete synthetic coverage'],
    metrics: [{ name: 'implementationSloc', unit: 'lines', status: 'partial', value: null }],
    source: { records: [record(), unknown, unsupported], coveredImplementationSloc: 2,
      coverage: { expectedPaths: 4, observedPaths: 3, coveredPaths: 1, unknownPaths: 1 } } });
  const result = normalizeMeasurement(value);
  assert.equal(result.metrics[0].value, null);
  assert.equal(result.source.coveredImplementationSloc, 2);
  assert.deepEqual(result.source.records.find(item => item.path === 'unknown.ts').owner.candidates, ['component:a', 'component:b']);
  assert.throws(() => normalizeMeasurement({ ...value, source: { ...value.source,
    coverage: { ...value.source.coverage, coveredPaths: 2 } } }), /Coverage/);
});

test('invalid line arithmetic and incorrect aggregate values are rejected', () => {
  const a = envelope();
  assert.throws(() => normalizeMeasurement({ ...a, source: { ...a.source, coveredImplementationSloc: 3 } }), /subtotal/);
  assert.throws(() => normalizeMeasurement({ ...a, source: { ...a.source, records: [record(undefined, {
    lines: { status: 'measured', physical: 4, blank: 1, comment: 1, sloc: 3 },
  })] } }), /line reconciliation/);
  assert.throws(() => normalizeMeasurement({ ...a, source: { ...a.source, coverage: {
    expectedPaths: 2, observedPaths: 1, coveredPaths: 1, unknownPaths: 0,
  } } }), /full coverage/);
});

test('comparisons require identical scenario, configuration, toolchain, metric units and complete observations', () => {
  const a = envelope();
  assert.equal(comparableMeasurements(a, envelope({ commitSha: 'c'.repeat(40) })), true);
  assert.equal(comparableMeasurements(a, envelope({ scenario: { id: 'source', version: 2 } })), false);
  assert.equal(comparableMeasurements(a, envelope({ lockfileSha256: 'c'.repeat(64) })), false);
  assert.equal(comparableMeasurements(a, envelope({ toolchain: { node: 'different' } })), false);
  assert.equal(comparableMeasurements(a, envelope({ configurationSha256: 'c'.repeat(64) })), false);
});

test('unknown classification can retain a resolved owner and an explicit reason', () => {
  const a = envelope();
  const unknown = record('maybe-generated.ts', { category: 'unknown', availability: 'notApplicable',
    classificationReason: 'generated origin uncertain',
    lines: { status: 'missing', physical: null, blank: null, comment: null, sloc: null } });
  const value = envelope({ status: 'partial', limitations: ['classification unresolved'],
    source: { records: [record(), unknown], coveredImplementationSloc: 2,
      coverage: { expectedPaths: null, observedPaths: 2, coveredPaths: 1, unknownPaths: 1 } },
    metrics: [{ ...a.metrics[0], status: 'partial', value: null }] });
  assert.equal(normalizeMeasurement(value).source.records[0].owner.id, owner.id);
  assert.equal(comparableMeasurements(a, value), false);
});

test('a failed empty inventory cannot claim a measured zero subtotal', () => {
  const value = envelope({ status: 'failed', limitations: ['synthetic failure'], evidence: [],
    source: { records: [], coveredImplementationSloc: null,
      coverage: { expectedPaths: null, observedPaths: 0, coveredPaths: 0, unknownPaths: 0 } },
    metrics: [{ name: 'implementationSloc', unit: 'lines', status: 'failed', value: null }] });
  assert.equal(normalizeMeasurement(value).source.coveredImplementationSloc, null);
  assert.throws(() => normalizeMeasurement({ ...value, source: { ...value.source, coveredImplementationSloc: 0 } }), /subtotal/);
});

test('measured snapshots with differing metric applicability are not comparable', () => {
  const a = envelope();
  const optionalMetric = { name: 'other', unit: 'lines', status: 'notApplicable', value: null };
  const left = envelope({ metrics: [...a.metrics, optionalMetric] });
  const right = envelope({ metrics: [...a.metrics, { ...optionalMetric, status: 'measured', value: 0 }] });
  assert.equal(comparableMeasurements(left, right), false);
});

test('legacy graph node identity is preserved rather than replaced by an invented owner', () => {
  const a = envelope();
  const legacy = record('packages/example/src/foundations/demo/index.ts', {
    category: 'foundation', owner: { ...owner, id: 'unit:example:foundations:demo' },
  });
  assert.equal(normalizeMeasurement({ ...a, source: { ...a.source, records: [legacy] } }).source.records[0].owner.id,
    'unit:example:foundations:demo');
});

test('source paths preserve literal Git whitespace and backslashes without allowing traversal', () => {
  const base = envelope();
  const path = 'product/example/ unusual\\name.ts ';
  const records = [record(path)];
  assert.equal(normalizeMeasurement({ ...base, source: { ...base.source, records } }).source.records[0].path, path);
  for (const invalid of ['../escape', '/absolute', 'path//file', 'path/\0file']) {
    assert.throws(() => normalizeMeasurement({ ...base, source: { ...base.source, records: [record(invalid)] } }));
  }
});
