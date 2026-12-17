import { existsSync, lstatSync } from 'node:fs';
import { inside } from './repository.mjs';
import { graph } from './graph.mjs';
import { browserPortNames } from './policy.mjs';
import { browserSpecPort } from './testing/browser-spec-scope.mjs';

const targets = 'lint,typecheck,test,build';
const nx = projects => ['exec', 'nx', 'run-many', '-t', targets, ...(projects.length ? ['--projects=' + projects.join(',')] : [])];

/** A conservative command plan, not a merge admission system. */
export function plan(repository, changed = []) {
  if (!Array.isArray(changed) || changed.some(file => typeof file !== 'string')) throw new Error('Changed files must be a JSON string array');
  const model = graph(repository);
  const paths = [...new Set(changed)].sort();
  const seeds = new Set();
  let full = !paths.length || !model.complete;
  const reasons = [];
  if (model.issues.length) reasons.push('Architectural violations require resolution');
  if (model.unresolved.length) reasons.push('Unresolved source graph: full validation required');
  const markdown = [];
  const appProjects = new Set();
  for (const file of paths) {
    const absolute = inside(repository.root, file);
    if (!existsSync(absolute) || !lstatSync(absolute).isFile()) {
      full = true; reasons.push('Removed or unknown path: ' + file); continue;
    }
    const app = repository.apps.find(item => file.startsWith(item.path + '/'));
    if (/\.md$/i.test(file)) {
      markdown.push(file);
      // Documentation changes may alter docs application output.
      if (file.startsWith('product/') || file.startsWith('documentation/') || app) {
        for (const item of repository.apps) appProjects.add(item.project);
      }
      continue;
    }
    if (app) {
      appProjects.add(app.project);
      if (file.endsWith('/package.json') || file.endsWith('/project.json')) full = true;
      continue;
    }
    const pkg = repository.packages.find(item => file.startsWith(item.path + '/'));
    const unit = model.ownerOf(file);
    if (pkg) {
      seeds.add(pkg.id);
      // Contract, lock and project definition changes may affect build tools
      // and the global dependency graph, including tasks outside the port.
      if (file === pkg.path + '/package.json' || file === pkg.path + '/project.json') full = true;
    } else if (unit) {
      // Product metadata, shared code, tests and unknown unit paths fan out
      // across every implemented surface and dependent product unit.
      const ownerSurface = unit.surfaces.find(surface => file.startsWith(surface.path + '/'));
      if (file.startsWith(unit.path + '/examples/') || file.startsWith(unit.path + '/docs/')) {
        for (const app of repository.apps) appProjects.add(app.project);
      }
      // An exact surface change can preserve port scope; metadata, contracts,
      // shared owner evidence and generated inputs fan out across all surfaces.
      const surfaces = model.affectedSurfaces(unit.id, ownerSurface?.package);
      if (!surfaces.length) full = true;
      for (const surface of surfaces) seeds.add(surface);
    } else {
      full = true; reasons.push('Repository-wide or unclassified input: ' + file);
    }
  }
  const commands = [];
  const exactBrowserScope = !full && paths.length > 0 && paths.every(file =>
    /\/test\/browser\/tests\/.+\.spec\.mjs$/.test(file) && model.ownerOf(file)
  );
  const browserSpecFiles = exactBrowserScope ? Object.fromEntries(browserPortNames.flatMap(port => {
    const files = paths.filter(file =>
      model.ownerOf(file).surfaces.some(surface => surface.package === port && surface.published)
      && (!browserSpecPort(file) || browserSpecPort(file) === port)
    );
    return files.length ? [[port, files]] : [];
  })) : null;
  if (markdown.length) commands.push(['exec', 'prettier', '--check', '--', ...markdown]);
  const affected = full ? repository.packages.map(pkg => pkg.id) : model.affectedPackages([...seeds]);
  if (full) commands.push(nx([]));
  else {
    // Without an authoritative app import graph, validate all apps for any
    // affected library package instead of silently assuming independence.
    for (const item of repository.apps) {
      if (affected.some(id => !item.uses || item.uses.includes(id))) appProjects.add(item.project);
    }
    const projects = [...affected.map(id => model.packages.get(id).project), ...appProjects];
    if (projects.length) commands.push(nx(projects));
  }
  // Owner-local and shared test-support suites are not Nx package projects.
  // Run them after the native builds, not just the package-local Vitest suites.
  if ((full || affected.length || appProjects.size) && existsSync(inside(repository.root, 'vitest.config.mjs'))) {
    commands.push(['run', 'test:shared']);
  }
  // Browser suite is intentionally not narrowed below real runtime scope.
  if (['playwright.config.mjs','playwright.config.ts','playwright.config.js','playwright.config.cjs','playwright.config.mts'].some(file => existsSync(inside(repository.root, file)))) {
    const ports = browserPortNames.filter(port => affected.includes(port));
    if (browserSpecFiles === null) {
      if (ports.length) commands.push(['exec', 'node', 'tooling/testing/run-browser-matrix.mjs', '--chromium', ...ports]);
    } else {
      for (const [port, files] of Object.entries(browserSpecFiles)) {
        commands.push(['exec', 'node', 'tooling/testing/run-browser-matrix.mjs', '--chromium', port, ...files.flatMap(file => ['--spec', file])]);
      }
    }
    if ((full || appProjects.has('docs')) && existsSync(inside(repository.root, 'apps/docs/run-browser.mjs'))) {
      commands.push(['exec', 'node', 'apps/docs/run-browser.mjs', 'chromium']);
    }
  }
  return { mode: full ? 'full' : affected.length || appProjects.size ? 'affected-projects' : 'markdown', changed: paths, affectedPackages: affected, affectedApps: full ? repository.apps.map(app => app.project) : [...appProjects].sort(), graphComplete: model.complete, issues: model.issues, unresolved: model.unresolved, browserSpecFiles, reasons, commands };
}
