#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { discover, defaultRoot, inside } from './repository.mjs';
import { graph } from './graph.mjs';
import { projection, stage, cleanStage, verifyExports, syncExports } from './packaging.mjs';
import { entries, exportPlan, documentation, evidence } from './product.mjs';
import { generateThemeTokens, generateTokens } from './tokens.mjs';
import { plan } from './quality.mjs';
import { checkMarkdownReferences } from './admission/policy.mjs';
import { executeStages } from './admission/execution.mjs';
import { inventory } from './insights.mjs';

const help = `VyrnForge tooling
  discover
  graph [--unit component:button] [--port react]
  verify
  exports --package react
  sync-exports --package react [--allow-breaking]
  docs [--drafts]
  evidence
  projection --package react [--drafts]
  stage --package react [--drafts]
  clean-stage --package react
  verify-exports [--package react]
  tokens [--check] [--source product/foundations/design-tokens/tokens.json] [--output .tooling/generated]
  plan [--admission] [--changed changes.json | --base REF [--head REF]]
  check [--admission] [--changed changes.json | --base REF [--head REF]] [--evidence FILE]
  build [--package react]
  insights
  All commands accept --root <directory>.
  changes.json: JSON array of repository-relative changed file paths.
  No changes supplied = full validation plan.`;

function parse(args) {
  const [command = 'help', ...rest] = args;
  const options = {};
  for (let i = 0; i < rest.length; i++) {
    const key = rest[i];
    if (['--check','--drafts','--allow-breaking','--admission'].includes(key)) { options[key.slice(2)] = true; continue; }
    if (!['--root', '--package', '--unit', '--port', '--source', '--output', '--changed', '--base', '--head', '--evidence'].includes(key) || !rest[i + 1] || rest[i + 1].startsWith('--')) {
      throw new Error('Invalid argument: ' + key);
    }
    if (Object.hasOwn(options, key.slice(2))) throw new Error('Duplicate argument: ' + key);
    options[key.slice(2)] = rest[++i];
  }
  return { command, options };
}

function changedPaths(root, options) {
  if (options.changed) return JSON.parse(readFileSync(options.changed, 'utf8'));
  if (options.head && !options.base) throw new Error('--head requires --base');
  const git = args => spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  const changes = git(['diff', '--name-only', '-z', '--no-renames',
    ...(options.base ? [options.base, options.head ?? 'HEAD'] : ['HEAD']), '--']);
  const untracked = options.base ? { status: 0, stdout: '' } : git(['ls-files', '-z', '--others', '--exclude-standard']);
  if (changes.status !== 0 || untracked.status !== 0) {
    console.error('Git changed paths unavailable; selecting full validation.');
    return [];
  }
  return (changes.stdout + untracked.stdout).split('\0').filter(Boolean);
}
function run(root, args, {env = {}} = {}) {
  // Prefer invoking the real pnpm JavaScript entrypoint when called by pnpm.
  const launcher = process.env.npm_execpath;
  let command = 'pnpm', commandArgs = args;
  if (launcher && /pnpm.*\.[cm]?js$/i.test(launcher)) { command = process.execPath; commandArgs = [launcher, ...args]; }
  else if (process.platform === 'win32') {
    // cmd.exe invocation is restricted to safe arguments; unusual filenames
    // are supported via the pnpm JS entrypoint or manual plan execution.
    if (args.some(arg => !/^[a-zA-Z0-9_@./,:=+-]+$/.test(arg))) throw new Error('Unsafe Windows command argument; use pnpm exec or run the JSON plan manually');
    command = 'cmd.exe'; commandArgs = ['/d', '/c', 'pnpm.cmd', ...args];
  }
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, { stdio: 'inherit', cwd: root, shell: false, env: {...process.env, ...env} });
    child.on('error', reject);
    child.on('close', (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error('Validation command failed (' + (signal ?? code) + '): pnpm ' + args.join(' ')));
    });
  });
}
function verifyRepository(repository, model) {
  const publicEntries = entries(repository);
  const exports = repository.packages.map(pkg => exportPlan(repository, pkg.id, publicEntries));
  const missingEvidence = evidence(repository).filter(unit => unit.warnings.length);
  const drift = exports.filter(item => item.added.length || item.removed.length || item.modified.length);
  return { issues: model.issues, unresolved: model.unresolved, exportDrift: drift, missingEvidence,
    complete: model.complete && !drift.length && !missingEvidence.length };
}

function readBaseFile(root, options, file) {
  if (!options.base || options.changed) return undefined;
  const result = spawnSync('git', ['show', options.base + ':' + file], { cwd: root, encoding: 'utf8' });
  return result.status === 0 ? result.stdout : undefined;
}

async function main() {
  const { command, options } = parse(process.argv.slice(2));
  if (command === 'help' || command === '--help') { console.log(help); return; }
  const root = options.root ?? defaultRoot;
  if (command === 'tokens') {
    const hasThemeSource = existsSync(inside(root, 'product/foundations/design-tokens/render.mjs'));
    const generated = hasThemeSource && !options.source && !options.output
      ? await generateThemeTokens(root, options)
      : generateTokens(root, options);
    console.log(JSON.stringify(generated, null, 2)); return;
  }
  const repository = discover(root);
  const pkg = () => {
    if (!options.package) throw new Error('--package is required');
    return options.package;
  };
  const changed = () => changedPaths(root, options);
  let result;
  switch (command) {
    case 'discover': result = repository; break;
    case 'graph': {
      const model = graph(repository);
      result = options.unit
        ? { dependencies: model.dependenciesOf(options.unit, { port: options.port, transitive: true }), dependents: model.dependentsOf(options.unit, { port: options.port, transitive: true }), packages: model.packagesFor(options.unit), complete: model.complete, issues: model.issues, unresolved: model.unresolved }
        : { edges: model.edges, packageEdges: model.packageEdges, complete: model.complete, issues: model.issues, unresolved: model.unresolved };
      break;
    }
    case 'verify': {
      const model = graph(repository);
      result = verifyRepository(repository, model);
      if (!result.complete) process.exitCode = 1;
      break;
    }
    case 'exports': result = exportPlan(repository, pkg()); break;
    case 'sync-exports': result = syncExports(repository, pkg(), { allowBreaking: options['allow-breaking'] }); break;
    case 'docs': result = documentation(repository, { drafts: options.drafts }); break;
    case 'evidence': result = evidence(repository); break;
    case 'projection': result = projection(repository, pkg(), { drafts: options.drafts }); break;
    case 'stage': result = stage(repository, pkg(), { drafts: options.drafts }); break;
    case 'clean-stage': cleanStage(repository, pkg()); result = { cleaned: pkg() }; break;
    case 'verify-exports': {
      const selected = options.package ? [pkg()] : repository.packages.map(pkg => pkg.id);
      result = Object.fromEntries(selected.map(packageId => [packageId, verifyExports(repository, packageId)]));
      break;
    }
    case 'plan':
    case 'check': {
      const started = performance.now();
      const model = graph(repository);
      result = plan(repository, changed(), {
        admission: Boolean(options.admission), model,
        readBase: file => readBaseFile(repository.root, options, file),
      });
      result.verification = verifyRepository(repository, model);
      result.references = result.lane === 'lightweight' ? checkMarkdownReferences(repository.root, result.changed) : [];
      if (command === 'check') {
        const report = [];
        let conclusion = 'failed';
        try {
          if (!result.verification.complete || result.references.length) {
            throw new Error('Preflight failed: ' + JSON.stringify({verification: result.verification, references: result.references}));
          }
          await executeStages(result.stages, (args, runtime) => run(repository.root, args, runtime), { report });
          conclusion = 'passed';
        } finally {
          if (options.evidence) writeFileSync(options.evidence, JSON.stringify({
            schemaVersion: 1, base: options.base ?? null, head: options.head ?? null, lane: result.lane, mode: result.mode, changed: result.changed,
            affectedPackages: result.affectedPackages, affectedApps: result.affectedApps,
            browserFallbackPorts: result.browserFallbackPorts, conclusion, commands: report,
            durationMs: Math.round(performance.now() - started),
          }, null, 2) + '\n');
        }
      }
      break;
    }
    case 'build': {
      const selected = options.package ? repository.packages.find(item => item.id === options.package) : null;
      if (options.package && !selected) throw new Error('Unknown package: ' + options.package);
      const args = selected ? ['exec', 'nx', 'run', selected.project + ':build'] : ['exec', 'nx', 'run-many', '-t', 'build'];
      await run(repository.root, args);
      result = { built: selected?.id ?? 'all' };
      break;
    }
    case 'insights': result = inventory(repository); break;
    default: throw new Error('Unknown command: ' + command);
  }
  console.log(JSON.stringify(result, null, 2));
}
try { await main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
