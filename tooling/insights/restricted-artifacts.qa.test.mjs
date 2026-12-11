import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';

// Temporary restricted verification; never merge. Only fixed stage results
// escape this process. No actual analytics, errors or reports are emitted.
const candidate = '8fd2e8804150856fabbc3d0713131022427dda6d';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const diagnosticLabels = [
  "Select packages or bundles",
  "Invalid package selection",
  "Invalid component selection",
  "Conflicting component selection",
  "Artifact measurement requires a clean checkout",
  "Artifact checkout became dirty during capture",
  "Nonregular tracked build input not supported",
  "Tracked file is not a regular checkout input",
  "Tracked build input differs from committed revision",
  "Product Graph and package model disagree",
  "Installed esbuild differs from repository pin",
  "Node version differs from repository engines",
  "Package manager version mismatch",
  "Existing package output; use a fresh checkout",
  "Repeated exact artifact measurement differs",
  "Build revision changed during capture",
  "Missing packed consumer evidence",
  "Invalid tar text field",
  "Unsupported tar numeric field",
  "Tar size overflow",
  "Unsafe tar path",
  "Malformed PAX record",
  "Malformed PAX length",
  "Invalid PAX key",
  "Unsupported PAX metadata",
  "Invalid tar termination",
  "Invalid tar checksum",
  "Unsupported tar format",
  "Truncated or malformed tar payload",
  "Consecutive PAX records",
  "Unsupported tar entry type",
  "Duplicate or invalid tar entry",
  "Incomplete package archive",
  "Tar file used as directory",
  "Packed manifest identity mismatch",
  "Wildcard public entrypoints require a separate inventory policy",
  "Installed payload does not match exact packed artifact",
  "Invalid dependency name",
  "Unsupported consumer lock",
  "Unexpected consumer dependency location",
  "Missing non-optional installed dependency",
  "Consumer dependency escapes isolated installation",
  "Installed dependency identity mismatch",
  "Unverified internal package instance",
  "Missing required installed dependency",
  "Installed framework peer does not match repository pin",
  "Invalid public import pair",
  "Incompatible root/subpath scenario",
  "Missing paired subpath scenario",
  "Invalid source provenance",
  "Artifact or dependency provenance mismatch",
  "Resolved dependency identity mismatch",
  "Artifact inventory mismatch",
  "Duplicate or invalid measurement",
  "Distribution artifact mismatch",
  "Bundle output arithmetic mismatch",
  "Bundle input is not an installed package instance",
  "Bundle input differs from exact packed payload",
  "Measurement identity, arithmetic or evidence mismatch",
  "Comparison evidence mismatch",
  "Incomplete selected distribution inventory",
  "Invalid component inventory",
  "Component coverage does not reconcile",
  "Invalid unavailable scenario",
  "Scenario does not select a public entrypoint",
  "Unexpected component coverage in package report",
  "Report status mismatch",
  "Invalid distribution record",
  "Distribution payload does not reconcile",
  "Distribution totals mismatch",
  "Invalid distribution provenance",
  "Invalid bundle input evidence",
  "Invalid bundle output",
  "Invalid retained input",
  "Retained input contributions exceed emitted output",
  "Bundle total overflow",
  "Invalid distribution payload",
  "Invalid bundle payload",
  "Missing artifact metrics",
  "Artifact metrics do not reconcile",
  "Missing Web package ownership",
  "Unknown component selection",
  "Missing package ownership",
  "Invalid consumer selection",
  "Invalid CSS selection",
  "Empty consumer entry",
  "Consumer resolved outside isolated installation",
  "Invalid public specifier",
  "Missing export discovery output",
  "Consumer input is not an isolated installed artifact",
  "Metafile input byte mismatch",
  "Metafile output does not reconcile",
  "Non-JSON or non-integer value",
  "Unsupported schema or kind",
  "Invalid repository or commit",
  "Invalid comparison base",
  "Invalid comparison mode",
  "Change requires base SHA",
  "Invalid subject or graph schema",
  "Invalid scenario",
  "Invalid toolchain",
  "Invalid configuration or lockfile digest",
  "Invalid metric",
  "Signed units require change kind",
  "Invalid metric value/status",
  "Invalid measurement identity",
  "Invalid UTC timestamp",
  "Invalid measurement status",
  "Incomplete measurement requires limitation",
  "Invalid evidence",
  "Invalid evidence reference, digest or run identity",
  "Duplicate evidence reference",
  "Missing measurement evidence",
  "Missing metrics",
  "Duplicate metric",
  "Measured envelope has incomplete metrics",
  "Unavailable envelope has inconsistent metrics",
  "Partial envelope must expose incomplete metrics",
  "Invalid source path/category/language",
  "Invalid or conflicting ownership",
  "Invalid runtime availability/ownership",
  "Unresolved ownership requires unknown classification",
  "Unknown classification requires a reason",
  "Invalid responsibility/family",
  "Invalid exclusive surface",
  "Invalid surface reference",
  "Shared component must have component owner",
  "Framework implementation requires exclusive port",
  "Invalid per-file line status",
  "Invalid line reconciliation",
  "Unknown classification cannot contribute measured lines",
  "Authored runtime text requires a line measurement or explicit unavailable state",
  "Invalid source coverage",
  "Duplicate source path",
  "Coverage does not reconcile",
  "Implementation subtotal does not reconcile",
  "Measured source requires full coverage",
  "Partial source requires incomplete observed coverage",
  "Unavailable source cannot carry observations",
  "Implementation metric does not reconcile",
  "Source payload only applies to source kind",
  "Invalid artifact set digest",
  "Invalid artifact payload status",
  "Incomplete Git tree record",
  "Invalid Git tree record",
  "Unsupported Git tree entry",
  "Invalid or duplicate Git tree path",
  "Inconsistent Git tree entry",
  "Unsupported Git commit identity",
  "Unsupported Git tree identity",
  "Path has no inventoried blob",
  "Git blob provenance mismatch",
  "subprocess: frozen repository installation",
  "subprocess: package build",
  "subprocess: package contracts",
  "subprocess: API reports",
  "subprocess: package pack",
  "subprocess: package lint",
  "subprocess: type entrypoint verification",
  "subprocess: consumer install",
  "subprocess: consumer typecheck",
  "subprocess: consumer smoke",
  "subprocess: packed browser build",
  "subprocess: other",
  "collector module: artifact-cli",
  "collector module: package-archive",
  "collector module: distribution-collector",
  "collector module: installed-dependencies",
  "collector module: artifact-report",
  "collector module: artifact-validation",
  "collector module: bundle-scenarios",
  "collector module: bundle-engine",
  "collector module: contract",
  "collector module: inventory",
  "collector module: package-artifacts",
  "collector module: product graph",
  "collector error: filesystem",
  "collector error: type",
  "collector error: range",
  "collector error: unclassified"
];
// Only a predeclared label can cross the child-process boundary, via exit code.
const probe = [
  'const diagnosticLabels = '+JSON.stringify(diagnosticLabels)+';',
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
  "} catch (error) {",
  "  const message = String(error?.message ?? '');",
  "  const direct = diagnosticLabels.indexOf(message);",
  "  if (direct >= 0) process.exit(40 + direct);",
  "  const fixed = (label) => process.exit(40 + diagnosticLabels.indexOf(label));",
  "  if (message.startsWith('Command failed: ')) {",
  "    const command = message.split('\\n', 1)[0];",
  "    const commands = [['pnpm install','subprocess: frozen repository installation'],['pnpm exec nx run-many','subprocess: package build'],['tooling/verify/package-contracts.mjs','subprocess: package contracts'],['tooling/verify/api-reports.mjs','subprocess: API reports'],['npm pack','subprocess: package pack'],['pnpm exec publint','subprocess: package lint'],['pnpm exec attw','subprocess: type entrypoint verification'],['npm install','subprocess: consumer install'],['npm exec -- tsc','subprocess: consumer typecheck'],['smoke.mjs','subprocess: consumer smoke'],['pnpm exec esbuild','subprocess: packed browser build']];",
  "    fixed(commands.find(([part]) => command.includes(part))?.[1] ?? 'subprocess: other');",
  "  }",
  "  const stack = String(error?.stack ?? '');",
  "  const frames = stack.split('\\n').slice(1);",
  "  for (const frame of frames) {",
  "    const module = [\"artifact-cli\",\"package-archive\",\"distribution-collector\",\"installed-dependencies\",\"artifact-report\",\"artifact-validation\",\"bundle-scenarios\",\"bundle-engine\",\"contract\",\"inventory\"].find(name => frame.includes('/tooling/insights/' + name + '.mjs:'));",
  "    if (module) fixed('collector module: '+module);",
  "    if (frame.includes('/tooling/verify/package-artifacts.mjs:')) fixed('collector module: package-artifacts');",
  "    if (frame.includes('/tooling/product/discover-product-graph.mjs:')) fixed('collector module: product graph');",
  "  }",
  "  fixed(['ENOENT','EACCES','EPERM','EIO','ENOSPC'].includes(error?.code) ? 'collector error: filesystem' : error instanceof TypeError ? 'collector error: type' : error instanceof RangeError ? 'collector error: range' : 'collector error: unclassified');",
  "}",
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
    outcome = stage === 32 && Number.isInteger(error?.status) && ((error.status >= 10 && error.status <= 23) || (error.status >= 40 && error.status < 40 + diagnosticLabels.length)) ? error.status : stage;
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
  assert.ok(outcome === 0, 'Restricted artifact verification failed: ' + (stages.get(outcome) ?? diagnosticLabels[outcome - 40] ?? 'execution setup') + (installCategory ? ' (' + installCategory + ')' : ''));
}, 1_200_000);
