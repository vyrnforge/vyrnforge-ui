import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';

// Temporary restricted verification; never merge. Only fixed stage results
// escape this process. No actual analytics, errors or reports are emitted.
const candidate = '7f334f800cb9e5750e615540fedf34f1ca0a4dec';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const probe = [
  "import { measureArtifacts } from './tooling/insights/artifact-cli.mjs';",
  "import { validateArtifactReport } from './tooling/insights/artifact-report.mjs';",
  "import { publicPackageNames } from './tooling/package-model.mjs';",
  "const check = (condition, code) => { if (!condition) process.exit(code); };",
  "try {",
  "  const report = await measureArtifacts({kind:'bundles', packages:[...publicPackageNames].sort(), allComponents:true, components:null, verifyOnly:true});",
  "  validateArtifactReport(report);",
  "  check(report.context.commitSha === process.argv[1], 11);",
  "  check(report.distributions.length === publicPackageNames.length && report.distributions.every(row => row.measurement.status === 'measured'), 12);",
  "  const packages = report.distributions.map(row => row.measurement.distribution.data);",
  "  check(packages.every(item => item.tarballBytes > 0 && item.payloadBytes > 0 && item.archiveBytes === item.archiveOverheadBytes + item.payloadBytes && item.records.every(file => file.gzipBytes > 0 && file.brotliBytes > 0)), 13);",
  "  const measured = report.bundles.filter(row => row.measurement.status === 'measured');",
  "  const scenario = (component,surface,route,policy,selection) => measured.find(row => row.scenario.component === component && row.scenario.surface === surface && row.scenario.route === route && row.scenario.peerPolicy === policy && row.scenario.selection === selection && row.scenario.minify);",
  "  for (const id of ['button','tabs','dialog']) {",
  "    check(measured.some(row => row.scenario.component === 'component:'+id && row.scenario.surface === 'web' && row.measurement.consumerBundle.data.totals.css.bytes > 0), 14);",
  "    for (const port of ['react','angular','vue']) for (const route of ['root','subpath']) {",
  "      check(scenario('component:'+id,port,route,'external','representative-named-export'), 15);",
  "    }",
  "  }",
  "  check(scenario('component:tabs','elements','subpath','notApplicable','representative-named-export'), 16);",
  "  check(report.comparisons.some(row => row.status === 'measured'), 17);",
  "  check(measured.some(row => row.scenario.component.startsWith('composition:') && row.scenario.imports.length > 1), 18);",
  "  check(measured.some(row => row.scenario.peerPolicy === 'included') && measured.some(row => row.scenario.peerPolicy === 'external'), 19);",
  "  check(measured.some(row => row.scenario.cssPolicy === 'automatic-browser-css' && row.measurement.consumerBundle.data.totals.css.bytes > 0) && measured.some(row => row.scenario.cssPolicy === 'explicit-web-css'), 20);",
  "  check(measured.some(row => !row.scenario.minify) && measured.some(row => row.scenario.minify), 21);",
  "  check(report.componentInventory.every(row => report.unavailable.some(item => item.component === row.component && item.surface === row.surface) || report.bundles.some(item => item.scenario.component === row.component && item.scenario.surface === row.surface)), 22);",
  "  check(report.unavailable.every(row => row.status !== 'failed') && report.bundles.every(row => row.measurement.status !== 'failed'), 23);",
  "} catch { process.exit(10); }",
].join('\n');

test('restricted exact-candidate package and consumer measurements (no analytics output)', () => {
  const temporary = mkdtempSync(path.join(tmpdir(), 'vf-restricted-artifact-qa-'));
  const checkout = path.join(temporary, 'checkout');
  const run = (command, args, options = {}) => execFileSync(command, args, {
    cwd: root, stdio: 'ignore', timeout: 900_000, ...options,
  });
  let outcome = 1;
  let stage = 30;
  try {
    run('git', ['worktree', 'add', '--detach', checkout, candidate]);
    stage = 31;
    run('pnpm', ['install', '--frozen-lockfile'], { cwd: checkout, timeout: 240_000 });
    stage = 32;
    run(process.execPath, ['--input-type=module', '-e', probe, candidate], { cwd: checkout });
    outcome = 0;
  } catch (error) {
    outcome = stage === 32 && Number.isInteger(error?.status) && error.status >= 10 && error.status <= 23 ? error.status : stage;
  } finally {
    try { run('git', ['worktree', 'remove', '--force', checkout]); } catch { if (outcome === 0) outcome = 33; }
    rmSync(temporary, { recursive: true, force: true });
  }
  const stages = new Map([
    [10, 'collector execution'], [11, 'revision identity'], [12, 'package coverage'],
    [13, 'archive reconciliation and compression'], [14, 'native stylesheet witnesses'], [15, 'framework named export witnesses'],
    [16, 'Elements witness'], [17, 'comparable routes'], [18, 'combined imports'], [19, 'peer policies'],
    [20, 'CSS policies'], [21, 'optimization scenarios'], [22, 'explicit coverage'], [23, 'unexpected measurement failure'],
    [30, 'detached checkout setup'], [31, 'frozen dependency installation'], [32, 'probe startup or timeout'], [33, 'checkout cleanup'],
  ]);
  assert.ok(outcome === 0, 'Restricted artifact verification failed: ' + (stages.get(outcome) ?? 'execution setup'));
}, 1_200_000);
