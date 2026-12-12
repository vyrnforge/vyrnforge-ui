import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { canonicalJson } from './contract.mjs';
import { createSourceReport } from './source-report.mjs';
import { createArtifactMeasurement, rootSubpathComparisons } from './artifact-report.mjs';
import { distributionTotals, bundleTotals } from './artifact-validation.mjs';
import { byteCounts, classifyPackageFile } from './package-archive.mjs';
import { compareSourceReports, compareArtifactReports } from './change-observations.mjs';

const hash = value => createHash('sha256').update(canonicalJson(value)).digest('hex');
const baseSha = 'a'.repeat(40), headSha = 'b'.repeat(40);
const baseTree = 'c'.repeat(40), headTree = 'd'.repeat(40);
const baseInventorySha256 = 'a'.repeat(64), headInventorySha256 = 'b'.repeat(64);
const revision = { comparisonBase: baseSha, headCommit: headSha, baseTree, headTree, baseInventorySha256, headInventorySha256 };
const lockfileSha256 = 'e'.repeat(64);
const repository = 'vyrnforge/vyrnforge-ui';
const measuredAt = '2026-01-01T00:00:00.000Z';
const toolchain = { node: 'synthetic' };

const analyzer = [
  'tooling/package-model.mjs', 'tooling/product/component-paths.mjs',
  'tooling/product/discover-product-graph.mjs', 'tooling/product/package-layout.mjs',
  'tooling/product/package-projection.mjs', 'tooling/testing/discover-product-units.mjs',
  'tooling/testing/workspace-import-evidence.mjs', 'tooling/insights/source-classification.mjs',
  'tooling/insights/source-lines.mjs',
].map(path => ({ path, contentSha256: 'f'.repeat(64) }));

function source(head, sloc, options = {}) {
  const commitSha = head ? headSha : baseSha;
  const record = {
    path: 'product/synthetic/shared.ts', owner: { state: 'owned', id: 'component:synthetic', candidates: [], reason: null },
    category: 'componentShared', availability: options.draft ? 'draft' : 'included',
    surface: 'shared', language: 'typescript', responsibility: 'interactive-controls', family: null,
    classificationReason: null, packageRefs: ['react', 'vue'], surfaceRefs: ['react', 'vue'],
    lines: { status: 'measured', physical: sloc + 1, blank: 1, comment: 0, sloc },
  };
  const lock = {
    ...record, path: 'pnpm-lock.yaml', owner: { state: 'notApplicable', id: null, candidates: [], reason: null },
    category: 'tooling', availability: 'notApplicable', surface: null, language: 'yaml', responsibility: null,
    packageRefs: [], surfaceRefs: [], lines: { status: 'unsupported', physical: null, blank: null, comment: null, sloc: null },
  };
  const records = [lock, record];
  const entries = records.map(row => ({
    path: row.path, oid: commitSha, kind: 'file', bytes: row === lock ? 15 : sloc * 10,
    contentSha256: row === lock ? options.lock ?? lockfileSha256 : hash(sloc),
  }));
  return createSourceReport({
    inventory: { commitSha, treeSha: head ? headTree : baseTree,
      treeListingSha256: head ? headInventorySha256 : baseInventorySha256, entries },
    records, configuration: { analyzer: options.analyzer ?? analyzer, parserPolicy: 'lexical-v1' },
    toolchain, graphSchemaVersion: 3, lockfileSha256: options.lock ?? lockfileSha256, measuredAt, repository,
  });
}

function artifacts(head, code, options = {}) {
  const commitSha = head ? headSha : baseSha;
  const name = '@vyrnforge/synthetic', version = '0.0.0';
  const bytes = Buffer.from(code);
  const records = [['package.json', Buffer.from('{}')], ['index.js', bytes]]
    .map(([path, data]) => ({ path, category: classifyPackageFile(path), ...byteCounts(data) }));
  const manifestSha256 = records[0].sha256, tarballSha256 = hash(code);
  const archiveBytes = 4096;
  const data = { name, version, records, archiveBytes, tarballBytes: bytes.length + 50, tarballSha256, manifestSha256,
    publicEntrypoints: ['.'], dependencies: {}, optionalDependencies: {}, peerDependencies: {},
    shippedMinification: 'unestablished', compressionUnit: 'individual regular file; not a combined transfer',
    ...distributionTotals(records, archiveBytes) };
  const inventory = [{ name, version, tarballSha256, manifestSha256 }];
  const instances = [{ path: 'node_modules/' + name, name, version, integrity: 'synthetic' },
    { path: 'node_modules/external', name: 'external', version: options.external ?? '1.0.0', integrity: 'synthetic' }];
  const dependencies = { instances };
  const context = { repository, commitSha, treeSha: head ? headTree : baseTree, graphSchemaVersion: 3,
    toolchain, configuration: options.configuration ?? { build: 'synthetic' },
    lockfileSha256: options.lock ?? lockfileSha256, measuredAt, artifacts: inventory,
    dependencies: { ...dependencies, sha256: hash(dependencies) },
    artifactSetSha256: hash({ artifacts: inventory, installationSha256: hash(dependencies) }),
    resolvedExternalDependenciesSha256: hash(instances.slice(1)), };
  const scenario = { id: 'release-style-packed-distribution', version: 1 };
  const distributions = [{ scenario, measurement: createArtifactMeasurement(context, 'distribution', { kind: 'package', id: name }, scenario, data) }];
  const bundleScenario = { id: 'synthetic:react:combined', version: 1, component: 'component:synthetic', surface: 'react',
    route: 'combined', imports: [{ specifier: name, exports: ['Selected'] }], css: [], peerPolicy: options.peer ?? 'external', minify: true };
  const input = { path: 'node_modules/' + name + '/index.js', bytes: bytes.length, sha256: records[1].sha256 };
  const file = { path: 'out/index.js', category: 'javascript', ...byteCounts(bytes),
    retainedInputs: [{ path: input.path, bytesInOutput: bytes.length }], externalImports: [], exports: ['Selected'] };
  const payload = { files: [file], inputs: [input], totals: bundleTotals([file], [input]) };
  const bundles = [{ scenario: bundleScenario, measurement: createArtifactMeasurement(context, 'consumerBundle',
    { kind: 'consumerScenario', id: 'component:synthetic:react' }, bundleScenario, payload) }];
  return { context, distributions, bundles, unavailable: [],
    componentInventory: [{ component: 'component:synthetic', surface: 'react', publicEntrypoints: ['.'] }],
    selection: { kind: 'bundles' }, comparisons: rootSubpathComparisons(bundles), status: 'measured' };
}

describe('validated source comparisons', () => {
  it('compares admitted runtime independently of unsupported lockfile lexical coverage', () => {
    const result = compareSourceReports(source(false, 5), source(true, 2), revision);
    expect(result.status).toBe('measured');
    const scope = result.scopes.find(row => row.id === 'repository:implementation');
    expect(scope.metrics.map(row => row.delta)).toEqual([0, -30, -3]);
    expect(result.scopes.filter(row => row.nonAdditive).map(row => row.id)).toEqual(['packageContribution:react', 'packageContribution:vue']);
  });
  it('counts admission changes without attributing textual churn', () => {
    const result = compareSourceReports(source(false, 5, { draft: true }), source(true, 5), revision);
    expect(result.scopes.find(row => row.id === 'repository:implementation').metrics.map(row => row.delta)).toEqual([1, 50, 5]);
  });
  it('refuses mismatched provenance and changed lockfile or analyzer', () => {
    expect(() => compareSourceReports(source(true, 5), source(true, 2), revision)).toThrow();
    for (const options of [{ lock: '0'.repeat(64) }, { analyzer: [] }]) {
      const result = compareSourceReports(source(false, 5), source(true, 2, options), revision);
      expect(result.status).toBe('confounded');
      expect(result.scopes.every(row => row.metrics.every(metric => metric.delta === null))).toBe(true);
    }
  });
});

describe('validated packed distribution and bundle comparisons', () => {
  it('allows different exact artifacts under equivalent scenarios and dependency configuration', () => {
    const result = compareArtifactReports(artifacts(false, 'export const Selected=1;'), artifacts(true, 'export const Selected=123;'), revision);
    expect(result.status).toBe('measured');
    expect(result.base.artifactSetSha256).not.toBe(result.head.artifactSetSha256);
    const bundle = result.observations.find(row => row.baseScenario.route === 'combined');
    expect(bundle.metrics.find(row => row.name === 'javascriptBytes').delta).toBe(2);
    expect(bundle.retainedOnlyAtBase).toEqual([]);
    const distribution = result.observations.find(row => row.baseScenario.id === 'release-style-packed-distribution');
    expect(distribution.metrics.find(row => row.name === 'tarballBytes').delta).toBe(2);
  });
  it('refuses confounded dependency, lock, configuration and peer policies', () => {
    for (const options of [{ external: '2.0.0' }, { lock: '0'.repeat(64) }, { configuration: { build: 'different' } }, { peer: 'included' }]) {
      const result = compareArtifactReports(artifacts(false, 'export const Selected=1;'), artifacts(true, 'export const Selected=123;', options), revision);
      expect(result.status).toBe('partial');
      const bundle = result.observations.find(row => row.baseScenario.route === 'combined');
      expect(bundle.status).toBe('confounded');
      expect(bundle.metrics.every(metric => metric.delta === null)).toBe(true);
      expect(bundle.retainedOnlyAtHead).toBeNull();
    }
  });
  it('rejects tampered artifact evidence and wrong revision', () => {
    const wrong = artifacts(true, 'export const Selected=1;');
    expect(() => compareArtifactReports(wrong, wrong, revision)).toThrow();
    wrong.context.artifactSetSha256 = '0'.repeat(64);
    expect(() => compareArtifactReports(null, wrong, revision)).toThrow();
  });
});
