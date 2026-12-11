import { describe, expect, it } from 'vitest';
import { parseChangeArgs } from './change-cli.mjs';
import { attributeChanges, classifyComparison, physicalTotal, changeAttribution } from './change-attribution.mjs';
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
