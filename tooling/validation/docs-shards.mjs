import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function fullDocsShards(plan) {
  return plan.selectors.docsBrowserRequired === true && plan.docsBrowserFiles === null;
}

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const validId = value => /^[1-9][0-9]*$/.test(String(value ?? ''));
function unique(values, label) {
  assert.ok(Array.isArray(values) && values.length > 0, 'empty ' + label);
  assert.equal(new Set(values).size, values.length, 'duplicate ' + label);
  return [...values].sort();
}

export function cases(report, executed = false) {
  const ids = [];
  function visit(suite, ancestry = []) {
    const titles = [...ancestry, suite.title];
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        assert.equal(test.projectName, 'chromium', 'wrong documentation project');
        assert.equal(test.expectedStatus, 'passed', 'unexpected applicability change in full documentation suite');
        if (executed) {
          assert.equal(test.status, 'expected', 'failed or skipped documentation case');
          assert.ok(test.results?.length === 1 && test.results[0].status === 'passed', 'missing, retried or failed documentation result');
        }
        ids.push(JSON.stringify([spec.file, ...titles, spec.title, test.projectName]));
      }
    }
    for (const child of suite.suites ?? []) visit(child, titles);
  }
  for (const suite of report.suites ?? []) visit(suite);
  const result = unique(ids, 'documentation cases');
  if (executed) {
    assert.deepEqual([report.stats.expected, report.stats.unexpected, report.stats.flaky, report.stats.skipped], [result.length, 0, 0, 0]);
  }
  return result;
}

export function treeDigest(root) {
  const files = [];
  function walk(dir, prefix = '') {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const relative = prefix + entry.name;
      const location = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(location, relative + '/');
      else {
        assert.ok(entry.isFile(), 'non-regular fixture file: ' + relative);
        files.push([relative, digest(readFileSync(location))]);
      }
    }
  }
  walk(root);
  assert.ok(files.length > 0, 'empty documentation fixture');
  return digest(JSON.stringify(files.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)));
}

function context(env) {
  return { revision: env.GITHUB_SHA, runId: env.GITHUB_RUN_ID, runAttempt: env.GITHUB_RUN_ATTEMPT };
}

function verifyInventory(inventory, ctx) {
  assert.ok(inventory && /^[a-f0-9]{40}$/.test(inventory.revision));
  for (const key of ['revision', 'runId', 'runAttempt']) assert.equal(inventory[key], ctx[key], 'stale documentation ' + key);
  assert.ok(validId(inventory.runId) && validId(inventory.runAttempt) && validId(inventory.fixtureId));
  assert.match(inventory.fixtureDigest, /^[a-f0-9]{64}$/);
  assert.ok(validId(inventory.packageFixtureId), 'missing package fixture identity');
  assert.match(inventory.packageFixtureDigest, /^[a-f0-9]{64}$/);
  unique(inventory.cases, 'inventory cases');
}

export function verifyDocsCoverage(evidence, ctx) {
  assert.ok(evidence, 'missing documentation shard evidence');
  const { inventory, reports } = evidence;
  verifyInventory(inventory, ctx);
  assert.equal(reports?.length, 2, 'missing documentation shards');
  assert.deepEqual(reports.map(report => report.shard).sort(), [1, 2], 'wrong shard identities');
  for (const report of reports) {
    for (const key of ['revision', 'runId', 'runAttempt', 'fixtureId', 'fixtureDigest', 'packageFixtureId', 'packageFixtureDigest']) assert.equal(report[key], inventory[key], 'shard provenance mismatch: ' + key);
    assert.match(report.reportDigest, /^[a-f0-9]{64}$/);
    assert.deepEqual(report.counts, { expected: report.cases.length, unexpected: 0, flaky: 0, skipped: 0 });
    unique(report.cases, 'shard cases');
  }
  assert.deepEqual(unique(reports.flatMap(report => report.cases), 'combined cases'), unique(inventory.cases, 'inventory cases'), 'documentation case coverage mismatch');
  return evidence;
}

const read = file => JSON.parse(readFileSync(file, 'utf8'));
const inventoryPath = 'test-results/docs-inventory/inventory.json';
export function collectDocsEvidence(env) {
  const inventory = read(inventoryPath);
  assert.equal(inventory.fixtureId, env.VF_DOCS_FIXTURE_ID, 'wrong producer fixture');
  assert.equal(inventory.packageFixtureId, env.VF_DOCS_PACKAGE_FIXTURE_ID, 'wrong producer package fixture');
  const reports = [1, 2].map(shard => {
    const root = 'test-results/docs-shards/docs-browser-shard-' + shard + '-' + env.VF_DOCS_ARTIFACT_SUFFIX + '-attempt-' + env.GITHUB_RUN_ATTEMPT;
    const report = read(root + '/docs-shard-evidence.json');
    const bytes = readFileSync(root + '/docs-playwright-report/results.json');
    assert.equal(report.reportDigest, digest(bytes), 'shard report digest mismatch');
    assert.deepEqual(report.cases, cases(JSON.parse(bytes), true));
    return report;
  });
  return verifyDocsCoverage({ inventory, reports }, context(env));
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const env = process.env;
  const identity = { ...context(env), fixtureId: env.VF_DOCS_FIXTURE_ID, packageFixtureId: env.VF_DOCS_PACKAGE_FIXTURE_ID };
  const packageFixtureDigest = digest(readFileSync('test-results/docs-package-fixture/package-build-outputs.tgz'));
  const command = process.argv[2];
  if (command === 'inventory') {
    const inventory = { ...identity, packageFixtureDigest, fixtureDigest: treeDigest('dist/docs'), cases: cases(read('test-results/docs-inventory/collection.json')) };
    verifyInventory(inventory, context(env));
    writeFileSync(inventoryPath, JSON.stringify(inventory));
    console.log('Full documentation Chromium inventory: ' + inventory.cases.length + ' cases');
  } else if (command === 'fixture' || command === 'report') {
    const inventory = read(inventoryPath);
    verifyInventory(inventory, context(env));
    assert.equal(inventory.fixtureId, identity.fixtureId);
    assert.equal(inventory.packageFixtureId, identity.packageFixtureId);
    assert.equal(packageFixtureDigest, inventory.packageFixtureDigest, 'wrong built package fixture');
    assert.equal(treeDigest('dist/docs'), inventory.fixtureDigest, 'wrong built documentation fixture');
    if (command === 'report') {
      assert.match(env.VF_DOCS_SHARD ?? '', /^[12]\/2$/);
      const bytes = readFileSync('test-results/docs-playwright-report/results.json');
      const report = JSON.parse(bytes);
      const ids = cases(report, true);
      const { expected, unexpected, flaky, skipped } = report.stats;
      writeFileSync('test-results/docs-shard-evidence.json', JSON.stringify({ ...identity, packageFixtureDigest, fixtureDigest: inventory.fixtureDigest, shard: Number(env.VF_DOCS_SHARD[0]), reportDigest: digest(bytes), cases: ids, counts: { expected, unexpected, flaky, skipped } }));
      console.log('Verified documentation shard ' + env.VF_DOCS_SHARD + ': ' + ids.length + ' passing cases');
    }
  } else throw new Error('unknown docs shard command');
}
