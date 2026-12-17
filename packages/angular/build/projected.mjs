import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { projectionPath } from '../../../tooling/product.mjs';

export function build({ repository, pkg, packageRoot, staged }) {
  const manifestPath = path.join(staged, 'package.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  delete manifest.exports;
  delete manifest.main;
  delete manifest.types;
  writeFileSync(manifestPath, JSON.stringify(manifest));
  for (const unit of repository.units) {
    if (!unit.surfaces.some(surface => surface.package === 'angular' && surface.published)) continue;
    const source = path.join(staged, projectionPath(pkg, unit));
    const config = path.join(path.dirname(source), 'ng-package.json');
    writeFileSync(config, JSON.stringify({ lib: { entryFile: path.basename(source) + '/index.ts' } }), { flag: 'wx' });
  }
  const config = path.join(staged, 'tsconfig.lib.json');
  writeFileSync(config, JSON.stringify({ extends: path.join(packageRoot, 'tsconfig.lib.json') }));
  execFileSync(process.execPath, [
    path.join(repository.root, 'node_modules/ng-packagr/src/cli/main.js'),
    '-p', path.join(staged, 'ng-package.json'), '--config', config,
  ], { cwd: staged, stdio: 'inherit' });
}
