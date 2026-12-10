import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'vitest';
import { publicPackageNames } from '../package-model.mjs';
import { obsoleteSubpathReports, publicDeclarationEntrypoints } from './public-declaration-entrypoints.mjs';

const manifest = {
  name: '@vyrnforge/example',
  types: './dist/index.d.ts',
  exports: {
    '.': { types: './dist/index.d.ts', import: './dist/index.js', default: './dist/index.js' },
    './widget': { types: './dist/widget/index.d.ts', import: './dist/widget/index.js', default: './dist/widget/index.js' },
    './styles.css': './dist/styles.css',
    './package.json': './dist/package.json',
  },
};

test('discover each typed public module from all current manifests without asset reports', () => {
  for (const name of publicPackageNames) {
    const current = JSON.parse(readFileSync(new URL(`../../packages/${name}/package.json`, import.meta.url), 'utf8'));
    const entries = publicDeclarationEntrypoints(current);
    assert.equal(entries[0].subpath, '.');
    assert.equal(entries[0].target, current.types);
    assert.deepEqual(entries.map((entry) => entry.subpath).sort(),
      Object.keys(current.exports).filter((subpath) => subpath !== './package.json' && !subpath.endsWith('.css')).sort(), name);
    assert.equal(new Set(entries.map((entry) => entry.report)).size, entries.length, name);
  }
});

test('entrypoint identity is retained independently of declaration target identity', () => {
  const sameTarget = structuredClone(manifest);
  sameTarget.exports['./alias'] = sameTarget.exports['./widget'];
  const entries = publicDeclarationEntrypoints(sameTarget);
  assert.deepEqual(entries.map((entry) => entry.report), [
    'example.api.md', 'example.subpath.alias.api.md', 'example.subpath.widget.api.md',
  ]);
});

test('unsupported or ambiguous public types fail closed', () => {
  for (const exports of [
    { './untyped': './dist/no-types.js' },
    { './wild/*': { types: './dist/wild.d.ts' } },
    { './bad': { types: '../other.d.ts' } },
    { './conflict': { types: './dist/one.d.ts', import: { types: './dist/two.d.ts' } } },
    { '.': { types: './dist/other.d.ts' } },
    { './styles.css': './dist/runtime.js' },
    { './new-condition': { ...manifest.exports['./widget'], custom: './dist/other.js' } },
    { './fallback': { ...manifest.exports['./widget'], import: ['./dist/widget/index.js'] } },
    { './nested': { ...manifest.exports['./widget'], browser: { types: './dist/widget/index.d.ts', default: './dist/widget/index.js' } } },
    { './runtime-missing': { types: './dist/widget/index.d.ts' } },
  ]) {
    assert.throws(() => publicDeclarationEntrypoints({ ...manifest, exports: { ...manifest.exports, ...exports } }));
  }
});

test('removed or renamed subpaths cannot silently leave accepted reports behind', () => {
  const renamed = structuredClone(manifest);
  renamed.exports['./replacement'] = renamed.exports['./widget'];
  delete renamed.exports['./widget'];
  const entries = publicDeclarationEntrypoints(renamed);
  assert.deepEqual(obsoleteSubpathReports('example', entries, [
    'example.api.md', 'example.subpath.widget.api.md', 'unrelated.md',
  ]), ['example.subpath.widget.api.md']);
  assert.ok(entries.some((entry) => entry.report === 'example.subpath.replacement.api.md'));
});
