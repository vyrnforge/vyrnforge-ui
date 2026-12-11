import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';

// QA-only branch: never merge. All actual reports and subprocess output stay
// in memory. No actual path, source, measurement or diagnostic is emitted.
const candidate = '7bec7a7aa44066e08c72367a7a5ac843cb6f9821';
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
  " const independent = (b,h,stage) => { const r=run(b,h); const c=r.change; const paths=execFileSync('git',['diff','--name-only','--no-renames','-z',b,h],{stdio:['ignore','pipe','pipe']}).toString().split('\\0').filter(Boolean).sort(); const observed=[...new Set(c.attribution.files.flatMap(f=>[f.oldPath,f.newPath]).filter(Boolean))].sort(); check(JSON.stringify(paths)===JSON.stringify(observed) && c.git.provenance.comparisonBase===b && c.git.provenance.headCommit===h,stage); return c; };",
  " const styling=independent('34dca0ed29e430c93a496e3071dae270e129ed10','d9f5e4ffdb3f99b69c8775fa4c9185d0bed52d92',22);",
  " check(styling.attribution.coverage.baseGraph && styling.attribution.coverage.headGraph && styling.attribution.classification==='implementation',23);",
  " const css=styling.attribution.files.filter(f=>f.before.record?.category==='styling' && f.after.record?.category==='styling' && f.after.record?.owner.id==='package:web'); check(css.length>0 && css.every(f=>f.before.record.owner.id===f.after.record.owner.id) && styling.attribution.units.some(u=>u.id==='package:web' && u.directlyModifiedImplementation),24);",
  " const totals=css.reduce((a,f)=>[a[0]+f.physicalLines.added,a[1]+f.physicalLines.deleted],[0,0]); check(styling.attribution.implementationChurn.added===totals[0] && styling.attribution.implementationChurn.deleted===totals[1] && styling.attribution.implementationChurn.net===totals[0]-totals[1],25);",
  " check(styling.source.status==='measured' || styling.source.status==='partial',26);",
  " check(styling.artifacts.status==='missing' && styling.attribution.dependencyExposure.nonAdditive && styling.contracts.releaseIntent.length>0,27);",
  " const older=independent('0ef821acd33fb9c27da58ebd8ebf1db59b54a453','5144edffd0432c8eeede9c0cf21ad8bec4c26f04',28);",
  " check(older.contracts.apiReports.length>0 && older.contracts.apiReports.every(a=>a.baseEvidence && a.headEvidence) && older.attribution.files.some(f=>f.newPath?.includes('/shared/')) && older.attribution.files.some(f=>f.newPath?.includes('/vue/')),29);",
  " check(older.source.status==='missing' && older.attribution.coverage.baseGraph && older.attribution.coverage.headGraph && older.attribution.coverage.baseLexical==='unsupported' && older.attribution.coverage.headLexical==='unsupported' && older.attribution.classification==='implementation',33);",
  " check(older.attribution.files.some(f=>f.after.record?.category==='componentShared' && f.after.record.owner.id) && older.attribution.files.some(f=>f.after.record?.category==='framework' && f.after.record.surface==='vue') && older.attribution.units.some(u=>u.directlyModifiedImplementation && u.surfaces.length>0) && older.attribution.implementationChurn.status==='measured',38);",
  " const tests=independent('b18ad2d7b94583113011e79b5ba7472c83cd53b0','d78c0f141f771bffd5f76444452c029afa4ec0b9',34); check(tests.attribution.files.length>0 && tests.attribution.classification==='testOnly' && tests.attribution.implementationChurn.churn===0 && tests.source.status==='missing',35);",
  " const deps=independent('2bd1528fe573851f3991829239bb0534b318e3b6','87a7fc3aa593cc4eebd1d362879c5ab5e3756815',36); check(deps.contracts.lockfile.changed && deps.contracts.manifests.some(m=>m.dependencies?.some(d=>d.section==='devDependencies')),37);",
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
