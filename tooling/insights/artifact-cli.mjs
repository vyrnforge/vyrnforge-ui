import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { publicPackageNames } from '../package-model.mjs';
import { assertProductGraph } from '../product/discover-product-graph.mjs';
import { verifyPackedPackages } from '../verify/package-artifacts.mjs';
import { collectInventory } from './inventory.mjs';
import { canonicalJson } from './contract.mjs';
import { parseSourceArgs, writeRestrictedReport } from './source-cli.mjs';
import { compression, sha256 } from './package-archive.mjs';
import { collectDistribution } from './distribution-collector.mjs';
import { installedDependencyEvidence } from './installed-dependencies.mjs';
import { bundleConfiguration, esbuildVersion, measureConsumerBundle, missingBundleRouteStatus } from './bundle-engine.mjs';
import { consumerScenarios } from './bundle-scenarios.mjs';
import { createArtifactMeasurement, rootSubpathComparisons, semanticArtifactReport, serializeArtifactReport } from './artifact-report.mjs';

const moduleRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const hash = value => sha256(canonicalJson(value));
const run = (root, command, args) => execFileSync(command, args, {
  cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024,
}).trim();

export function parseArtifactArgs(args, env = process.env) {
  const kind = args[0];
  if (!['packages', 'bundles'].includes(kind)) throw new Error('Select packages or bundles');
  const rest = [];
  let packages = null;
  let allComponents = false;
  let components = null;
  for (let index = 1; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--packages' && kind === 'packages' && packages === null) {
      packages = args[++index]?.split(',') ?? [];
      if (!packages.length || packages.some(name => !publicPackageNames.includes(name)) || new Set(packages).size !== packages.length) {
        throw new Error('Invalid package selection');
      }
    } else if (arg === '--components' && kind === 'bundles' && components === null) {
      components = args[++index]?.split(',') ?? [];
      if (!components.length || components.some(id => !/^[a-z0-9-]+$/u.test(id)) || new Set(components).size !== components.length) {
        throw new Error('Invalid component selection');
      }
      components.sort();
    } else if (arg === '--all-components' && kind === 'bundles' && !allComponents) allComponents = true;
    else rest.push(arg);
  }
  if (allComponents && components) throw new Error('Conflicting component selection');
  return { kind, packages: (packages ?? [...publicPackageNames]).sort(), allComponents, components, ...parseSourceArgs(rest, env) };
}

function verifiedRevision(root, stage) {
  const inventory = collectInventory(root);
  if (run(root, 'git', ['status', '--porcelain', '--untracked-files=all'])) throw new Error(stage === 'after' ? 'Artifact checkout became dirty during capture' : 'Artifact measurement requires a clean checkout');
  const configuration = [];
  for (const entry of inventory.entries) {
    if (entry.kind !== 'file') throw new Error('Nonregular tracked build input not supported');
    const target = path.join(root, entry.path);
    if (!lstatSync(target).isFile() || realpathSync(target) !== target) throw new Error('Tracked file is not a regular checkout input');
    const bytes = readFileSync(target);
    const oid = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    if (oid !== entry.oid) throw new Error('Tracked build input differs from committed revision');
    if (entry.path === 'package.json' || entry.path === 'nx.json' || /(?:^|\/)(?:tsconfig[^/]*|project)\.json$/u.test(entry.path) ||
        /^tooling\/(?:insights|verify|product|tokens|build)\//u.test(entry.path) ||
        /^packages\/[^/]+\/(?:package\.json|[^/]+\.mjs)$/u.test(entry.path) ||
        entry.path.startsWith('product/_test-support/performance/representative-bundle-')) {
      configuration.push({ path: entry.path, sha256: sha256(bytes) });
    }
  }
  return { inventory, configuration, lockfileSha256: sha256(inventory.readBlob('pnpm-lock.yaml')) };
}

export async function measureArtifacts(options) {
  const root = realpathSync(moduleRoot);
  const { inventory, configuration, lockfileSha256 } = verifiedRevision(root, 'before');
  const graph = assertProductGraph(root);
  if (canonicalJson(graph.packages.map(pkg => pkg.id).sort()) !== canonicalJson([...publicPackageNames].sort())) {
    throw new Error('Product Graph and package model disagree');
  }
  const manifest = JSON.parse(inventory.readBlob('package.json').toString('utf8'));
  if (manifest.devDependencies.esbuild !== esbuildVersion) throw new Error('Installed esbuild differs from repository pin');
  const toolchain = { node: process.version, pnpm: run(root, 'pnpm', ['--version']),
    npm: run(root, 'npm', ['--version']), esbuild: esbuildVersion, zlib: process.versions.zlib,
    brotli: process.versions.brotli, platform: process.platform, architecture: process.arch,
    git: run(root, 'git', ['--version']) };
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major !== 24 || minor < 18) throw new Error('Node version differs from repository engines');
  if ('pnpm@' + toolchain.pnpm !== manifest.packageManager) throw new Error('Package manager version mismatch');
  // Do not remove existing user build output. Start from a disposable checkout
  // prepared with the repository's frozen install. A clean output directory and
  // cache-disabled Nx build are required for this controlled capture.
  for (const name of publicPackageNames) {
    if (existsSync(path.join(root, 'packages', name, 'dist'))) throw new Error('Existing package output; use a fresh checkout');
  }
  // Revalidate the preinstalled repository dependency set using its frozen lock
  // without fetching or executing lifecycle scripts. Suppress command output.
  run(root, 'pnpm', ['install', '--frozen-lockfile', '--offline', '--ignore-scripts']);
  const outputRoot = mkdtempSync(path.join(tmpdir(), 'vf-insights-artifacts-'));
  let report;
  try {
    await verifyPackedPackages({ requestedPackages: [...publicPackageNames], outputRoot, silent: true, consumerLock: options.consumerLock ?? null,
      onPrepared: async ({ tarballs, consumerRoot, frozenConsumer }) => {
        const measure = async () => {
          const all = graph.packages.map(pkg => collectDistribution(readFileSync(tarballs.get(pkg.id)),
            path.join(consumerRoot, 'node_modules', pkg.name), pkg.name, pkg.version))
            .sort((a, b) => a.name < b.name ? -1 : 1);
          const artifacts = all.map(({ name, version, tarballSha256, manifestSha256 }) => ({ name, version, tarballSha256, manifestSha256 }));
          const dependencies = installedDependencyEvidence(consumerRoot, all, manifest.devDependencies, frozenConsumer);
          const context = {
            repository: 'vyrnforge/vyrnforge-ui', commitSha: inventory.commitSha, treeSha: inventory.treeSha,
            graphSchemaVersion: graph.schemaVersion, lockfileSha256, toolchain,
            configuration: { committedBuildInputs: configuration, compression, bundle: bundleConfiguration,
              preparation: 'existing packed verifier; frozen offline repository install; release-style manifest; Nx cache disabled; clean package output' },
            artifactSetSha256: hash({ artifacts, installationSha256: dependencies.sha256 }), artifacts, dependencies,
            ...(frozenConsumer ? { frozenConsumer } : {}),
            resolvedExternalDependenciesSha256: hash(dependencies.instances.filter(item => !item.name.startsWith('@vyrnforge/'))
              .map(({ path, name, version, integrity }) => ({ path, name, version, integrity }))), measuredAt: new Date().toISOString(),
            limitations: [frozenConsumer ? 'Repository install frozen; consumer npm ci used a portable integrity-pinned lock; independent replay evidence pending' :
              'Repository install revalidated offline with frozen lock; isolated npm transitive resolution is recorded, not independently frozen',
              'Exact installed artifact identity is verified; independent rebuild reproducibility is not established'],
          };
          const distributions = all.filter(item => options.kind === 'bundles' || options.packages.includes(item.name.split('/')[1]))
            .map(data => {
              const scenario = { id: 'release-style-packed-distribution', version: 1 };
              return { scenario, measurement: createArtifactMeasurement(context, 'distribution',
                { kind: 'package', id: data.name }, scenario, data) };
            });
          const bundles = [];
          const unavailable = [];
          let componentInventory = [];
          if (options.kind === 'bundles') {
            const plan = await consumerScenarios(graph, consumerRoot, options);
            unavailable.push(...plan.unavailable);
            componentInventory = plan.inventory;
            for (const scenario of plan.scenarios) {
              let data = null;
              let status = 'measured';
              let limitations = [];
              try {
                data = await measureConsumerBundle(consumerRoot, scenario);
                if (scenario.cssPolicy === 'automatic-browser-css' && !data.files.some(file => file.category === 'css')) {
                  // Some valid React exports may not own styles; record the actual observed zero rather than assume CSS.
                  limitations = ['No CSS emitted by the selected browser import'];
                }
              } catch (error) {
                status = await missingBundleRouteStatus(consumerRoot, scenario, error);
                limitations = [status === 'notApplicable' ? 'Installed Web root has no named runtime exports; use the measured public subpath' :
                  status === 'unsupported' ? 'Selected named export is unavailable through this public route' : 'Installed consumer bundle build failed'];
              }
              bundles.push({ scenario, measurement: createArtifactMeasurement(context, 'consumerBundle',
                { kind: 'consumerScenario', id: scenario.component + ':' + scenario.surface },
                scenario, data, status, limitations) });
            }
          }
          const status = bundles.some(entry => !['measured', 'notApplicable'].includes(entry.measurement.status)) ||
            unavailable.some(entry => entry.status !== 'notApplicable') ? 'partial' : 'measured';
          const report = { context, distributions, bundles, unavailable, componentInventory, status,
            selection: { kind: options.kind, packages: options.packages, allComponents: options.allComponents, components: options.components },
            comparisons: rootSubpathComparisons(bundles) };
          serializeArtifactReport(report);
          return report;
        };
        report = await measure();
        if (options.verifyOnly) {
          const repeated = await measure();
          if (semanticArtifactReport(report) !== semanticArtifactReport(repeated)) throw new Error('Repeated exact artifact measurement differs');
        }
      } });
    const after = verifiedRevision(root, 'after');
    if (after.inventory.commitSha !== inventory.commitSha || after.inventory.treeSha !== inventory.treeSha ||
        after.lockfileSha256 !== lockfileSha256) throw new Error('Build revision changed during capture');
    if (!report) throw new Error('Missing packed consumer evidence');
    return report;
  } finally { rmSync(outputRoot, { recursive: true, force: true }); }
}

export async function runArtifactCli(args) {
  try {
    const options = parseArtifactArgs(args);
    const report = await measureArtifacts(options);
    if (!options.verifyOnly) {
      writeRestrictedReport(options.output, serializeArtifactReport(report), moduleRoot);
      if (options.summary) console.log('Artifact measurement: ' + report.status);
    }
    return report.status === 'measured' ? 0 : 2;
  } catch {
    console.error('Artifact measurement failed or was refused.');
    return 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await runArtifactCli(process.argv.slice(2));
}
