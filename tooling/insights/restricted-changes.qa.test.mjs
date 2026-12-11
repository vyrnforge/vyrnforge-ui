import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';

// QA-only branch: never merge. All actual reports and subprocess output stay
// in memory. No actual path, source, measurement or diagnostic is emitted.
const candidate = 'b98c676a80cb08cbc8304a13cf227539eb6f30cd';
const base = '7f8b54fb3c5373abf1912ea475fb5251adbc6070';
const head = '34dca0ed29e430c93a496e3071dae270e129ed10';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const probe = [
  "import { collectChangeReport, serializeChangeReport } from './tooling/insights/change-report.mjs';",
  "import { execFileSync } from 'node:child_process';",
  "const [base,head,candidate] = process.argv.slice(1);",
  "const check = (condition, code) => { if (!condition) process.exit(code); };",
  "const run = (b,h,mode='revision') => collectChangeReport({base:b,head:h,mode,measuredAt:'2026-12-11T00:00:00.000Z'});",
  "try {",
  " const report = run(base,head); const c = report.change;",
  " check(c.git.provenance.comparisonBase === base && c.git.provenance.headCommit === head,11);",
  " const expected = execFileSync('git',['diff','--name-only','--no-renames','-z',base,head],{stdio:['ignore','pipe','pipe']}).toString().split('\\0').filter(Boolean).sort();",
  " const actual = [...new Set(c.attribution.files.flatMap(f=>[f.oldPath,f.newPath]).filter(Boolean))].sort();",
  " check(JSON.stringify(expected) === JSON.stringify(actual),12);",
  " check(c.attribution.coverage.baseGraph && c.attribution.coverage.headGraph,13);",
  " check(c.attribution.files.every(f=>f.before.state!=='unavailable' && f.after.state!=='unavailable'),14);",
  " check(c.source.status==='measured' || c.source.status==='partial' || c.source.status==='confounded',15);",
  " check(c.artifacts.status==='missing',16);",
  " check(serializeChangeReport(report)===serializeChangeReport(run(base,head)),17);",
  " const identical = run(candidate,candidate);",
  " check(identical.change.attribution.files.length===0 && identical.change.attribution.classification==='noChange',18);",
  " check(identical.change.source.scopes.find(r=>r.id==='repository:implementation')?.metrics.every(m=>m.status==='measured' && m.delta===0),19);",
  " check(identical.change.validationSelection.status==='measured' && identical.change.attribution.unchangedClassificationTransitions.length===0,20);",
  " const merge=run(base,candidate,'mergeBase');",
  " check(merge.change.git.provenance.mergeBase===base && merge.change.git.provenance.headCommit===candidate,21);",
  "} catch { process.exit(10); }",
].join('\n');

test('restricted actual revision change verification without analytics output', () => {
  const temporary = mkdtempSync(path.join(tmpdir(), 'vf-insights-change-qa-'));
  const checkout = path.join(temporary, 'candidate');
  const env = { ...process.env, CI: 'true' };
  const run = (command, args, options = {}) => execFileSync(command, args, {
    cwd: root, env, stdio: 'ignore', timeout: 900_000, ...options,
  });
  let outcome = 1, stage = 30;
  try {
    run('git', ['worktree', 'add', '--detach', checkout, candidate]);
    stage = 31;
    const store = run('pnpm', ['store', 'path'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    if (!path.isAbsolute(store)) throw new Error('Invalid runner store');
    run('pnpm', ['install', '--frozen-lockfile', '--ignore-scripts', '--store-dir', store],
      { cwd: checkout, timeout: 240_000 });
    stage = 32;
    run(process.execPath, ['--input-type=module', '-e', probe, base, head, candidate], { cwd: checkout });
    outcome = 0;
  } catch (error) {
    outcome = stage === 32 && Number.isInteger(error?.status) && error.status >= 10 && error.status <= 21 ? error.status : stage;
  } finally {
    try { run('git', ['worktree', 'remove', '--force', checkout]); } catch { if (outcome === 0) outcome = 33; }
    rmSync(temporary, { recursive: true, force: true });
  }
  const stages = new Map([[10, 'collector execution'], [11, 'revision provenance'], [12, 'independent path reconciliation'],
    [13, 'revision graph compatibility'], [14, 'ownership classification'], [15, 'source comparison coverage'],
    [16, 'missing artifact evidence'], [17, 'deterministic serialization'], [18, 'identical revision classification'],
    [19, 'identical source delta'], [20, 'selector replay'], [21, 'merge-base provenance'],
    [30, 'detached checkout setup'], [31, 'frozen installation'], [32, 'probe startup or timeout'], [33, 'checkout cleanup']]);
  assert.ok(outcome === 0, 'Restricted change verification failed: ' + (stages.get(outcome) ?? 'execution setup'));
}, 1_200_000);
