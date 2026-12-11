import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'vitest';
import { consumerEntry, measureConsumerBundle } from './bundle-engine.mjs';

test('same named export through root and granular entry; actual retained inputs and CSS side effects', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'vf-bundle-fixture-'));
  try {
    const pkg = path.join(root, 'node_modules/@vyrnforge/synthetic');
    mkdirSync(pkg, { recursive: true });
    const put = (file, value) => writeFileSync(path.join(pkg, file), value);
    put('package.json', JSON.stringify({ name: '@vyrnforge/synthetic', type: 'module',
      exports: { '.': './index.js', './selected': './selected.js', './unused': './unused.js' },
      sideEffects: ['*.css'] }));
    put('index.js', "export { Selected } from './selected.js'; export { Unused } from './unused.js';");
    put('selected.js', "import './selected.css'; export const Selected = 'selected';");
    put('unused.js', "export const Unused = 'unused';");
    put('selected.css', '.selected { color: red; }');
    const scenario = { imports: [{ specifier: '@vyrnforge/synthetic', exports: ['Selected'] }],
      css: [], external: [], minify: true };
    const a = await measureConsumerBundle(root, scenario);
    const b = await measureConsumerBundle(root, { ...scenario,
      imports: [{ specifier: '@vyrnforge/synthetic/selected', exports: ['Selected'] }] });
    assert.deepEqual(a.totals, b.totals);
    assert.ok(a.files.some(file => file.category === 'css'));
    const retained = value => value.files.flatMap(file => file.retainedInputs).filter(input => input.bytesInOutput > 0);
    assert.ok(!retained(a).some(input => input.path.endsWith('unused.js')));
    const combined = await measureConsumerBundle(root, { ...scenario,
      imports: [{ specifier: '@vyrnforge/synthetic', exports: ['Selected', 'Unused'] }] });
    assert.ok(retained(combined).some(input => input.path.endsWith('unused.js')));
    assert.deepEqual(await measureConsumerBundle(root, scenario), a);
    await assert.rejects(measureConsumerBundle(root, { ...scenario,
      imports: [{ specifier: '@vyrnforge/synthetic', exports: ['Missing'] }] }));
    assert.throws(() => consumerEntry([{ specifier: '@vyrnforge/synthetic', exports: ['x;'] }], []));
  } finally { rmSync(root, { recursive: true, force: true }); }
});
