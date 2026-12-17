import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { discover, json } from '../repository.mjs';
import { verifyExports } from '../packaging.mjs';

const repo = discover();
const store = path.join(repo.root, '.tooling');
mkdirSync(store, { recursive: true });
const consumer = mkdtempSync(path.join(store, 'consumer-'));
const rootManifest = json(repo.root, 'package.json');
const dependencies = {};
const overrides = [];
for (const pkg of repo.packages) {
  verifyExports(repo, pkg.id);
  pnpm(['pack', '--pack-destination', '../../.tooling/' + path.basename(consumer)],
    path.join(repo.root, pkg.path));
  dependencies[pkg.name] = 'file:./' + pkg.name.slice(1).replace('/', '-') + '-' + pkg.manifest.version + '.tgz';
  overrides.push('  ' + JSON.stringify(pkg.name) + ': ' + JSON.stringify(dependencies[pkg.name]));
  for (const peer of Object.keys(pkg.manifest.peerDependencies ?? {})) {
    const pinned = rootManifest.devDependencies[peer];
    if (!pinned) throw new Error('Clean consumer requires a pinned version for peer ' + peer);
    dependencies[peer] = pinned;
  }
}
dependencies['@angular/compiler'] = rootManifest.devDependencies['@angular/compiler'];
dependencies.typescript = rootManifest.devDependencies.typescript;
writeFileSync(path.join(consumer, 'package.json'), JSON.stringify({ private: true, type: 'module', dependencies }, null, 2));
writeFileSync(path.join(consumer, 'pnpm-workspace.yaml'), 'overrides:\n' + overrides.join('\n') + '\n');
pnpm(['install', '--ignore-scripts', '--no-frozen-lockfile'], consumer);

const imports = `import '@angular/compiler';
import { strict as assert } from 'node:assert';
import { defineIcon } from '@vyrnforge/core/icon';
import { defineIcon as webDefineIcon } from '@vyrnforge/web/icon';
import { arrowLeftIcon } from '@vyrnforge/icons/system-icons/arrow-left';
import { arrowLeftIcon as oldArrowLeftIcon } from '@vyrnforge/icons/arrow-left';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { Button } from '@vyrnforge/react/button';
import * as angular from '@vyrnforge/angular/multi-select';
import * as vue from '@vyrnforge/vue/combobox';
import * as elements from '@vyrnforge/elements/combobox';
assert.equal(webDefineIcon, defineIcon);
assert.equal(arrowLeftIcon, oldArrowLeftIcon);
assert.match(renderToString(createElement(Button, null, 'Consumer')), /Consumer/);
for (const port of [angular, vue, elements]) assert.ok(Object.keys(port).length);
`;
writeFileSync(path.join(consumer, 'smoke.mjs'), imports);
execFileSync(process.execPath, ['smoke.mjs'], { cwd: consumer, stdio: 'inherit' });

writeFileSync(path.join(consumer, 'api.ts'), `import { defineIcon, type IconDefinition } from '@vyrnforge/core/icon';
import { arrowLeftIcon } from '@vyrnforge/icons/system-icons/arrow-left';
import { Button } from '@vyrnforge/react/button';
import '@vyrnforge/angular/combobox';
import '@vyrnforge/vue/combobox';
import '@vyrnforge/elements/combobox';
const icon: IconDefinition = arrowLeftIcon;
void [defineIcon, Button, icon];
`);
pnpm(['exec', 'tsc', '--strict', '--noEmit', '--skipLibCheck', '--module', 'nodenext', 'api.ts'], consumer);

const bundle = await build({
  stdin: { contents: "export { arrowLeftIcon } from '@vyrnforge/icons/system-icons/arrow-left';", resolveDir: consumer },
  bundle: true, platform: 'browser', minify: true, metafile: true, write: false,
});
const artwork = Object.keys(bundle.metafile.inputs).filter(file => /system-icons\/(?!_shared).*\.js$/.test(file));
assert.equal(artwork.length, 1);
assert.match(artwork[0], /arrow-left\.js$/);
console.log('Seven packed packages installed. Public imports, types, SSR and granular icon bundle passed.');

function pnpm(args, cwd) {
  const command = process.platform === 'win32' ? 'cmd.exe' : 'pnpm';
  const commandArgs = process.platform === 'win32' ? ['/d', '/c', 'pnpm.cmd', ...args] : args;
  execFileSync(command, commandArgs, { cwd, stdio: 'inherit' });
}
