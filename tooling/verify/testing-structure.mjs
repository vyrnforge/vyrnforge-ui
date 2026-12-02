import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { assertProductPreparation } from '../testing/discover-product-units.mjs';
import { loadBrowserFixtureModule, validateBrowserFixtureModule } from '../testing/browser-fixtures.mjs';
import { createSemanticImpact } from '../impact/plan.mjs';
import { frameworkPortNames, publicPackageNames } from '../package-model.mjs';
import { impactProductView } from '../product/product-graph-view.mjs';
import { componentForOwnedPath, componentPorts } from '../impact/helpers.mjs';
import { browserSpecPort } from '../testing/browser-spec-scope.mjs';

for (const file of ['tooling/testing/README.md', 'tooling/impact/README.md', 'tooling/impact/plan.mjs', 'tooling/README.md']) await access(file);

// The full check runs tooling Vitest once through Nx; guard suites that the
// previous standalone verify:* commands also required to be non-empty.
for (const owner of ['product', 'impact', 'validation', 'release']) {
  const entries = await readdir(path.join('tooling', owner), { withFileTypes: true });
  if (!entries.some((entry) => entry.isFile() && entry.name.endsWith('.test.mjs'))) {
    throw new Error(`repository-tooling tests missing for ${owner}; full check must not silently omit this verification owner`);
  }
}
// A package test target is a declaration of actual package-owned executable evidence.
// Pure capability tests and browser evidence belong to their respective owners.
for (const name of publicPackageNames) {
  const project = JSON.parse(await readFile(`packages/${name}/project.json`, 'utf8'));
  const entries = await readdir(`packages/${name}/test`, { recursive: true, withFileTypes: true })
    .catch((error) => { if (error.code === 'ENOENT') return []; throw error; });
  const hasTests = entries.some((entry) => entry.isFile() && entry.name.endsWith('.test.mjs'));
  const testTarget = project.targets?.test;
  if (Boolean(testTarget) !== hasTests) {
    throw new Error(`Package ${name} must declare a test target exactly when it owns executable Vitest tests`);
  }
  if (testTarget && testTarget.options?.command !== `pnpm exec vitest run --project ${name}`) {
    throw new Error(`Package ${name} must run its nonempty Vitest project without bypasses`);
  }
}
const toolingProject = JSON.parse(await readFile('tooling/project.json', 'utf8'));
if (!toolingProject.targets?.test?.options?.command?.includes('vitest run --project repository-tooling')) {
  throw new Error('repository-tooling:test must run the shared Vitest tooling project through Nx');
}

// Cross-port public-api.types.ts files are product-owned type evidence. Their
// existence or ESLint coverage alone must not be mistaken for a TypeScript pass.
const conformanceProject = JSON.parse(await readFile('product/project.json', 'utf8'));
const conformanceTarget = conformanceProject.targets?.typecheck;
if (conformanceTarget?.options?.command !== 'pnpm exec tsc -p product/tsconfig.conformance.json') {
  throw new Error('product-conformance:typecheck must compile the cross-port API conformance files');
}
const builtConformanceDependencies = new Set((conformanceTarget.dependsOn ?? [])
  .filter((dependency) => dependency.target === 'build')
  .flatMap((dependency) => dependency.projects ?? []));
for (const port of [...frameworkPortNames, 'icons']) {
  if (!builtConformanceDependencies.has(`@vyrnforge/${port}`)) {
    throw new Error(`product conformance typecheck must build its public ${port} dependency first`);
  }
}
const conformanceConfig = JSON.parse(await readFile('product/tsconfig.conformance.json', 'utf8'));
if (conformanceConfig.compilerOptions?.noEmit !== true ||
    conformanceConfig.compilerOptions?.module !== 'ESNext' ||
    conformanceConfig.compilerOptions?.moduleResolution !== 'Bundler' ||
    conformanceConfig.compilerOptions?.moduleDetection !== 'force' ||
    !conformanceConfig.include?.includes('components/**/test/conformance/public-api.types.ts')) {
  throw new Error('cross-port conformance must typecheck all component-owned public API type assertions');
}

const browserOwnership = impactProductView();
const impact = createSemanticImpact(['nx.json', 'tooling/verify/package-artifacts.mjs'], { discovery: browserOwnership });
if (impact.orchestration !== 'nx') throw new Error('Nx must remain the only task orchestrator');
if (!impact.repositoryWide || !impact.semanticEvidence.includes('package-artifacts') || !impact.semanticEvidence.includes('browser')) {
  throw new Error('semantic impact classification must retain repository-wide package and browser evidence');
}

async function collectBrowserSpecs(directory, include = (target) => /\.spec\.mjs$/.test(target) && target.includes(`${path.sep}test${path.sep}browser${path.sep}tests${path.sep}`)) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectBrowserSpecs(target, include));
    else if (entry.isFile() && include(target)) files.push(target);
  }
  return files;
}

const legacyAxePatterns = [
  /['"]@axe-core\/playwright['"]/,
  /axeCore\.source/,
  /(?:globalThis|window)\.axe(?:\.|\b)/,
  /page\.addScriptTag\(\{\s*content:\s*axeCore/,
];
const productBrowserSpecs = await collectBrowserSpecs('product');
for (const file of productBrowserSpecs) {
  const relative = file.split(path.sep).join('/');
  const port = browserSpecPort(relative);
  if (!port) continue;
  const owned = componentForOwnedPath(browserOwnership, relative);
  if (owned?.area !== 'product' || !componentPorts(owned.component).includes(port)) {
    throw new Error(`Port-qualified browser spec has no supported browser owner for ${port}: ${relative}`);
  }
}
const legacyAxeFiles = [];
for (const file of [
  ...productBrowserSpecs,
  ...await collectBrowserSpecs('product/_test-support', (file) => file.endsWith('.mjs')),
  ...await collectBrowserSpecs('apps/docs/test/browser', (file) => file.endsWith('.mjs')),
]) {
  const source = await readFile(file, 'utf8');
  if (legacyAxePatterns.some((pattern) => pattern.test(source))) legacyAxeFiles.push(file.split(path.sep).join('/'));
}
if (legacyAxeFiles.length) {
  throw new Error(`noncanonical direct axe usage remains in browser evidence:\n${legacyAxeFiles.map((file) => `- ${file}`).join('\n')}\nUse expectNoAxeViolations from tooling/testing/accessibility.mjs instead.`);
}

const discovery = assertProductPreparation();
const invalidFixtureSources = [];
for (const component of discovery.components) {
  const fixturePath = path.resolve(component.browser.fixture);
  const source = await readFile(fixturePath, 'utf8');
  if (/process\.argv\s*\[\s*2\s*\]/.test(source) || /(?:node:)?child_process/.test(source)) {
    invalidFixtureSources.push(component.browser.fixture);
    continue;
  }
  const fixtureModule = await loadBrowserFixtureModule(fixturePath);
  validateBrowserFixtureModule({
    fixturePath: component.browser.fixture,
    fixtureModule,
    component: component.component,
  });
}
if (invalidFixtureSources.length) {
  throw new Error(`browser fixture modules must use the explicit in-process contract without argv or child-process preparation:\n${invalidFixtureSources.map((file) => `- ${file}`).join('\n')}`);
}

process.stdout.write(`testing structure: ${discovery.components.length} product components and ${discovery.ownedUnits.length} reusable scoped units prepared; repository testing infrastructure and Nx-owned impact classification are structurally valid\n`);