import { describe, expect, it } from 'vitest';
import { parseChangeArgs } from './change-cli.mjs';
import { attributeChanges, classifyComparison, physicalTotal, changeAttribution, unchangedClassificationTransitions } from './change-attribution.mjs';
import { metricDelta, compareSourceReports, compareArtifactReports } from './change-observations.mjs';
import { validateChangeReport } from './change-report.mjs';

const row = (path, category, owner, surface = 'shared') => ({
  path, category, owner: { id: owner }, surface,
  availability: ['componentShared', 'foundation', 'framework'].includes(category) ? 'included' : 'notApplicable',
});
const observation = (records, units = []) => ({
  report: { measurement: { source: { records } } },
  graph: { units, packages: [], schemaVersion: 3 },
});
const change = (oldPath, newPath, added, deleted, status = 'M') => ({
  oldPath, newPath, status, contentKind: 'text', physicalLines: { added, deleted },
});
describe('restricted change CLI', () => {
  it('requires explicit revisions and forbids public CI output', () => {
    expect(() => parseChangeArgs(['--base', 'a', '--verify-only'], {})).toThrow();
    expect(() => parseChangeArgs(['--base', 'a', '--head', 'b', '--output', '/tmp/report.json'], { CI: 'true' })).toThrow();
    expect(() => parseChangeArgs(['--base', 'a', '--head', 'b', '--verify-only', '--summary'], {})).toThrow();
    expect(parseChangeArgs(['--base', 'a', '--head', 'b', '--mode', 'merge-base', '--verify-only'], { CI: 'true' }).mode).toBe('mergeBase');
  });
});
describe('change evidence separation', () => {
  it('does not allocate documentation churn or exposure to runtime ownership', () => {
    const old = observation([row('a.ts', 'componentShared', 'component:a'), row('README.md', 'documentation', null)]);
    const next = observation([row('a.ts', 'componentShared', 'component:a'), row('README.md', 'documentation', null)]);
    const files = attributeChanges({ files: [change('a.ts', 'a.ts', 3, 5), change('README.md', 'README.md', 20, 0)] }, old, next);
    expect(classifyComparison(files)).toBe('implementation');
    expect(physicalTotal(files)).toEqual({ status: 'measured', added: 3, deleted: 5, net: -2, churn: 8, nontext: 0 });
    expect(classifyComparison([files[1]])).toBe('documentationOnly');
  });
  it('attributes old and new sides independently and distinguishes absent evidence', () => {
    const old = observation([row('old.ts', 'foundation', 'foundation:a')]);
    const next = observation([row('new.ts', 'framework', 'component:b', 'react')]);
    const evidence = { files: [change('old.ts', 'new.ts', 0, 0, 'R')] };
    const [file] = attributeChanges(evidence, old, next);
    expect(file.ownershipTransition).toBe(true);
    expect(file.categoryTransition).toBe(true);
    expect(physicalTotal([file]).churn).toBe(0);
    const unknown = attributeChanges(evidence, null, next);
    expect(classifyComparison(unknown)).toBe('unknownOrIncomplete');
    expect(physicalTotal(unknown).status).toBe('partial');
  });
  it('preserves indirect dependency paths separately from direct owners', () => {
    const units = [
      { id: 'foundation:a', kind: 'foundation', dependencies: [] },
      { id: 'component:b', kind: 'component', dependencies: ['foundation:a'] },
      { id: 'component:c', kind: 'component', dependencies: ['component:b'] },
    ];
    const obs = observation([row('a.ts', 'foundation', 'foundation:a')], units);
    const result = changeAttribution({ files: [change('a.ts', 'a.ts', 1, 0)] }, obs, obs);
    expect(result.units.filter(unit => unit.direct).map(unit => unit.id)).toEqual(['foundation:a']);
    expect(result.dependencyExposure.relationships.some(item => item.consumer === 'component:c' && item.relationshipPath.length === 2)).toBe(true);
    expect(result.implementationChurn.churn).toBe(1);
  });
  it('distinguishes documentation tooling from ordinary documentation', () => {
    const obs = observation([row('apps/docs/src/example.ts', 'documentation', null)]);
    expect(classifyComparison(attributeChanges({ files: [change('apps/docs/src/example.ts', 'apps/docs/src/example.ts', 1, 0)] }, obs, obs))).toBe('toolingOnly');
  });
});
describe('measurement compatibility', () => {
  it('preserves signed deltas and refuses unavailable or confounded values', () => {
    expect(metricDelta('lines', 'lines', 9, 2).delta).toBe(-7);
    expect(metricDelta('lines', 'lines', 0, 0).delta).toBe(0);
    expect(metricDelta('lines', 'lines', 9, null).delta).toBeNull();
    expect(metricDelta('lines', 'lines', 9, 2, 'incompatible').delta).toBeNull();
    expect(() => metricDelta('lines', 'lines', -1, 0)).toThrow();
    expect(compareSourceReports(null, null, {}).status).toBe('missing');
    expect(compareArtifactReports(null, null, {}).status).toBe('missing');
  });
  it('rejects a report without revision provenance', () => {
    expect(() => validateChangeReport({ measurement: {}, change: { git: { provenance: {} } } })).toThrow();
  });
});

it('reports unchanged-path graph-only promotion and owner transfer separately from changed files', () => {
  const old = observation([{ ...row('stable.ts', 'componentShared', 'component:a'), availability: 'draft' }]);
  const next = observation([row('stable.ts', 'componentShared', 'component:b')]);
  const result = changeAttribution({ files: [] }, old, next);
  expect(result.unchangedClassificationTransitions).toEqual([
    expect.objectContaining({ path: 'stable.ts', status: 'measured',
      before: expect.objectContaining({ availability: 'draft', owner: { id: 'component:a' } }),
      after: expect.objectContaining({ availability: 'included', owner: { id: 'component:b' } }) }),
  ]);
  expect(result.units.map(unit => [unit.id, unit.direct, unit.classificationChangedPaths])).toEqual([
    ['component:a', false, ['stable.ts']], ['component:b', false, ['stable.ts']],
  ]);
  expect(result.implementationChurn.churn).toBe(0);
  expect(unchangedClassificationTransitions({ files: [] }, null, next)).toBeNull();
});
it('keeps stable owner identity across relocation and attributes deletion only to the base', () => {
  const a = row('before.ts', 'componentShared', 'component:a');
  const b = row('after.ts', 'componentShared', 'component:a');
  const before = observation([a, row('gone.ts', 'foundation', 'foundation:gone')], [
    { id: 'component:a', kind: 'component', root: 'old/' },
    { id: 'foundation:gone', kind: 'foundation' },
  ]);
  const after = observation([b], [{ id: 'component:a', kind: 'component', root: 'new/' }]);
  const result = changeAttribution({ files: [change('before.ts', 'after.ts', 0, 0, 'R'), change('gone.ts', null, 0, 4, 'D')] }, before, after);
  expect(result.files[0].ownershipTransition).toBe(false);
  expect(result.units.find(unit => unit.id === 'component:a')).toMatchObject({ baseExists: true, headExists: true, oldRoot: 'old/', newRoot: 'new/' });
  expect(result.units.find(unit => unit.id === 'foundation:gone')).toMatchObject({ baseExists: true, headExists: false, implementationChurn: { deleted: 4, added: 0 } });
  expect(result.implementationChurn.deleted).toBe(4);
});

it('retains historical graph-only classification and physical churn without a lexical source report', () => {
  const units = [
    { id: 'foundation:a', kind: 'foundation', dependencies: [] },
    { id: 'component:b', kind: 'component', dependencies: ['foundation:a'] },
  ];
  const old = { graph: observation([], units).graph, report: null, lexicalStatus: 'unsupported',
    records: [{ ...row('a.ts', 'foundation', 'foundation:a'), lines: { status: 'unsupported', sloc: null } }] };
  const next = { ...observation([row('a.ts', 'foundation', 'foundation:a')], units), lexicalStatus: 'observed' };
  const result = changeAttribution({ files: [change('a.ts', 'a.ts', 2, 3)] }, old, next);
  expect(result.coverage).toMatchObject({ baseGraph: true, headGraph: true, baseLexical: 'unsupported', headLexical: 'observed', unknownChangedPaths: 0 });
  expect(result.classification).toBe('implementation');
  expect(result.implementationChurn).toMatchObject({ status: 'measured', added: 2, deleted: 3, net: -1 });
  expect(result.dependencyExposure.relationships.some(item => item.consumer === 'component:b')).toBe(true);
  expect(result.unchangedClassificationTransitions).toEqual([]);
  expect(compareSourceReports(old.report, null, {}).status).toBe('missing');
});
