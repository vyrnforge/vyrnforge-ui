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
