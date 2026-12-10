import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'vitest';
import { projectedSourceFiles, assertFrameworkSource, assertPackageSource } from './projected-source-files.mjs';

test('source verification follows actual public projections including patterns and capabilities', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'vf-source-verification-'));
  try {
    const make = async (file, source) => {
      const target = path.join(root, file);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, source);
      return target;
    };
    const shell = await make('packages/react/src/index.ts', 'export {};');
    const component = await make('product/components/interactive-controls/button/react/index.ts', "import '@vyrnforge/icons';");
    const shared = await make('product/components/interactive-controls/button/shared/state.ts', 'export const state = true;');
    const pattern = await make('product/patterns/loading/react/style.css', 'p {}');
    const core = await make('product/capabilities/navigation/core/index.ts', 'document.title;');
    await make('packages/core/src/index.ts', 'export {};');
    const example = await make('product/patterns/loading/examples/sample.ts', "import '@vyrnforge/icons';");
    const surface = (name, sourcePath, destination, id) => ({
      package: name, target: name, authoringMode: 'product-unit', authoringPaths: [sourcePath],
      projectionPath: `packages/${name}/src/${destination}/`, publicEntrypoints: [`@vyrnforge/${name}/${id}`],
    });
    const graph = {
      packages: [{ id: 'react' }, { id: 'core' }],
      components: [{ unitId: 'button', kind: 'component', surfaces: { react: surface('react', 'product/components/interactive-controls/button/react', 'components/button', 'button') } }],
      patterns: [{ unitId: 'loading', kind: 'pattern', surfaces: { react: surface('react', 'product/patterns/loading/react', 'components/loading', 'loading') } }],
      units: [{ unitId: 'navigation', kind: 'capability', surfaces: { core: surface('core', 'product/capabilities/navigation/core', 'capabilities/navigation', 'navigation') } }],
    };
    graph.components[0].surfaces.react.authoringPaths.push('product/components/interactive-controls/button/shared');
    const reactFiles = await projectedSourceFiles(root, 'react', graph);
    assert.deepEqual(reactFiles, [shell, component, pattern, shared].sort());
    assert.ok(!reactFiles.includes(example));
    assert.throws(() => assertFrameworkSource(pattern, ''), /port-local CSS/);
    assert.throws(() => assertPackageSource({ file: component, source: "import '@vyrnforge/icons';", name: 'react', allowed: new Set(['@vyrnforge/core', '@vyrnforge/web']), packageName: '@vyrnforge/react' }), /undeclared internal package/);
    assert.ok((await projectedSourceFiles(root, 'core', graph)).includes(core));
    assert.throws(() => assertPackageSource({ file: core, source: 'document.title;', name: 'core', allowed: new Set(), packageName: '@vyrnforge/core' }), /DOM\/browser global/);
    assert.doesNotThrow(() => assertPackageSource({ file: component, source: "import { value } from '@vyrnforge/core';", name: 'react', allowed: new Set(['@vyrnforge/core']), packageName: '@vyrnforge/react' }));
    assert.equal(await readFile(shell, 'utf8'), 'export {};');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
