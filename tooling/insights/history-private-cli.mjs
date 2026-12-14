import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { appendFileSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { measuredRepository, privateWorkflowIdentity, verifyPrivateWorkflow } from './history-private-admission.mjs';
import { canonicalJson } from './contract.mjs';

const root = realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'));
const oid = value => typeof value === 'string' && /^[a-f0-9]{40}$/u.test(value);
const numeric = value => typeof value === 'string' && /^[1-9][0-9]*$/u.test(value);
const names = { source: 'source', distribution: 'distribution', bundle: 'consumerBundle', change: 'change', replay: 'consumerBundle' };
const reportName = name => {
  if (name !== 'failure' && !Object.hasOwn(names, name)) throw new Error('Unexpected report name');
  return name + '.json';
};
function require(condition) {
  if (!condition) throw new Error('Private capture refused');
}

export function privateCaptureInputs(env) {
  require(oid(env.VF_INSIGHTS_SOURCE_SHA) && oid(env.VF_INSIGHTS_BASE_SHA) &&
    numeric(env.GITHUB_RUN_ID) && numeric(env.GITHUB_RUN_ATTEMPT));
  return { source: env.VF_INSIGHTS_SOURCE_SHA, base: env.VF_INSIGHTS_BASE_SHA,
    runId: env.GITHUB_RUN_ID, runAttempt: env.GITHUB_RUN_ATTEMPT };
}

// Recovery preserves the original capture identity, not the recovery dispatch.
export function privateRecoveryInputs(env) {
  const current = privateCaptureInputs(env);
  require(env.GITHUB_JOB === 'recover' && env.VF_INSIGHTS_TRUST_MODE === 'owner-reviewed' &&
    oid(env.VF_INSIGHTS_RECOVERY_SOURCE_SHA) && oid(env.VF_INSIGHTS_RECOVERY_BASE_SHA) &&
    numeric(env.VF_INSIGHTS_RECOVERY_RUN_ID) && numeric(env.VF_INSIGHTS_RECOVERY_RUN_ATTEMPT) &&
    env.VF_INSIGHTS_RECOVERY_RUN_ID !== current.runId &&
    /^[a-f0-9]{64}$/u.test(env.VF_INSIGHTS_MANIFEST_SHA256 ?? ''));
  return { source: env.VF_INSIGHTS_RECOVERY_SOURCE_SHA, base: env.VF_INSIGHTS_RECOVERY_BASE_SHA,
    runId: env.VF_INSIGHTS_RECOVERY_RUN_ID, runAttempt: env.VF_INSIGHTS_RECOVERY_RUN_ATTEMPT };
}

function captureId(input, name) {
  const value = createHash('sha256').update(canonicalJson({ input, name })).digest('hex');
  return value.slice(0, 8) + '-' + value.slice(8, 12) + '-4' + value.slice(13, 16) +
    '-8' + value.slice(17, 20) + '-' + value.slice(20, 32);
}

function stagePath(env, create = false) {
  require(process.platform === 'linux' && path.isAbsolute(env.RUNNER_TEMP ?? ''));
  const temp = realpathSync(env.RUNNER_TEMP);
  const input = privateCaptureInputs(env);
  const stage = path.join(temp, 'vf-insights-' + input.runId + '-' + input.runAttempt);
  if (create) {
    try { mkdirSync(stage, { mode: 0o700 }); }
    catch (error) { if (create !== 'ensure' || error.code !== 'EEXIST') throw error; }
  }
  const info = lstatSync(stage);
  require(info.isDirectory() && realpathSync(stage) === stage &&
    info.uid === process.getuid() && (info.mode & 0o077) === 0);
  return stage;
}

function readReport(stage, name) {
  const file = path.join(stage, reportName(name));
  const info = lstatSync(file);
  require(info.isFile() && info.nlink === 1 && info.uid === process.getuid() &&
    (info.mode & 0o077) === 0 && realpathSync(file) === file && info.size <= 64 * 1024 * 1024);
  const bytes = readFileSync(file, 'utf8');
  const report = JSON.parse(bytes);
  require(canonicalJson(report) + '\n' === bytes);
  return report;
}
// The transfer manifest commits to the entire set and to the dispatch
// identity; a partial or cross-run artifact is not accepted by the writer.
export function privateReportManifest(input, reports) {
  require(Object.keys(reports).sort().join(',') === Object.keys(names).sort().join(','));
  return { version: 1, input, reports: Object.fromEntries(Object.keys(names).sort().map(name =>
    [reportName(name), createHash('sha256').update(canonicalJson(reports[name]) + '\n').digest('hex')])) };
}
export function privateManifestDigest(manifest) {
  return createHash('sha256').update(canonicalJson(manifest) + '\n').digest('hex');
}
function readStagedReports(stage) {
  return Object.fromEntries(Object.keys(names).map(name => [name, readReport(stage, name)]));
}
function exactStage(stage) {
  require(readdirSync(stage).sort().join(',') === Object.keys(names).map(reportName).sort().join(','));
}
export function privateFailureManifest(input, failure) {
  require(Object.keys(failure).sort().join(',') === 'failedAt,input,reason,stage' &&
    canonicalJson(failure.input) === canonicalJson(input) &&
    ['capture', 'replay'].includes(failure.stage) && failure.reason === 'capture-stage-failed' &&
    typeof failure.failedAt === 'string' && Number.isFinite(Date.parse(failure.failedAt)) &&
    new Date(failure.failedAt).toISOString() === failure.failedAt);
  return { version: 1, input, failure: createHash('sha256').update(canonicalJson(failure) + '\n').digest('hex') };
}
function sealFailure(env) {
  privateWorkflowIdentity(env, { writer: false });
  require(env.GITHUB_JOB === 'capture' && path.isAbsolute(env.GITHUB_OUTPUT ?? '') &&
    ['capture', 'replay'].includes(env.VF_INSIGHTS_FAILED_STAGE));
  const input = privateCaptureInputs(env);
  const stage = stagePath(env, 'ensure');
  // Never publish a partial numeric batch on collection failure.
  for (const file of readdirSync(stage)) {
    require(Object.keys(names).map(reportName).includes(file));
    const target = path.join(stage, file);
    require(lstatSync(target).isFile() && realpathSync(target) === target);
    rmSync(target);
  }
  const failure = { input, stage: env.VF_INSIGHTS_FAILED_STAGE, reason: 'capture-stage-failed', failedAt: new Date().toISOString() };
  const manifest = privateFailureManifest(input, failure);
  writeFileSync(path.join(stage, reportName('failure')), canonicalJson(failure) + '\n', { mode: 0o600, flag: 'wx' });
  appendFileSync(env.GITHUB_OUTPUT, 'manifest_sha256=' + privateManifestDigest(manifest) + '\n');
}
function seal(env) {
  privateWorkflowIdentity(env, { writer: false });
  require(env.GITHUB_JOB === 'capture' && path.isAbsolute(env.GITHUB_OUTPUT ?? ''));
  const stage = stagePath(env);
  exactStage(stage);
  const manifest = privateReportManifest(privateCaptureInputs(env), readStagedReports(stage));
  appendFileSync(env.GITHUB_OUTPUT, 'manifest_sha256=' + privateManifestDigest(manifest) + '\n');
}
function stageReport(stage, name, report, input, createHistorySnapshot) {
  createHistorySnapshot(names[name], report, captureId(input, name));
  writeFileSync(path.join(stage, reportName(name)), canonicalJson(report) + '\n', { mode: 0o600, flag: 'wx' });
}

function verifyCheckout(input) {
  const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  require(git(['rev-parse', 'HEAD']) === input.source && git(['rev-parse', '--is-shallow-repository']) === 'false');
  git(['merge-base', '--is-ancestor', input.source, 'refs/remotes/origin/main']);
  git(['merge-base', '--is-ancestor', input.base, input.source]);
  require(!git(['status', '--porcelain', '--untracked-files=all']));
}

async function capture(env, replay) {
  privateWorkflowIdentity(env, { writer: false });
  require(env.GITHUB_JOB === 'capture');
  const input = privateCaptureInputs(env);
  verifyCheckout(input);
  const stage = stagePath(env, !replay);
  const { createHistorySnapshot } = await import('./history-snapshot.mjs');
  const { measureArtifacts } = await import('./artifact-cli.mjs');
  const { publicPackageNames } = await import('../package-model.mjs');
  const original = replay ? readReport(stage, 'bundle') : null;
  const consumerLock = replay ? { mode: 'replay', lock: original.context.frozenConsumer.lock } : { mode: 'capture' };
  const bundle = await measureArtifacts({ kind: 'bundles', packages: [...publicPackageNames].sort(),
    allComponents: true, components: null, verifyOnly: false, consumerLock });
  require(bundle.context.commitSha === input.source);
  if (replay) {
    stageReport(stage, 'replay', bundle, input, createHistorySnapshot);
    return;
  }
  const { measureRepository } = await import('./source-collector.mjs');
  const { collectChangeReport } = await import('./change-report.mjs');
  const source = measureRepository();
  const distribution = { ...bundle, bundles: [], unavailable: [], componentInventory: [], comparisons: [],
    selection: { kind: 'packages', packages: [...publicPackageNames].sort(), allComponents: false, components: null },
    status: 'measured' };
  const change = collectChangeReport({ base: input.base, head: input.source, headSource: source, headArtifacts: bundle });
  for (const [name, report] of Object.entries({ source, distribution, bundle, change })) stageReport(stage, name, report, input, createHistorySnapshot);
}

// Exit 3 is a verified numerical batch with incomplete coverage, not a failed write.
export function privatePublishExitCode(status) {
  require(['equal', 'partial', 'different', 'incompatible', 'unavailable'].includes(status));
  return status === 'equal' ? 0 : status === 'partial' ? 3 : 2;
}

async function publish(env, recovery = false) {
  await verifyPrivateWorkflow(env);
  const input = recovery ? privateRecoveryInputs(env) : privateCaptureInputs(env);
  const stage = stagePath(env);
  // Validate all staged reports before any remote write. No caller-controlled
  // file names or destination; no report payload or metric is logged.
  require(env.GITHUB_JOB === (recovery ? 'recover' : 'publish') && /^[a-f0-9]{64}$/u.test(env.VF_INSIGHTS_MANIFEST_SHA256 ?? ''));
  if (readdirSync(stage).join(',') === reportName('failure')) {
    require(!recovery); // Only a complete, previously sealed numerical handoff is recoverable here.
    const failure = readReport(stage, 'failure');
    require(privateManifestDigest(privateFailureManifest(input, failure)) === env.VF_INSIGHTS_MANIFEST_SHA256);
    const { createHistoryFailureSnapshot } = await import('./history-snapshot.mjs');
    const { writePrivateHistory } = await import('./history-synthetic-git.mjs');
    await writePrivateHistory(createHistoryFailureSnapshot(measuredRepository, failure, captureId(input, 'failure')), { env });
    return 2; // Persisted failure is still a failed workflow, not a baseline.
  }
  exactStage(stage);
  const reports = readStagedReports(stage);
  require(privateManifestDigest(privateReportManifest(input, reports)) === env.VF_INSIGHTS_MANIFEST_SHA256);
  const { createHistorySnapshot } = await import('./history-snapshot.mjs');
  const { writePrivateHistoryBatch } = await import('./history-synthetic-git.mjs');
  const snapshots = Object.entries(reports).map(([name, report]) => {
    const snapshot = createHistorySnapshot(names[name], report, captureId(input, name));
    require(snapshot.content.commitSha === input.source &&
      (name !== 'change' || snapshot.content.baseSha === input.base));
    return snapshot;
  });
  const { compareRebuildObservations } = await import('./history-rebuild-evidence.mjs');
  const rebuild = compareRebuildObservations(reports.bundle, reports.replay);
  console.log('Validated complete private handoff; publishing one atomic batch.');
  await writePrivateHistoryBatch(snapshots, { env });
  console.log('Atomic private history batch saved and verified.');
  // Owner records the final history ref through independent authenticated
  // readback, not from a log or a mutable repository variable.
  // The reports retain both attempts. Independent execution comes from
  // the reviewed two-checkout workflow, not this equality test alone.
  return privatePublishExitCode(rebuild.status);
}

export async function runPrivateHistoryCli(args, env = process.env) {
  try {
    require(args.length === 1);
    if (args[0] === 'preflight') { await verifyPrivateWorkflow(env); privateCaptureInputs(env); return 0; }
    if (args[0] === 'capture') { await capture(env, false); return 0; }
    if (args[0] === 'replay') { await capture(env, true); return 0; }
    if (args[0] === 'seal') { seal(env); return 0; }
    if (args[0] === 'seal-failure') { sealFailure(env); return 0; }
    if (args[0] === 'publish') return await publish(env);
    if (args[0] === 'recover') return await publish(env, true);
    throw new Error('Unsupported private history command');
  } catch {
    // Deliberately constant diagnostic, including network and parser failures.
    console.error('Restricted history operation failed or was refused.');
    return 1;
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await runPrivateHistoryCli(process.argv.slice(2));
}
