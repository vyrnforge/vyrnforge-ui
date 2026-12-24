import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { inside } from './repository.mjs';
import { graph } from './graph.mjs';
import { browserPortNames } from './policy.mjs';
import { browserSpecPort } from './testing/browser-spec-scope.mjs';
import { lightweightMarkdown, iconArtworkOnly, requiresPackedConsumer, requiresDependencyAudit } from './admission/policy.mjs';
import { validationStages } from './admission/execution.mjs';

const targets = 'lint,typecheck,test,build';
const nx = projects => ['exec', 'nx', 'run-many', '-t', targets, ...(projects.length ? ['--projects=' + projects.join(',')] : [])];

/** A conservative command plan, not a merge admission system. */
export function plan(repository, changed = [], { admission = false, model = graph(repository), readBase } = {}) {
  if (!Array.isArray(changed) || changed.some(file => typeof file !== 'string')) throw new Error('Changed files must be a JSON string array');
  const paths = [...new Set(changed)].sort();
  const artwork = admission && model.complete && paths.every(file => model.ownerOf(file)?.id === 'catalog:system-icons' && model.ownerOf(file).surfaces.some(surface => surface.package === 'icons' && surface.published)) && iconArtworkOnly(repository.root, paths, readBase);
  const seeds = new Set();
  let full = !paths.length || !model.complete;
  const reasons = [];
  if (model.issues.length) reasons.push('Architectural violations require resolution');
  if (model.unresolved.length) reasons.push('Unresolved source graph: full validation required');
  const markdown = [];
  const appProjects = new Set();
  const owners = [];
  let packageInput = false;
  let surfaceOnly = true;
  for (const file of paths) {
    const absolute = inside(repository.root, file);
    if (!existsSync(absolute) || !lstatSync(absolute).isFile()) {
      full = true; reasons.push('Removed or unknown path: ' + file);
      const previousOwner = model.ownerOf(file);
      if (previousOwner) owners.push({ id: previousOwner.id, port: previousOwner.surfaces.find(surface => file.startsWith(surface.path + '/'))?.package });
      continue;
    }
    const app = repository.apps.find(item => file.startsWith(item.path + '/'));
    if (/\.md$/i.test(file)) {
      surfaceOnly = false;
      markdown.push(file);
      // Documentation changes may alter docs application output.
      if (file.startsWith('product/') || file.startsWith('documentation/') || app) {
        for (const item of repository.apps) appProjects.add(item.project);
      } else if (admission && !lightweightMarkdown(file)) {
        full = true; reasons.push('Non-allowlisted Markdown may define policy: ' + file);
      }
      continue;
    }
    if (app) {
      surfaceOnly = false;
      appProjects.add(app.project);
      if (file.endsWith('/package.json') || file.endsWith('/project.json')) full = true;
      continue;
    }
    const pkg = repository.packages.find(item => file.startsWith(item.path + '/'));
    const unit = model.ownerOf(file);
    if (pkg) {
      seeds.add(pkg.id);
      packageInput = true;
      surfaceOnly = false;
      // Contract, lock and project definition changes may affect build tools
      // and the global dependency graph, including tasks outside the port.
      if (file === pkg.path + '/package.json' || file === pkg.path + '/project.json') full = true;
    } else if (!unit && repository.units.some(member => member.family && file.startsWith(member.family.path + '/'))) {
      surfaceOnly = false;
      for (const member of repository.units.filter(member => member.family && file.startsWith(member.family.path + '/'))) {
        owners.push({ id: member.id });
        for (const surface of model.affectedSurfaces(member.id)) seeds.add(surface);
      }
      for (const app of repository.apps) appProjects.add(app.project);
    } else if (unit) {
      // Product metadata, shared code, tests and unknown unit paths fan out
      // across every implemented surface and dependent product unit.
      const ownerSurface = unit.surfaces.find(surface => file.startsWith(surface.path + '/'));
      // Only published implementation files in a leaf framework qualify.
      // Contracts, shared/native surfaces, tests, metadata, assets, missing
      // paths and application content retain the wider plan.
      if (!ownerSurface?.published || !['react','angular','vue','elements'].includes(ownerSurface.package)
          || !/^product\/components\//.test(file) || !/\.(?:ts|tsx|vue)$/.test(file)
          || /(?:^|\/)(?:test|tests|__tests__|docs|examples)\//.test(file)
          || /\.(?:test|spec|d)\.tsx?$/.test(file)) surfaceOnly = false;
      if (file.startsWith(unit.path + '/studio/') || file.startsWith(unit.path + '/examples/') || file.startsWith(unit.path + '/docs/')) {
        for (const app of repository.apps) appProjects.add(app.project);
      }
      // An exact surface change can preserve port scope; metadata, contracts,
      // shared owner evidence and generated inputs fan out across all surfaces.
      owners.push({ id: unit.id, port: ownerSurface?.package });
      const surfaces = model.affectedSurfaces(unit.id, ownerSurface?.package);
      if (!surfaces.length) full = true;
      for (const surface of surfaces) seeds.add(surface);
    } else {
      full = true; reasons.push('Repository-wide or unclassified input: ' + file);
    }
  }
  const commands = [];
  const audit = admission && paths.some(file => {
    if (!/(?:^|\/)package\.json$/.test(file)) return requiresDependencyAudit(file);
    const absolute = inside(repository.root, file);
    return requiresDependencyAudit(file, {
      before: readBase?.(file),
      after: existsSync(absolute) && lstatSync(absolute).isFile() ? readFileSync(absolute, 'utf8') : undefined,
    });
  });
  const packed = admission && (audit || paths.some(requiresPackedConsumer));
  if (packed) { full = true; reasons.push('Public package/ownership or packaging input requires packed consumer evidence'); }
  const exactBrowserScope = !full && paths.length > 0 && paths.every(file =>
    /\/test\/browser\/tests\/.+\.spec\.mjs$/.test(file) && model.ownerOf(file)
  );
  let browserSpecFiles = exactBrowserScope ? Object.fromEntries(browserPortNames.flatMap(port => {
    const files = paths.filter(file =>
      model.ownerOf(file).surfaces.some(surface => surface.package === port && surface.published)
      && (!browserSpecPort(file) || browserSpecPort(file) === port)
    );
    return files.length ? [[port, files]] : [];
  })) : null;
  // Admission targets owner-local browser evidence, not every published
  // component in every browser. Full assurance keeps the complete matrix.
  if (admission && !artwork && !exactBrowserScope && owners.length) {
    const ids = new Set(owners.flatMap(({id, port}) => [id, ...model.dependentsOf(id,{port,transitive:true})]));
    const ports = new Set(owners.flatMap(({id,port}) => model.affectedSurfaces(id,port)));
    browserSpecFiles = Object.fromEntries(browserPortNames.filter(port => ports.has(port)).flatMap(port => {
      const files = repository.units.filter(unit => ids.has(unit.id) &&
        unit.surfaces.some(surface => surface.package === port && surface.published))
        .flatMap(unit => unit.tests.filter(file => /\/test\/browser\/tests\/.+\.spec\.mjs$/.test(file) &&
          (!browserSpecPort(file) || browserSpecPort(file) === port)));
      return files.length ? [[port, files]] : [];
    }));
  }
  if (markdown.length) commands.push(['exec', 'prettier', '--check', '--', ...markdown]);
  const affected = artwork ? ['icons'] : full ? repository.packages.map(pkg => pkg.id) : model.affectedPackages([...seeds]);
  // A single affected framework package with unchanged metadata is the routine
  // admission lane. The app is validated separately on main/scheduled/release.
  // All affected package tasks and scoped browser witnesses still gate the PR.
  const routine = admission && !full && surfaceOnly && owners.length > 0 &&
    affected.length === 1 && appProjects.size === 0 &&
    owners.every(({port}) => port === affected[0]);
  if (admission) {
    // Lint the authored owner source, not just its package shell. Vue SFCs
    // remain covered by the native Vue compiler and owner evidence.
    const authored = paths.filter(file => /^product\/components\/.*\/(?:react|angular|vue|elements|web|core)\/.*\.(?:ts|tsx)$/.test(file) && existsSync(inside(repository.root, file)));
    if (authored.length) commands.push(['exec','eslint','--config','tooling/admission/eslint.owner.config.mjs','--max-warnings=0','--',...authored]);
  }
  if (routine) reasons.push('Leaf implementation admission: docs compatibility deferred to main and full assurance');
  if (full) commands.push(nx([]));
  else {
    // Without an authoritative app import graph, validate all apps for any
    // affected library package instead of silently assuming independence.
    for (const item of repository.apps) {
      if (!routine && !artwork && affected.some(id => !item.uses || item.uses.includes(id))) appProjects.add(item.project);
    }
    const projects = [...affected.map(id => model.packages.get(id).project), ...appProjects];
    if (routine && affected[0] === 'elements' && model.packages.has('icons')) {
      // Shared browser fixture modules can read the optional icon catalog.
      // Elements does not have a package test target that builds it for us.
      commands.push(['exec','nx','run',model.packages.get('icons').project + ':build']);
    }
    if (projects.length) commands.push(nx(projects));
  }
  // Owner-local and shared test-support suites are not Nx package projects.
  // Run them after the native builds, not just the package-local Vitest suites.
  if ((full || affected.length || appProjects.size) && existsSync(inside(repository.root, 'vitest.config.mjs'))) {
    if (artwork) {
      // The native icons test target executes the catalog contract. Shared
      // renderer and token inputs are unchanged in a proven literal-only edit.
    } else if (routine) {
      // Preserve all product-level invariants, without rerunning tests of the
      // repository's unchanged browser-fixture infrastructure.
      commands.push(['exec','vitest','run','--project','product']);
    } else commands.push(['run', 'test:shared']);
  }
  if (admission && (full || affected.length)) {
    if (full) commands.push(['run','verify:packages']);
    else for (const id of affected) commands.push(['exec','node','tooling/cli.mjs','verify-exports','--package',id]);
  }
  if (packed) commands.push(['run','test:consumer']);
  const browserFallbackPorts = [];
  // Browser evidence uses the selected admission or complete local policy.
  if (['playwright.config.mjs','playwright.config.ts','playwright.config.js','playwright.config.cjs','playwright.config.mts'].some(file => existsSync(inside(repository.root, file)))) {
    const ports = browserPortNames.filter(port => affected.includes(port));
    if (admission && !artwork && (full || packageInput || browserSpecFiles === null)) {
      // Repository-wide and package-level edits use one cross-port smoke owner.
      // Release and scheduled workflows exercise all owners and engines.
      const smoke = Object.fromEntries(ports.flatMap(port => {
        const button = repository.units.find(unit => unit.id === (port === 'elements' ? 'component:tabs' : 'component:button'));
        const files = button?.surfaces.some(surface => surface.package === port && surface.published)
          ? button.tests.filter(file => /\/test\/browser\/tests\/.+\.spec\.mjs$/.test(file) &&
            (!browserSpecPort(file) || browserSpecPort(file) === port)) : [];
        return files.length ? [[port, files]] : [];
      }));
      browserSpecFiles = Object.fromEntries(ports.flatMap(port => {
        const files = [...new Set([...(browserSpecFiles?.[port] ?? []), ...(smoke[port] ?? [])])];
        return files.length ? [[port, files]] : [];
      }));
    }
    if (artwork) browserSpecFiles = {};
    if (browserSpecFiles === null) {
      if (ports.length) commands.push(['exec', 'node', 'tooling/testing/run-browser-matrix.mjs', '--chromium', ...ports]);
    } else {
      for (const port of ports) {
        const files = browserSpecFiles[port] ?? [];
        const missingWitness = !exactBrowserScope && owners.some(({id,port: changedPort}) => {
          const unit = model.units.get(id);
          return (!changedPort || changedPort === port) && unit?.surfaces.some(surface => surface.published && surface.package === port) &&
            !files.some(file => file.startsWith(unit.path + '/test/browser/tests/'));
        });
        if (!files.length || missingWitness) {
          if (!artwork && (!exactBrowserScope || files.length)) {
            browserFallbackPorts.push(port);
            commands.push(['exec','node','tooling/testing/run-browser-matrix.mjs','--chromium',port]);
          }
          continue;
        }
        commands.push(['exec', 'node', 'tooling/testing/run-browser-matrix.mjs', '--chromium', port, ...files.flatMap(file => ['--spec', file])]);
      }
    }
    if ((full || appProjects.has('docs')) && existsSync(inside(repository.root, 'apps/docs/run-browser.mjs'))) {
      if (admission) {
        const direct = paths.filter(file => /^apps\/docs\/test\/browser\/.+\.spec\.mjs$/.test(file) &&
          existsSync(inside(repository.root,file)));
        const smoke = ['admission-smoke', ...(full || paths.some(file => file.startsWith('apps/docs/')) ? ['component-insights','public-insights'] : [])]
          .map(name => 'apps/docs/test/browser/' + name + '.spec.mjs')
          .filter(file => existsSync(inside(repository.root,file)));
        const selected = [...new Set([...smoke,...direct])];
        if (selected.length) commands.push(['exec','node','apps/docs/run-browser.mjs','chromium', ...selected]);
        else commands.push(['exec','node','apps/docs/run-browser.mjs','chromium']);
      } else commands.push(['exec', 'node', 'apps/docs/run-browser.mjs', 'chromium']);
    }
  }

  const mode = full ? 'full' : affected.length || appProjects.size ? 'affected-projects' : 'markdown';
  const lane = admission && mode === 'markdown' ? 'lightweight' : artwork ? 'targeted' : routine && !browserFallbackPorts.length ? 'targeted' : 'extended';
  if (artwork) reasons.push('Existing literal-only icon artwork: native catalog and export evidence; manual visual acceptance still applies');
  if (browserFallbackPorts.length) reasons.push('No exact browser witness for: ' + browserFallbackPorts.join(', ') + '; running complete affected port');
  const baseline = lane === 'extended' ? [['run','verify:tokens'], ['run','test:tooling']] : [];
  if (audit) baseline.unshift(['audit','--audit-level','high']);
  const stages = validationStages(commands, baseline, { parallel: admission });
  return { admission, routine, lane, mode, artwork, packed, audit, changed: paths, affectedPackages: affected,
    affectedApps: full ? repository.apps.map(app => app.project) : [...appProjects].sort(),
    graphComplete: model.complete, issues: model.issues, unresolved: model.unresolved,
    browserSpecFiles, browserFallbackPorts, reasons, commands, baseline, stages };

}
