import { readFile } from 'node:fs/promises';
import { discoverProductGraph } from '../product/discover-product-graph.mjs';
import { projectedSourceFiles, assertFrameworkSource } from './projected-source-files.mjs';
import { readPnpmWorkspacePaths } from '../workspaces.mjs';
import {
  frameworkPortNames,
  publicPackageNames,
  publicPackagePaths,
} from '../package-model.mjs';

const workspaceEntries = await readPnpmWorkspacePaths(
  new URL('../../pnpm-workspace.yaml', import.meta.url),
);
if (JSON.stringify(workspaceEntries) !== JSON.stringify(publicPackagePaths)) {
  throw new Error(
    `pnpm workspace must contain only the approved public package graph: ${publicPackagePaths.join(', ')}`,
  );
}

const rootManifest = JSON.parse(await readFile('package.json', 'utf8'));
if (rootManifest.workspaces) {
  throw new Error('pnpm-workspace.yaml, not package.json, must own workspace membership');
}
if (!rootManifest.devDependencies?.['@playwright/test']) {
  throw new Error('Real-browser validation tooling must be repository-owned');
}

const webProject = JSON.parse(await readFile('packages/web/project.json', 'utf8'));
const webLintCommands = webProject.targets?.lint?.options?.commands ?? [];
if (
  !Array.isArray(webLintCommands) ||
  !webLintCommands.some((command) => command.includes('eslint ')) ||
  !webLintCommands.some(
    (command) => command.includes('stylelint ') && command.includes('packages/web/src/**/*.css')
      && command.includes('product/components/**/web/**/*.css'),
  )
) {
  throw new Error('@vyrnforge/web lint must run both ESLint and Stylelint over canonical Web CSS');
}

const coreTsconfig = JSON.parse(await readFile('packages/core/tsconfig.json', 'utf8'));
if (JSON.stringify(coreTsconfig.compilerOptions?.lib) !== JSON.stringify(['ES2022'])) {
  throw new Error('@vyrnforge/core must compile without DOM libraries');
}

const expectedLayerOrder =
  '@layer vyrnforge.reset, vyrnforge.tokens, vyrnforge.themes, vyrnforge.foundation, vyrnforge.components;';
const webCss = (await readFile('packages/web/src/styles.css', 'utf8')).trim();
if (!webCss.startsWith(expectedLayerOrder)) {
  throw new Error('@vyrnforge/web must own the canonical documented cascade-layer order');
}

const graph = discoverProductGraph();
for (const port of frameworkPortNames) {
  for (const file of await projectedSourceFiles(process.cwd(), port, graph)) {
    assertFrameworkSource(file, /\.(?:[cm]?[jt]sx?)$/.test(file) ? await readFile(file, 'utf8') : '');
  }
}

for (const name of publicPackageNames) {
  const manifest = JSON.parse(await readFile(`packages/${name}/package.json`, 'utf8'));
  if (
    manifest.dependencies?.['@playwright/test'] ||
    manifest.peerDependencies?.['@playwright/test']
  ) {
    throw new Error(`${manifest.name} must not depend on repository-only browser tooling`);
  }
  if (name === 'react') {
    const approved = ['./dist/browser.js', './dist/components/*/browser.js'];
    if (JSON.stringify(manifest.sideEffects) !== JSON.stringify(approved)) {
      throw new Error('@vyrnforge/react may preserve only generated browser CSS wrappers as side effects');
    }
  } else if (name !== 'web' && manifest.sideEffects !== false) {
    throw new Error(`${manifest.name} must remain side-effect-free by default`);
  }
}

const iconsManifest = JSON.parse(await readFile('packages/icons/package.json', 'utf8'));
if (iconsManifest.dependencies?.['@vyrnforge/web'] !== 'workspace:*') {
  throw new Error(
    '@vyrnforge/icons must depend on the shared Web Icon contract through the workspace protocol',
  );
}
for (const port of frameworkPortNames) {
  const manifest = JSON.parse(await readFile(`packages/${port}/package.json`, 'utf8'));
  if (
    manifest.dependencies?.['@vyrnforge/icons'] ||
    manifest.peerDependencies?.['@vyrnforge/icons']
  ) {
    throw new Error(`${manifest.name} must not depend on the optional official icon catalog`);
  }
}

process.stdout.write('architecture rules: ok\n');
