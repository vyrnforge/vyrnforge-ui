// An independent leaf may omit unchanged planner regression and package-wide
// compiler/API evidence only with Git proof and audited current project inputs.
const testedOwners = new Set(['react', 'vue', 'angular', 'web']);

export function selectIndependentLeafProfile({ paths, modifiedPaths, packageTestFiles, repositoryWide, mode, readJson, fileExists }) {
  if (!['pr', 'merge-group', 'main'].includes(mode) || repositoryWide || !Array.isArray(modifiedPaths) || !paths.length) return null;
  const modified = new Set(modifiedPaths);
  if (!paths.every(file => modified.has(file) && fileExists(file))) return null;
  if (paths.length === 1 && paths[0] === 'README.md') return { kind: 'repository-markdown', buildProjects: [] };
  if (!packageTestFiles || typeof packageTestFiles !== 'object' || Array.isArray(packageTestFiles)) return null;
  const entries = Object.entries(packageTestFiles);
  if (!entries.length || entries.some(([owner, files]) => !testedOwners.has(owner) || !Array.isArray(files) || !files.length ||
    files.some(file => typeof file !== 'string' || !file.startsWith('packages/' + owner + '/test/') || !file.endsWith('.test.mjs')))) return null;
  const leaves = entries.flatMap(([, files]) => files);
  if (new Set(leaves).size !== leaves.length || leaves.length !== paths.length || !paths.every(file => leaves.includes(file))) return null;
  try {
    const base = readJson('tsconfig.base.json');
    const nx = readJson('nx.json');
    if (base.extends || base.compilerOptions?.allowJs || base.compilerOptions?.checkJs ||
      JSON.stringify(nx.targetDefaults?.test?.dependsOn) !== '["build"]' ||
      JSON.stringify(nx.targetDefaults?.build?.dependsOn) !== '["^build"]') return null;
    const buildProjects = new Set();
    for (const [owner] of entries) {
      const project = readJson('packages/' + owner + '/project.json');
      const compiler = readJson('packages/' + owner + '/tsconfig.test.json');
      const expectedTypecheck = 'node tooling/product/typecheck-projected-package.mjs ' + owner +
        ' && pnpm exec tsc -p packages/' + owner + '/tsconfig.test.json && node tooling/verify/api-reports.mjs --packages ' + owner;
      if (compiler.extends !== '../../tsconfig.base.json' || compiler.compilerOptions?.allowJs || compiler.compilerOptions?.checkJs ||
        compiler.files || compiler.references || JSON.stringify(compiler.include) !== '["test/**/*.types.ts"]' ||
        project.name !== '@vyrnforge/' + owner || project.targets?.typecheck?.options?.command !== expectedTypecheck ||
        project.targets?.build?.options?.command !== 'node tooling/product/build-projected-package.mjs ' + owner ||
        project.targets?.test?.executor !== 'nx:run-commands' ||
        project.targets?.test?.options?.command !== 'pnpm exec vitest run --project ' + owner ||
        !Array.isArray(project.targets.test.dependsOn) || !project.targets.test.dependsOn.includes('build')) return null;
      buildProjects.add(project.name);
      for (const dep of project.targets.test.dependsOn) {
        if (dep === 'build') continue;
        if (!dep || typeof dep !== 'object' || Object.keys(dep).sort().join(',') !== 'projects,target' ||
          dep.target !== 'build' || JSON.stringify(dep.projects) !== '["@vyrnforge/icons"]') return null;
        const icons = readJson('packages/icons/project.json');
        if (icons.name !== '@vyrnforge/icons' || icons.targets?.build?.options?.command !== 'node tooling/product/build-projected-package.mjs icons') return null;
        buildProjects.add(icons.name);
      }
    }
    return { kind: 'package-js', buildProjects: [...buildProjects].sort() };
  } catch { return null; }
}

// Pure component unit witnesses execute source modules, not projected packages.
// This bounded check derives ownership from the Product Graph; it is not a
// separate component registry or a general JavaScript dependency parser.
export function selectProductUnitLeafProfile({ paths, modifiedPaths, mode, ownerRoot, fileExists, readJson, readText }) {
  if (!['pr', 'merge-group', 'main'].includes(mode) || !Array.isArray(modifiedPaths) || !paths.length) return null;
  const modified = new Set(modifiedPaths);
  if (new Set(paths).size !== paths.length || !paths.every(file => modified.has(file) && fileExists(file))) return null;
  try {
    const project = readJson('product/project.json');
    const compiler = readJson('product/tsconfig.conformance.json');
    const base = readJson('tsconfig.base.json');
    const nx = readJson('nx.json');
    const vitest = readText('vitest.config.mjs');
    if (project.name !== 'product-conformance' || project.targets?.build ||
        project.targets?.test?.executor !== 'nx:run-commands' ||
        project.targets?.test?.options?.command !== 'pnpm exec vitest run --project product' ||
        project.targets.test.dependsOn ||
        project.targets?.lint?.options?.command !== 'pnpm exec eslint product --max-warnings=0' ||
        project.targets?.typecheck?.options?.command !== 'pnpm exec tsc -p product/tsconfig.conformance.json' ||
        compiler.extends !== '../tsconfig.base.json' || compiler.compilerOptions?.allowJs || compiler.compilerOptions?.checkJs ||
        compiler.files || compiler.references || JSON.stringify(compiler.include) !== '["components/**/test/conformance/public-api.types.ts"]' ||
        base.extends || base.compilerOptions?.allowJs || base.compilerOptions?.checkJs ||
        JSON.stringify(nx.targetDefaults?.test?.dependsOn) !== '["build"]' ||
        !vitest.includes("name: 'product',\n          environment: 'node',\n          include: [\n            'product/_test-support/**/*.test.mjs',\n            'product/capabilities/**/test/**/*.test.mjs',\n            'product/components/**/test/unit/**/*.test.mjs',\n          ],\n          exclude: ['product/*/test/browser/**'],\n          testTimeout: 30_000,")) return null;
    for (const file of paths) {
      const root = ownerRoot(file);
      if (!root || !root.startsWith('product/components/') || !root.endsWith('/') ||
          !file.startsWith(root) || !/^test\/unit\/[\w.-]+\.test\.mjs$/.test(file.slice(root.length))) return null;
      const source = readText(file);
      const imports = [...source.matchAll(/^import[ \t]+[^;\r\n]+?[ \t]+from[ \t]+['"]([^'"]+)['"];[ \t]*$/gm)];
      // Reject dynamic imports, other import forms and require calls rather
      // than guessing an unproven dependency closure.
      const remainder = source.replace(/^import[ \t]+[^;\r\n]+?[ \t]+from[ \t]+['"]([^'"]+)['"];[ \t]*$/gm, '');
      if (/\b(?:import|require|createRequire)\b/.test(remainder)) return null;
      let sourceModule = false;
      for (const [, specifier] of imports) {
        if (specifier === 'node:assert/strict' || specifier === 'vitest') continue;
        const shared = /^\.\.\/\.\.\/shared\/([\w-]+\.ts)$/.exec(specifier);
        if (!shared) return null;
        const dependency = root + 'shared/' + shared[1];
        if (!fileExists(dependency) || /\b(?:import|require|createRequire)\b|\bexport\b[^;\n]*\bfrom\b/.test(readText(dependency))) return null;
        sourceModule = true;
      }
      if (!sourceModule) return null;
    }
    return { kind: 'product-unit', buildProjects: [], testFiles: [...paths].sort() };
  } catch { return null; }
}
