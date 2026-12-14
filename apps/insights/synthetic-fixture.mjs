import { createSourceReport } from '../../tooling/insights/source-report.mjs';

export const repository = 'synthetic/example';
export const sha = 'a'.repeat(40);
export const base = 'c'.repeat(40);
const hash = 'b'.repeat(64);
export const measuredAt = '2026-01-01T00:00:00.000Z';
export const capture = '00000000-0000-4000-8000-000000000001';
export const failedCapture = '00000000-0000-4000-8000-000000000002';

export function fixture() {
  const records = [{
    path: 'product/synthetic/shared.ts', owner: { state: 'owned', id: 'component:synthetic', candidates: [], reason: null },
    category: 'componentShared', availability: 'included', surface: 'shared', language: 'typescript',
    responsibility: 'interactive-controls', family: null, classificationReason: null,
    packageRefs: ['react'], surfaceRefs: ['react'],
    lines: { status: 'measured', physical: 2, blank: 0, comment: 0, sloc: 2 },
  }, {
    path: 'pnpm-lock.yaml', owner: { state: 'notApplicable', id: null, candidates: [], reason: null },
    category: 'tooling', availability: 'notApplicable', surface: null, language: 'yaml',
    responsibility: null, family: null, classificationReason: null, packageRefs: [], surfaceRefs: [],
    lines: { status: 'unsupported', physical: null, blank: null, comment: null, sloc: null },
  }];
  const entries = records.map(row => ({
    path: row.path, oid: sha, kind: 'file', bytes: 12, contentSha256: hash,
  })).sort((a, b) => a.path < b.path ? -1 : 1);
  return createSourceReport({
    inventory: { commitSha: sha, treeSha: sha, treeListingSha256: hash, entries },
    records, configuration: { fixture: true }, toolchain: { parser: 'synthetic' },
    graphSchemaVersion: 3, lockfileSha256: hash, measuredAt, repository,
  });
}

