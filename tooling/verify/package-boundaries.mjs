import { readFile } from 'node:fs/promises';
import { discoverProductGraph } from '../product/discover-product-graph.mjs';
import { projectedSourceFiles, assertPackageSource } from './projected-source-files.mjs';
import { publicPackageNames } from '../package-model.mjs';

import { assertInternalPackageDependencies } from './package-dependencies.mjs';

const graph = discoverProductGraph();

for (const name of publicPackageNames) {
  const workspace = `packages/${name}`;
  const manifest = JSON.parse(
    await readFile(new URL(`../../${workspace}/package.json`, import.meta.url), 'utf8'),
  );
  const allowed = assertInternalPackageDependencies(name, manifest);

  for (const file of await projectedSourceFiles(process.cwd(), name, graph)) {
    if (!/\.(?:[cm]?[jt]sx?)$/.test(file)) continue;
    assertPackageSource({ file, source: await readFile(file, 'utf8'), name, allowed, packageName: manifest.name });
  }
}

process.stdout.write(
  'package boundaries: public workspace imports are declared and core remains DOM-free\n',
);
