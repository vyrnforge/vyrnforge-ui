import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';

// Temporary acceptance probe; never merge this file. Only pass/fail is
// observable outside this process. No real measurement values, paths,
// digests, reports, or error diagnostics are written or uploaded.
const candidate = '1e099ca9753c329f33c33f3cc6e71428fc3b2bad';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const probe = [
  "import { execFileSync } from 'node:child_process';",
  "import { measureRepository } from './tooling/insights/source-collector.mjs';",
  "import { validateSourceReport, serializeSourceReport } from './tooling/insights/source-report.mjs';",
  "import { runtimeCategories } from './tooling/insights/source-classification.mjs';",
  "const fixed = '2026-12-11T00:00:00.000Z';",
  "function requireCheck(condition, code) { if (!condition) process.exit(code); }",
  "try {",
  "  const first = measureRepository(process.cwd(), fixed);",
  "  validateSourceReport(first);",
  "  requireCheck(first.measurement.commitSha === process.argv[1], 11);",
  "  const expected = execFileSync('git', ['ls-tree', '-rz', '--name-only', 'HEAD'], {maxBuffer: 64 * 1024 * 1024}).toString('utf8').split('\\0').filter(Boolean).sort();",
  "  const rows = first.measurement.source.records;",
  "  requireCheck(JSON.stringify(expected) === JSON.stringify(rows.map(row => row.path)) && first.inventory.entries.every(entry => entry.contentSha256 !== null), 12);",
  "  requireCheck(!first.measurement.limitations.some(item => /graph inputs|Graph validation failed/.test(item)), 13);",
  "  const included = rows.filter(row => runtimeCategories.has(row.category) && row.availability === 'included');",
  "  const total = included.filter(row => row.lines.status === 'measured').reduce((sum, row) => sum + row.lines.sloc, 0);",
  "  requireCheck(included.length > 0 && total > 0 && total === first.measurement.source.coveredImplementationSloc && total === first.views.includedRuntime.coveredSloc, 14);",
  "  const get = path => rows.find(row => row.path === path);",
  "  const button = get('product/components/interactive-controls/button/react/index.ts');",
  "  const accordion = get('product/components/composite-widgets/disclosure-view-switching/accordion/shared/open-values.ts');",
  "  const capability = get('product/capabilities/collection-navigation/core/index.ts');",
  "  const generated = get('packages/web/src/styles/tokens.css');",
  "  const tokens = get('tooling/tokens/source.mjs');",
  "  requireCheck(button?.owner.id === 'component:button' && button.category === 'framework' && button.surface === 'react' && button.availability === 'included' && button.lines.status === 'measured', 15);",
  "  requireCheck(accordion?.owner.id === 'component:accordion' && accordion.category === 'componentShared' && accordion.surface === 'shared' && accordion.availability === 'included' && accordion.lines.status === 'measured' && accordion.packageRefs.length > 1, 16);",
  "  requireCheck(capability?.owner.id === 'capability:collection-navigation' && capability.category === 'behavior' && capability.availability === 'included' && capability.lines.status === 'measured', 17);",
  "  requireCheck(generated?.category === 'generatedSource' && generated.availability === 'notApplicable' && tokens?.category === 'tokens' && tokens.lines.status === 'measured', 18);",
  "  const second = measureRepository(process.cwd(), fixed);",
  "  requireCheck(serializeSourceReport(first) === serializeSourceReport(second), 19);",
  "  requireCheck(rows.every(row => row.category !== 'unknown'), 20);",
  "  requireCheck(included.every(row => ['measured', 'notApplicable'].includes(row.lines.status)), 21);",
  "  requireCheck(first.views.includedRuntime.lineStatus === 'measured', 22);",
  "} catch { process.exit(10); }",
].join('\n');

test('restricted exact-candidate real-revision source verification (no analytics output)', () => {
  const temporary = mkdtempSync(path.join(tmpdir(), 'vf-restricted-qa-'));
  const checkout = path.join(temporary, 'checkout');
  const run = (command, args, options = {}) => execFileSync(command, args, {
    cwd: root, stdio: 'ignore', timeout: 240_000, ...options,
  });
  let outcome = 1;
  try {
    run('git', ['worktree', 'add', '--detach', checkout, candidate]);
    symlinkSync(path.join(root, 'node_modules'), path.join(checkout, 'node_modules'), 'junction');
    run(process.execPath, ['--input-type=module', '-e', probe, candidate], { cwd: checkout });
    outcome = 0;
  } catch (error) {
    outcome = Number.isInteger(error?.status) ? error.status : 1;
  } finally {
    try { run('git', ['worktree', 'remove', '--force', checkout]); } catch { outcome = 1; }
    rmSync(temporary, { recursive: true, force: true });
  }
  // These are fixed test-stage labels only, not report data.
  const stage = new Map([
    [10, 'collector execution'], [11, 'revision identity'], [12, 'inventory reconciliation'],
    [13, 'graph discovery'], [14, 'aggregate reconciliation'], [15, 'simple control attribution'],
    [16, 'shared composite attribution'], [17, 'capability attribution'], [18, 'generated exclusion'],
    [19, 'repeatability'], [20, 'classification coverage'], [21, 'runtime lexical coverage'], [22, 'included-runtime coverage'],
  ]);
  assert.ok(outcome === 0, 'Restricted verification failed: ' + (stage.get(outcome) ?? 'execution setup'));
}, 300_000);
