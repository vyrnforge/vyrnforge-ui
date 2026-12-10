import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';
import { publicPackageNames } from '../package-model.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const nx = createRequire(import.meta.url).resolve('nx/bin/nx.js');

function affectedBy(file) {
  const result = execFileSync(process.execPath, [nx, 'show', 'projects', '--affected', '--json', `--files=${file}`], {
    cwd: root,
    env: { ...process.env, NX_DAEMON: 'false', NX_NO_CLOUD: 'true' },
    encoding: 'utf8',
  });
  return JSON.parse(result);
}

test('Nx follows responsibility-based sources into their package targets and documentation', () => {
  const web = affectedBy('product/components/interactive-controls/button/web/button.css');
  assert.ok(web.includes('@vyrnforge/web'));
  assert.ok(web.includes('docs'));

  const react = affectedBy('product/components/composite-widgets/disclosure-view-switching/tabs/react/index.ts');
  assert.ok(react.includes('@vyrnforge/react'));
  assert.ok(!react.includes('@vyrnforge/vue'));

}, 30000);

test('Nx includes canonical capability, published pattern and projection-tool inputs', () => {
  for (const [file, expected] of [
    ['product/capabilities/collection-navigation/core/index.ts', '@vyrnforge/core'],
    ['product/patterns/loading/react/index.ts', '@vyrnforge/react'],
    ['product/patterns/loading/web/loading.css', '@vyrnforge/web'],
    ['product/patterns/button-group/docs/index.md', 'docs'],
    ['tooling/product/build-projected-package.mjs', '@vyrnforge/icons'],
    ['tooling/tokens/generate.mjs', '@vyrnforge/web'],
    ['tooling/packaging/normalize-angular-apf-output.mjs', '@vyrnforge/angular'],
  ]) {
    assert.ok(affectedBy(file).includes(expected), `${file} must affect ${expected}`);
  }
}, 90000);


test('public typechecks verify the built declaration report for their own package', () => {
  const nxConfig = JSON.parse(readFileSync(new URL('../../nx.json', import.meta.url), 'utf8'));
  for (const file of ['api-reports.mjs', 'package-scope.mjs']) {
    assert.ok(nxConfig.targetDefaults.typecheck.inputs.includes(`{workspaceRoot}/tooling/verify/${file}`));
  }
  for (const name of publicPackageNames) {
    const project = JSON.parse(
      readFileSync(new URL(`../../packages/${name}/project.json`, import.meta.url), 'utf8'),
    );
    assert.ok(project.targets.typecheck.dependsOn.includes('build'), name);
    assert.ok(
      project.targets.typecheck.options.command.endsWith(` && node tooling/verify/api-reports.mjs --packages ${name}`),
      name,
    );
  }
});

test('a port-owned directive source selects its declaration-verifying package without report edits', () => {
  const affected = affectedBy('product/components/composite-widgets/collection-selection/listbox/angular/index.ts');
  assert.ok(affected.includes('@vyrnforge/angular'));
  assert.ok(!affected.includes('@vyrnforge/vue'));
}, 30000);


test('component-private shared source invalidates every consuming framework package', () => {
  const affected = affectedBy('product/components/composite-widgets/choice-value/range-slider/shared/interval.ts');
  for (const port of ['react', 'angular', 'vue', 'elements']) {
    assert.ok(affected.includes(`@vyrnforge/${port}`), port);
  }
  assert.ok(affected.includes('product-conformance'));
  assert.ok(affected.includes('docs'));
}, 30000);
