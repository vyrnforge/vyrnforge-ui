import { afterEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cleanupPackageProjection, packageProjectionPlan, preparePackageProjection } from './package-projection.mjs';

const temporaryRoots = [];
function fixtureRoot(prefix) {
  const root = mkdtempSync(path.join(os.tmpdir(), prefix));
  temporaryRoots.push(root);
  return root;
}
afterEach(() => {
  for (const root of temporaryRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function writer(root) {
  return (relativePath, content = '') => {
    const target = path.join(root, relativePath);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
  };
}

function graphFor(packageId, surfaces) {
  return {
    packages: [{ id: packageId, name: `@vyrnforge/${packageId}`, manifest: {} }],
    components: surfaces.map(({ component, target, sourcePath, additionalSourcePaths = [], projectionPath, publicEntrypoints = [`@vyrnforge/${packageId}/${component}`] }) => ({
      id: `component:${component}`,
      unitId: component,
      surfaces: {
        [target]: {
          package: packageId,
          target,
          authoringMode: 'product-unit',
          authoringPaths: [sourcePath, ...additionalSourcePaths],
          projectionPath,
          publicEntrypoints,
        },
      },
    })),
    patterns: [],
    units: [],
  };
}

test('standard package projection overlays product-owned source onto the package build shape', () => {
  const root = fixtureRoot('vf-package-projection-');
  const write = writer(root);

  write('packages/react/package.json', JSON.stringify({ name: '@vyrnforge/react', type: 'module' }));
  write('packages/react/src/index.ts', "export * from './components/button/index.js';\n");
  write('packages/react/src/components/button/index.ts', 'export const Button = "legacy";\n');
  write('packages/react/src/components/checkbox/index.ts', 'export const Checkbox = true;\n');
  write('packages/react/tsconfig.json', JSON.stringify({ compilerOptions: { rootDir: 'src', outDir: 'dist' }, include: ['src/**/*.ts'] }));
  write('product/components/interactive-controls/button/react/index.ts', 'export const Button = "product";\n');

  const graph = graphFor('react', [{
    component: 'button',
    target: 'react',
    sourcePath: 'product/components/interactive-controls/button/react/',
    projectionPath: 'packages/react/src/components/button/',
  }]);

  const result = preparePackageProjection({ root, packageId: 'react', graph });
  assert.equal(readFileSync(path.join(result.stageRoot, 'src/components/button/index.ts'), 'utf8'), 'export const Button = "product";\n');
  assert.equal(readFileSync(path.join(result.stageRoot, 'src/components/checkbox/index.ts'), 'utf8'), 'export const Checkbox = true;\n');
  assert.deepEqual(JSON.parse(readFileSync(path.join(result.stageRoot, 'package.json'), 'utf8')), {
    name: '@vyrnforge/react',
    type: 'module',
  });
  const projectedTsconfig = JSON.parse(readFileSync(path.join(result.stageRoot, 'tsconfig.json'), 'utf8'));
  assert.equal(projectedTsconfig.compilerOptions.rootDir, './src');
  assert.ok(projectedTsconfig.compilerOptions.outDir.endsWith('packages/react/dist'));
  cleanupPackageProjection(root, 'react');
  assert.equal(existsSync(result.stageRoot), false);
});

test('Core capability projection overlays canonical product-owned source onto the stable capability output path', () => {
  const root = fixtureRoot('vf-capability-projection-');
  const write = writer(root);

  write('packages/core/package.json', JSON.stringify({ name: '@vyrnforge/core', type: 'module' }));
  write('packages/core/src/index.ts', 'export {};\n');
  write('packages/core/src/capabilities/collection-navigation/index.ts', 'export const source = "legacy";\n');
  write('packages/core/tsconfig.json', '{}\n');
  write('product/capabilities/collection-navigation/core/index.ts', 'export const source = "product";\n');

  const graph = {
    packages: [{ id: 'core', name: '@vyrnforge/core', manifest: {} }],
    components: [],
    patterns: [],
    units: [{
      id: 'capability:collection-navigation',
      unitId: 'collection-navigation',
      kind: 'capability',
      surfaces: {
        core: {
          package: 'core',
          target: 'core',
          authoringMode: 'product-unit',
          authoringPaths: ['product/capabilities/collection-navigation/core/'],
          projectionPath: 'packages/core/src/capabilities/collection-navigation/',
          publicEntrypoints: ['@vyrnforge/core/collection-navigation'],
        },
      },
    }],
  };

  const plan = packageProjectionPlan(root, 'core', graph);
  assert.equal(plan.length, 1);
  assert.equal(plan[0].ownerKind, 'capability');

  const result = preparePackageProjection({ root, packageId: 'core', graph });
  assert.equal(
    readFileSync(path.join(result.stageRoot, 'src/capabilities/collection-navigation/index.ts'), 'utf8'),
    'export const source = "product";\n',
  );
  cleanupPackageProjection(root, 'core');
});

test('unprojected product drafts are excluded from distributable package projection', () => {
  const root = fixtureRoot('vf-package-projection-draft-');
  const write = writer(root);
  write('packages/react/package.json', JSON.stringify({ name: '@vyrnforge/react', type: 'module' }));
  write('packages/react/src/index.ts', 'export {};\n');
  write('packages/react/tsconfig.json', '{}\n');
  write('product/components/interactive-controls/draft/react/index.ts', 'export const Draft = true;\n');

  const graph = graphFor('react', [{
    component: 'draft',
    target: 'react',
    sourcePath: 'product/components/interactive-controls/draft/react/',
    projectionPath: 'packages/react/src/components/draft/',
    publicEntrypoints: [],
  }]);

  assert.deepEqual(packageProjectionPlan(root, 'react', graph), []);
  const result = preparePackageProjection({ root, packageId: 'react', graph });
  assert.equal(existsSync(path.join(result.stageRoot, 'src/components/draft')), false);
});

test('Angular projection preserves secondary-entrypoint shape while overlaying product source', () => {
  const root = fixtureRoot('vf-package-projection-angular-');
  const write = writer(root);

  write('packages/angular/package.json', JSON.stringify({ name: '@vyrnforge/angular' }));
  write('packages/angular/ng-package.json', JSON.stringify({ dest: 'dist', lib: { entryFile: 'src/index.ts' } }));
  write('packages/angular/tsconfig.lib.json', '{}\n');
  write('packages/angular/src/index.ts', "export * from '@vyrnforge/angular/button';\n");
  write('packages/angular/button/ng-package.json', JSON.stringify({ lib: { entryFile: 'src/index.ts' } }));
  write('packages/angular/button/src/index.ts', 'export const Button = "legacy";\n');
  write('product/components/interactive-controls/button/angular/index.ts', 'export const Button = "product";\n');

  const graph = graphFor('angular', [{
    component: 'button',
    target: 'angular',
    sourcePath: 'product/components/interactive-controls/button/angular/',
    projectionPath: 'packages/angular/button/src/',
  }]);

  const result = preparePackageProjection({ root, packageId: 'angular', graph });
  assert.equal(readFileSync(path.join(result.stageRoot, 'button/src/index.ts'), 'utf8'), 'export const Button = "product";\n');
  assert.ok(existsSync(path.join(result.stageRoot, 'button/ng-package.json')));
  const rootNgPackage = JSON.parse(readFileSync(path.join(result.stageRoot, 'ng-package.json'), 'utf8'));
  assert.equal(rootNgPackage.dest, '../../packages/angular/dist');
});

test('projection refuses destinations outside the selected package', () => {
  const root = fixtureRoot('vf-package-projection-invalid-');
  const graph = graphFor('react', [{
    component: 'button',
    target: 'react',
    sourcePath: 'product/components/interactive-controls/button/react/',
    projectionPath: 'packages/vue/src/components/button/',
  }]);

  assert.throws(() => packageProjectionPlan(root, 'react', graph), /does not belong to package react/);
});


test('named package projection stages isolate parallel build and typecheck work', () => {
  const root = fixtureRoot('vf-package-projection-parallel-');
  const write = writer(root);
  write('packages/react/package.json', JSON.stringify({ name: '@vyrnforge/react', type: 'module' }));
  write('packages/react/src/index.ts', 'export {};\n');
  write('packages/react/tsconfig.json', '{}\n');
  const graph = graphFor('react', []);

  const build = preparePackageProjection({ root, packageId: 'react', graph, stageId: 'build' });
  const typecheck = preparePackageProjection({ root, packageId: 'react', graph, stageId: 'typecheck' });
  assert.notEqual(build.stageRoot, typecheck.stageRoot);
  assert.ok(existsSync(build.stageRoot));
  assert.ok(existsSync(typecheck.stageRoot));

  cleanupPackageProjection(root, 'react', 'build');
  assert.equal(existsSync(build.stageRoot), false);
  assert.ok(existsSync(typecheck.stageRoot));
  cleanupPackageProjection(root, 'react', 'typecheck');
  assert.equal(existsSync(typecheck.stageRoot), false);
});


test('component-private source is projected into existing framework entrypoints without replacing port files', () => {
  const root = fixtureRoot('vf-component-private-projection-');
  const write = writer(root);
  for (const name of ['react', 'angular']) {
    write(`packages/${name}/package.json`, JSON.stringify({ name: `@vyrnforge/${name}` }));
    write(`packages/${name}/src/index.ts`, 'export {};');
  }
  write('packages/react/tsconfig.json', '{}');
  write('packages/angular/ng-package.json', JSON.stringify({ dest: 'dist', lib: { entryFile: 'src/index.ts' } }));
  write('packages/angular/range-slider/ng-package.json', JSON.stringify({ lib: { entryFile: 'src/index.ts' } }));
  const owner = 'product/components/composite-widgets/choice-value/range-slider/';
  write(owner + 'shared/interval.ts', 'export const normalize = true;');
  for (const name of ['react', 'angular']) {
    write(owner + name + '/index.ts', "import { normalize } from './interval.js'; export const root = normalize;");
    const destination = name === 'react' ? 'src/components/range-slider/' : 'range-slider/src/';
    const graph = graphFor(name, [{
      component: 'range-slider',
      target: name,
      sourcePath: owner + name + '/',
      additionalSourcePaths: [owner + 'shared/'],
      projectionPath: `packages/${name}/${destination}`,
    }]);
    const stage = preparePackageProjection({ root, packageId: name, graph });
    assert.equal(stage.plan[0].sourcePaths.length, 2);
    assert.equal(readFileSync(path.join(stage.stageRoot, destination, 'interval.ts'), 'utf8'), 'export const normalize = true;');
    assert.equal(readFileSync(path.join(stage.stageRoot, destination, 'index.ts'), 'utf8'), "import { normalize } from './interval.js'; export const root = normalize;");
    write(owner + name + '/interval.ts', 'export const conflicting = true;');
    assert.throws(() => preparePackageProjection({ root, packageId: name, graph }), /Component-private projection collision/);
    rmSync(path.join(root, owner, name, 'interval.ts'));
    write(owner + 'shared/index.ts', 'export const invalid = true;');
    assert.throws(() => preparePackageProjection({ root, packageId: name, graph }), /Invalid component-private module/);
    rmSync(path.join(root, owner, 'shared/index.ts'));
  }
});
