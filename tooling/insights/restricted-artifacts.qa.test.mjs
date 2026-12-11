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
  // Do not inherit the parent Nx/Vitest task or pnpm lifecycle workspace.
  // Retain runner toolchain and registry configuration, not task-local paths.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
    !/^(NX_|VITEST|npm_lifecycle_|npm_package_|INIT_CWD$|PNPM_PACKAGE_NAME$|npm_config_(local_prefix|workspace_dir|workspace|prefix|global|user_agent)$)/iu.test(key)));
  env.PATH = (env.PATH ?? '').split(path.delimiter).filter(entry => entry !== root && !entry.startsWith(root + path.sep)).join(path.delimiter);
  env.CI = 'true';
  env.NX_DAEMON = 'false';
  const run = (command, args, options = {}) => execFileSync(command, args, {
    cwd: root, env, stdio: 'ignore', timeout: 900_000, ...options,
  });
  let outcome = 1;
  let stage = 30;
  let installCategory = '';
  try {
    run('git', ['worktree', 'add', '--detach', checkout, candidate]);
    stage = 31;
    const store = run('pnpm', ['store', 'path'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    if (!path.isAbsolute(store)) throw new Error('Invalid runner store');
    // Match validation-dependencies/action.yml and reuse its restored store.
    run('pnpm', ['install', '--frozen-lockfile', '--ignore-scripts', '--store-dir', store], {
      cwd: checkout, timeout: 240_000, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024,
    });
    stage = 32;
    run(process.execPath, ['--input-type=module', '-e', probe, candidate], { cwd: checkout });
    outcome = 0;
  } catch (error) {
    if (stage === 31) {
      const output = String(error?.stdout ?? '') + '\n' + String(error?.stderr ?? '');
      const known = ['ERR_PNPM_OUTDATED_LOCKFILE', 'ERR_PNPM_LOCKFILE_CONFIG_MISMATCH', 'ERR_PNPM_NO_OFFLINE_TARBALL', 'ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY', 'ERR_PNPM_UNSUPPORTED_ENGINE', 'ERR_PNPM_FETCH_401', 'ERR_PNPM_FETCH_403', 'ERR_PNPM_FETCH_404', 'ERR_PNPM_FETCH_500', 'ERR_PNPM_META_FETCH_FAIL', 'ERR_PNPM_UNEXPECTED_STORE', 'ERR_PNPM_IGNORED_BUILDS'];
      installCategory = known.find(code => output.includes(code)) ?? (error?.code === 'ETIMEDOUT' ? 'timeout' : error?.code === 'ENOENT' ? 'tool unavailable' : 'unclassified install failure');
    }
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
  assert.ok(outcome === 0, 'Restricted artifact verification failed: ' + (stages.get(outcome) ?? 'execution setup') + (installCategory ? ' (' + installCategory + ')' : ''));
}, 1_200_000);
