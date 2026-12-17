import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { productSpecPath, repositoryFileExists } from '../testing/browser-file-selection.mjs';
import { packageDefinition, publicPackageNames } from '../package-model.mjs';
import { browserSpecPort } from '../testing/browser-spec-scope.mjs';
import { selectProductBrowserSpecFiles } from './browser-spec-selection.mjs';
import { discoverProductGraph } from '../product/discover-product-graph.mjs';
import { impactProductView } from '../product/product-graph-view.mjs';
import {
  broadInfrastructure,
  broadModes,
  broadWorkflowPaths,
  docsPackageDependencies,
  evidenceOrder,
  modes,
  narrowWorkflowEvidence,
  preferredPortOrder,
} from './policy.mjs';
import {
  actualBrowserPorts,
  addBrowserScope,
  addComponent,
  addEvidence,
  addPackageArtifactEvidence,
  addReason,
  broaden,
  componentForOwnedPath,
  componentPorts,
  executionPrerequisites,
  isPackagePublicSurface,
  isRetentionTooling,
  logicalValidationScopes,
  ordered,
  ownedUnitForPath,
  packageFromPath,
  reverseDependents,
  tokenOrThemePath,
} from './helpers.mjs';
import { findBrowserSupportOwners, isolatedSsrProjects } from './test-support.mjs';
import { browserExecution } from './execution-policy.mjs';
import { selectIndependentLeafProfile, selectProductUnitLeafProfile } from './leaf-evidence.mjs';

export function createSemanticImpact(paths, options = {}) {
  const mode = options.mode ?? 'pr';
  if (!modes.has(mode)) throw new Error(`Unsupported impact mode: ${mode}`);
  const discovery = options.discovery ?? impactProductView(discoverProductGraph());
  const state = {
    components: new Set(),
    packages: new Set(),
    ownedUnits: new Set(),
    browserPorts: new Set(),
    browserScopes: new Map(),
    packageArtifactPackages: new Set(),
    evidence: new Set(['architecture']),
    reasons: new Map(),
    unknownPaths: new Set(),
    browserOnlySupportPaths: new Set(),
    ssrOnlyPackages: null,
    typeOnlyProjects: null,
    productUnitProfile: null,
    repositoryWide: false,
  };
  addReason(state.reasons, 'evidence:architecture', 'repository invariants are always part of validation');

  if (options.forceBroad && mode !== 'main') throw new Error('Forced broad recovery requires main mode');
  if (broadModes.has(mode) || options.forceBroad) {
    broaden(state, discovery, options.forceBroad ? 'No trustworthy successful main ancestor; broad recovery is required' : `${mode} is an explicit broad safety-net tier`);
    selectReferencedPatternEvidence(state, discovery, paths);
    return finishImpact(paths, mode, discovery, state, options.modifiedPaths);
  }

  // Only modified, compiler-owned leaf witnesses may bypass runtime evidence.
  // The Git comparison must prove existence on both sides; path-only/local
  // diagnostics cannot authorize this narrow execution.
  if (paths.some(isTypeWitnessPath)) {
    const projects = isolatedTypeProjects(discovery, paths, options.modifiedPaths);
    if (projects) {
      state.typeOnlyProjects = projects;
      if (projects.includes('@vyrnforge/react')) state.packages.add('react');
      for (const project of projects) {
        addReason(state.reasons, 'typecheck:' + project, 'modified independent compiler-owned type witness; runtime evidence is not applicable');
      }
      return finishImpact(paths, mode, discovery, state, options.modifiedPaths);
    }
    broaden(state, discovery, 'new, deleted, mixed or unproven type witness change requires broad assurance');
    return finishImpact(paths, mode, discovery, state, options.modifiedPaths);
  }

  const productUnitProfile = selectProductUnitLeafProfile({
    paths, modifiedPaths: options.modifiedPaths, mode, fileExists: repositoryFileExists,
    ownerRoot: file => {
      const owned = componentForOwnedPath(discovery, file);
      return owned?.area === 'product' ? owned.root : null;
    },
    readJson: file => JSON.parse(readFileSync(new URL('../../' + file, import.meta.url), 'utf8')),
    readText: file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8'),
  });
  if (productUnitProfile) {
    state.productUnitProfile = productUnitProfile;
    for (const file of paths) {
      const owned = componentForOwnedPath(discovery, file);
      state.components.add(owned.component.component);
      addReason(state.reasons, 'component:' + owned.component.component, 'modified independent source-only component unit witness; select exact owning test', file);
    }
    return finishImpact(paths, mode, discovery, state, options.modifiedPaths);
  }

  const ssrOnlyPackages = isolatedSsrProjects(discovery, paths);
  if (ssrOnlyPackages) {
    state.ssrOnlyPackages = ssrOnlyPackages;
    for (const port of ssrOnlyPackages) {
      state.packages.add(port);
      addReason(state.reasons, 'package:' + port, 'proven isolated SSR evidence consumer; execute explicit package and product conformance tests');
    }
    return finishImpact(paths, mode, discovery, state, options.modifiedPaths);
  }

  const isolatedDocsToolingRetirement = paths.length > 0 &&
    paths.every(file => docsToolingTestPattern.test(file)) &&
    paths.some(file => !repositoryFileExists(file));
  for (const filePath of paths) classifyPath(state, discovery, filePath, isolatedDocsToolingRetirement);
  selectReferencedPatternEvidence(state, discovery, paths);
  return finishImpact(paths, mode, discovery, state, options.modifiedPaths);
}

const reactTypeWitness = /^packages\/react\/test\/components\/(?:[\w-]+\/)*api\.types\.ts$/;
const productTypeWitness = /^product\/components\/(?:[\w-]+\/)+test\/conformance\/public-api\.types\.ts$/;
const isTypeWitnessPath = file => reactTypeWitness.test(file) || productTypeWitness.test(file);

function isolatedTypeProjects(discovery, paths, modifiedPaths) {
  if (!modifiedPaths || !paths.length) return null;
  const modified = new Set(modifiedPaths);
  const projects = new Set();
  for (const file of paths) {
    if (!modified.has(file) || !repositoryFileExists(file)) return null;
    if (reactTypeWitness.test(file)) {
      projects.add('@vyrnforge/react');
    } else if (productTypeWitness.test(file)) {
      const owned = componentForOwnedPath(discovery, file);
      if (owned?.area !== 'product' || file !== owned.root + 'test/conformance/public-api.types.ts') return null;
      projects.add('product-conformance');
    } else {
      return null;
    }
  }
  return [...projects].sort();
}

function selectReferencedPatternEvidence(state, discovery, paths) {
  // Pattern browser evidence has its own owner. Components used by the pattern
  // remain fixture dependencies; selecting the pattern must not run every
  // AppShell spec merely because its fixture hosts the representative task.
  const selected = new Map([...state.browserScopes].map(([port, components]) => [port, new Set(components)]));
  const onlyComponentEvidenceChanges = paths.length > 0 && paths.every((filePath) => {
    if (state.browserOnlySupportPaths.has(filePath) || isDocsTest(filePath) || isExistingToolingTest(filePath)) return true;
    const owned = componentForOwnedPath(discovery, filePath);
    return owned?.area === 'product' &&
      /^(?:test\/|changes\/|docs\/|examples\/)/.test(filePath.slice(owned.root.length));
  });
  for (const reference of discovery.patternReferences ?? []) {
    const directPath = paths.find((filePath) =>
      filePath.startsWith(reference.directory) ||
      filePath.startsWith(`product/patterns/${reference.pattern}/test/`) ||
      filePath === reference.evidence.fixture || filePath === reference.evidence.spec ||
      filePath === reference.metadataPath);
    const dependencySelected = !onlyComponentEvidenceChanges && reference.frameworks.some((framework) =>
      (framework.usageClosure ?? framework.usage).some((dependency) =>
        selected.get(dependency.port)?.has(dependency.component)));
    if (state.repositoryWide || directPath || dependencySelected) {
      const pattern = discovery.components.find((candidate) => candidate.component === reference.pattern);
      if (!pattern) throw new Error('Missing referenced pattern owner: ' + reference.pattern);
      addComponent(state, pattern, [reference.evidence.port],
        'referenced pattern browser evidence: ' + reference.id, directPath ?? null);
      if (directPath) addEvidence(state, 'docs', 'referenced pattern example changed', directPath);
    }
  }
}
// Test modules are executable evidence, not reusable runtime inputs. Missing
// files normally retain broad assurance. Isolated docs compiler/tooling test
// retirements recover to the complete tooling project, not product validation.
const toolingTestPattern = /^tooling\/(?:[\w-]+\/)*[\w.-]+\.test\.mjs$/;
const docsToolingTestPattern = /^tooling\/docs\/[\w.-]+\.test\.mjs$/;
const isExistingToolingTest = file => toolingTestPattern.test(file) && repositoryFileExists(file);

function classifyPath(state, discovery, filePath, isolatedDocsToolingRetirement = false) {
  if (toolingTestPattern.test(filePath)) {
    if (!existsSync(filePath)) {
      if (isolatedDocsToolingRetirement) {
        addEvidence(state, 'architecture', 'isolated docs tooling test retirement requires complete tooling evidence', filePath);
      } else {
        broaden(state, discovery, 'deleted or unavailable tooling evidence requires broad assurance', filePath);
      }
    } else {
      addEvidence(state, 'architecture', 'repository-owned tooling test changed', filePath);
    }
    return;
  }
  const browserSupportOwners = findBrowserSupportOwners(discovery, filePath);
  if (browserSupportOwners) {
    state.browserOnlySupportPaths.add(filePath);
    for (const { component, ports } of browserSupportOwners) {
      addComponent(state, component, ports,
        'repository-private browser support used by this component evidence', filePath);
    }
    return;
  }
  // Vitest's declared package-local test files are evidence, not runtime
  // inputs. Helpers/configuration/visual specs retain ordinary classification.
  const testPackage = /^packages\/([^/]+)\/test\/(?:[^/]+\/)*[^/]+\.test\.mjs$/.exec(filePath)?.[1];
  if (testPackage && packageDefinition(testPackage)) {
    state.packages.add(testPackage);
    addReason(state.reasons, `package:${testPackage}`, 'package-local unit/SSR test evidence changed', filePath);
    return;
  }
  let classified = false;

  if (broadInfrastructure.has(filePath) || broadWorkflowPaths.has(filePath)) {
    broaden(state, discovery, 'shared workspace or validation orchestration can affect every validation surface', filePath);
    classified = true;
  } else if (narrowWorkflowEvidence.has(filePath)) {
    addEvidence(state, 'architecture', 'known workflow has explicit narrow ownership', filePath);
    for (const evidence of narrowWorkflowEvidence.get(filePath)) {
      addEvidence(state, evidence, 'known workflow has explicit narrow ownership', filePath);
    }
    classified = true;
  } else if (filePath.startsWith('.github/workflows/')) {
    state.unknownPaths.add(filePath);
    broaden(state, discovery, 'unclassified workflow fails closed to broad validation', filePath);
    classified = true;
  }

  if (filePath.startsWith('tooling/impact/')) {
    broaden(state, discovery, 'semantic-impact infrastructure changes require self-validation and conservative broad evidence', filePath);
    addEvidence(state, 'impact', 'semantic-impact infrastructure changed', filePath);
    classified = true;
  } else if (filePath.startsWith('tooling/product/')) {
    broaden(state, discovery, 'Product Graph infrastructure can change repository-wide ownership and dependency selection', filePath);
    addEvidence(state, 'impact', 'Product Graph infrastructure changed', filePath);
    classified = true;
  } else if (filePath.startsWith('tooling/testing/')) {
    for (const component of discovery.components) {
      for (const port of componentPorts(component)) {
        addBrowserScope(state, port, component.component, 'shared browser/test infrastructure changed', filePath);
      }
    }
    addEvidence(state, 'browser', 'shared browser/test infrastructure changed', filePath);
    classified = true;
  } else if (filePath.startsWith('tooling/release/') || filePath.startsWith('.changeset/')) {
    addEvidence(state, 'release', 'release intent or release tooling changed', filePath);
    if (filePath.startsWith('tooling/release/')) {
      addPackageArtifactEvidence(
        state,
        discovery.packages.map((item) => item.name),
        'release tooling must remain compatible with packed package evidence',
        filePath,
      );
    }
    classified = true;
  } else if (filePath.startsWith('tooling/verify/')) {
    addEvidence(state, 'architecture', 'repository verifier changed', filePath);
    if (/\/(?:api-reports|package-artifacts|package-contracts|package-boundaries|package-scope(?:\.test)?|package-export-targets(?:\.test)?)\.mjs$/.test(filePath)) {
      addPackageArtifactEvidence(
        state,
        discovery.packages.map((item) => item.name),
        'package/public-contract verifier changed',
        filePath,
      );
    }
    classified = true;
  } else if (filePath.startsWith('tooling/validation/')) {
    addEvidence(state, 'architecture', 'validation reporting infrastructure changed', filePath);
    classified = true;
  } else if (filePath.startsWith('tooling/docs/')) {
    addEvidence(state, 'docs', 'Reference documentation tooling changed', filePath);
    classified = true;
  } else if (filePath.startsWith('tooling/build/')) {
    broaden(state, discovery, 'shared build infrastructure can affect repository execution', filePath);
    classified = true;
  } else if (isRetentionTooling(filePath)) {
    addEvidence(state, 'architecture', 'repository retention tooling has narrow maintenance ownership', filePath);
    classified = true;
  } else if (filePath.startsWith('tooling/ci/')) {
    broaden(state, discovery, 'unclassified CI infrastructure fails closed to broad repository execution', filePath);
    classified = true;
  }

  if (tokenOrThemePath(filePath)) {
    state.packages.add('web');
    for (const component of discovery.components.filter((candidate) => candidate.ports.web)) {
      addComponent(
        state,
        component,
        componentPorts(component),
        'shared token/theme styling can affect every Web-backed component',
        filePath,
      );
    }
    addEvidence(state, 'visual', 'shared token/theme styling changed', filePath);
    classified = true;
  }

  const owned = componentForOwnedPath(discovery, filePath);
  if (owned) {
    classifyOwnedComponent(state, filePath, owned);
    classified = true;
  }

  const unit = ownedUnitForPath(discovery, filePath);
  if (unit) {
    state.ownedUnits.add(unit.node);
    for (const packageName of unit.packages ?? [unit.package]) {
      if (packageName) state.packages.add(packageName);
    }
    addReason(state.reasons, `unit:${unit.node}`, 'reusable owned unit changed', filePath);
    for (const dependent of reverseDependents(discovery, unit)) {
      const ports = dependent.port === 'web' ? componentPorts(dependent.component) : [dependent.port];
      addComponent(
        state,
        dependent.component,
        ports,
        `${unit.node} is a discovered dependency of this component/port`,
        filePath,
      );
    }
    classified = true;
  }

  const packageName = packageFromPath(filePath);
  // Historical archive paths retain their existing repository-only classification.
  if (filePath.startsWith('packages/legacy/archive/')) {
    addEvidence(state, 'architecture', 'historical archive is not a current package or documentation input', filePath);
    return;
  }
  // Deleted or unregistered package roots are not valid build targets.
  // Preserve fail-closed broad evidence without inventing a package scope.
  if (packageName && !packageDefinition(packageName)) {
    state.unknownPaths.add(filePath);
    broaden(state, discovery, 'unregistered package path requires broad assurance', filePath);
    return;
  }
  if (packageName && docsPackageDependencies.has(packageName)) {
    addEvidence(state, 'docs', `${packageName} is a declared dependency of the Reference docs application`, filePath);
  }
  if (packageName && isPackagePublicSurface(filePath)) {
    state.packages.add(packageName);
    addReason(state.reasons, `package:${packageName}`, 'package manifest/public entrypoint/build contract or API report changed', filePath);
    addPackageArtifactEvidence(
      state,
      [packageName],
      'package manifest/public entrypoint/build contract or API report changed',
      filePath,
    );
    classified = true;
  }
  if (packageName && !classified) {
    classifyPackageFallback(state, discovery, packageName, filePath);
    classified = true;
  }

  if (filePath.startsWith('documentation/') || filePath.startsWith('apps/docs/')) {
    addEvidence(state, 'docs', 'documentation source or application changed', filePath);
    classified = true;
  }
  if (/^(?:README|CONTRIBUTING|CHANGELOG|SECURITY|AGENTS)\.md$/.test(filePath) || filePath === 'LICENSE') {
    addEvidence(state, 'architecture', 'repository documentation/policy changed', filePath);
    classified = true;
  }

  if (!classified) {
    state.unknownPaths.add(filePath);
    broaden(state, discovery, 'unclassified path fails closed to broad validation', filePath);
  }
}

function classifyOwnedComponent(state, filePath, owned) {
  const { component, port, area, root } = owned;
  if (area === 'product') {
    const relative = filePath.slice(root.length);
    if (relative.startsWith('changes/')) {
      addEvidence(state, 'architecture', 'historical owner-local change provenance changed', filePath);
    } else if (relative.startsWith('shared/')) {
      const ports = componentPorts(component).filter((candidate) => candidate !== 'web');
      for (const candidate of ports) state.packages.add(candidate);
      addComponent(state, component, ports, 'component-private shared runtime changed', filePath);
      if (ports.some((candidate) => docsPackageDependencies.has(candidate))) {
        addEvidence(state, 'docs', 'shared component runtime is consumed by a documentation package', filePath);
      }
    } else if (relative.startsWith('docs/') || relative.startsWith('examples/')) {
      state.components.add(component.component);
      addReason(state.reasons, `component:${component.component}`, 'component documentation/example changed', filePath);
      addEvidence(state, 'docs', 'component documentation/example changed', filePath);
    } else {
      const ports = componentPorts(component);
      const specPort = browserSpecPort(filePath);
      const scoped = specPort && ports.includes(specPort);
      addComponent(
        state,
        component,
        scoped ? [specPort] : ports,
        scoped ? `${specPort}-only browser specification changed` : 'shared component contract/conformance evidence changed',
        filePath,
      );
      if (relative.includes('__screenshots__') || filePath.endsWith('.css')) {
        addEvidence(state, 'visual', 'component visual contract evidence changed', filePath);
      }
    }
    return;
  }

  state.packages.add(port);
  if (docsPackageDependencies.has(port)) {
    addEvidence(state, 'docs', `${port} is a declared dependency of the Reference docs application`, filePath);
  }
  if (port === 'web') {
    addComponent(
      state,
      component,
      componentPorts(component),
      'shared Web component implementation/styling changed',
      filePath,
    );
    if (filePath.endsWith('.css')) addEvidence(state, 'visual', 'component CSS changed', filePath);
  } else {
    addComponent(state, component, [port], `${port}-local component implementation/evidence changed`, filePath);
  }
}

function classifyPackageFallback(state, discovery, packageName, filePath) {
  state.packages.add(packageName);
  const definition = packageDefinition(packageName);
  if (definition?.changeFanout === 'all-components' && filePath.startsWith(`packages/${packageName}/src/`)) {
    for (const component of discovery.components) {
      addComponent(
        state,
        component,
        componentPorts(component),
        `${packageName} shared implementation changed outside a narrower discovered owner`,
        filePath,
      );
    }
  } else if (definition?.changeFanout === 'port-components' && filePath.startsWith(`packages/${packageName}/src/`)) {
    for (const component of discovery.components.filter((candidate) => candidate.ports[packageName])) {
      addComponent(
        state,
        component,
        [packageName],
        `${packageName} shared implementation changed outside a narrower component owner`,
        filePath,
      );
    }
  } else {
    addEvidence(state, 'architecture', 'package-owned non-runtime evidence changed', filePath);
  }
}

// Match actual docs Vitest and Playwright collection conventions. Source tests
// under a feature (not just test/source) are also evidence, not deployable code.
const docsBrowserSpec = /^apps\/docs\/test\/browser\/(?:[\w-]+\/)*[\w.-]+\.spec\.mjs$/;
const docsSourceTest = /^apps\/docs\/(?:[\w.-]+\/)*[\w.-]+\.test\.mjs$/;
const isDocsSourceTest = file => docsSourceTest.test(file) &&
  !file.split('/').some(part => ['node_modules', 'dist', '..', '.'].includes(part));
const isDocsTest = file => docsBrowserSpec.test(file) || isDocsSourceTest(file);

function isOwnedProductBrowserSpec(discovery, file) {
  if (!productSpecPath.test(file)) return false;
  const owned = componentForOwnedPath(discovery, file);
  if (owned?.area !== 'product') return false;
  const ports = componentPorts(owned.component);
  const explicit = browserSpecPort(file);
  return ports.length > 0 && (!explicit || ports.includes(explicit));
}
const studioRuntimeSource = /^apps\/docs\/src\/react\/features\/developer-studio\/(?:[\w-]+\/)*[\w.-]+\.(?:tsx?|mjs)$/;
const nativeOnlySpec = 'apps/docs/test/browser/native-docs.spec.mjs';

function docsBrowserSelection(paths, state, docsTestOnly) {
  if (state.repositoryWide || !paths.length) return null;
  // Git supplies both old and new paths for renames. A deleted test/source can
  // invalidate its original coverage boundary, so recover to the full suite.
  if (paths.some(file => !repositoryFileExists(file))) return null;
  if (docsTestOnly) return [...new Set(paths.filter(file => docsBrowserSpec.test(file)))].sort();

  // The typed React Developer Studio is private to the React docs application.
  // Native Web HTML and client runtime are built independently before the
  // React build. Keep every React and mixed-framework spec; omit only the
  // existing Native-only suite. Shared CSS, compiler, metadata, routing,
  // runtime outside this feature and mixed changes retain full evidence.
  if (!paths.every(file => studioRuntimeSource.test(file) || isDocsSourceTest(file)) ||
      !paths.some(file => studioRuntimeSource.test(file) && !isDocsSourceTest(file))) return null;
  try {
    const directory = new URL('../../apps/docs/test/browser/', import.meta.url);
    const files = readdirSync(directory, { recursive: true, withFileTypes: true })
      .filter(entry => entry.isFile() && entry.name.endsWith('.spec.mjs'))
      .map(entry => 'apps/docs/test/browser/' +
        path.relative(fileURLToPath(directory), path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));
    // Unknown spec naming or a changed Native-only boundary fails closed.
    if (!files.includes(nativeOnlySpec) || files.some(file => !docsBrowserSpec.test(file))) return null;
    const nativeSource = readFileSync(new URL('../../' + nativeOnlySpec, import.meta.url), 'utf8');
    if (/(?:\/next\/react\/|compileFrameworkDocumentation|\/react-reference\.|\/developer-studio\/)/.test(nativeSource)) return null;
    const selected = files.filter(file => file !== nativeOnlySpec).sort();
    if (!selected.length) return null;
    addReason(state.reasons, 'evidence:docs', 'React-only Developer Studio source: retain all React and mixed documentation browser suites; Native-only suite is independent');
    return selected;
  } catch {
    return null;
  }
}

// Match the actual Vitest package project admission rule. Only independent
// existing package test leaves qualify; shared helpers and deletions do not.
function isolatedPackageTestFiles(paths, state) {
  if (state.repositoryWide || state.ssrOnlyPackages || !paths.length ||
      state.evidence.size !== 1 || !state.evidence.has('architecture') ||
      state.components.size || state.ownedUnits.size) return null;
  const selected = new Map();
  for (const file of paths) {
    if (isExistingToolingTest(file)) continue;
    const owner = /^packages\/([\w-]+)\/test\/(?:[\w.-]+\/)*[\w.-]+\.test\.mjs$/.exec(file)?.[1];
    if (!publicPackageNames.includes(owner) ||
        file.split('/').some(part => ['node_modules', 'dist', '.', '..'].includes(part)) ||
        !repositoryFileExists(file)) return null;
    try {
      const project = JSON.parse(readFileSync(new URL('../../packages/' + owner + '/project.json', import.meta.url), 'utf8'));
      if (project.name !== '@vyrnforge/' + owner || !project.targets?.test ||
          !project.targets?.lint || !project.targets?.typecheck || !project.targets?.build) return null;
    } catch {
      return null;
    }
    const files = selected.get(owner) ?? new Set();
    files.add(file);
    selected.set(owner, files);
  }
  if (!selected.size || selected.size !== state.packages.size ||
      [...state.packages].some(owner => !selected.has(owner))) return null;
  return Object.fromEntries([...selected.keys()].sort().map(owner => [owner, [...selected.get(owner)].sort()]));
}

// Explicitly audited source-only tests have no generated site or workspace
// package artifact dependency. New/unknown tests retain the build by default.
// A new artifact dependency in one of these tests must update this admission;
// a missing prerequisite fails the test rather than silently skipping it.
const buildIndependentDocsTests = new Set([
  'apps/docs/measurement-callout-routing.test.mjs',
  'apps/docs/playground-config.test.mjs',
  'apps/docs/src/react/features/developer-studio/components/source-tokens.test.mjs',
  'apps/docs/src/react/features/developer-studio/measurements/inspection.test.mjs',
  'apps/docs/src/react/features/developer-studio/state/configuration.test.mjs',
]);

function finishImpact(paths, mode, discovery, state, modifiedPaths) {
  // Independent leaf evidence can compose across documentation and product
  // owners without becoming a runtime change. Helpers and unknown paths do not
  // qualify. Deletions retain broad collection and never authorize promotion.
  const docsTestOnly = !state.repositoryWide && paths.some(isDocsTest) &&
    paths.every(file => isDocsTest(file) || isExistingToolingTest(file) || isOwnedProductBrowserSpec(discovery, file));
  const docsBrowserFiles = docsBrowserSelection(paths, state, docsTestOnly);
  // Only existing independent test leaves can narrow unit evidence. Deletions,
  // helpers, runtime changes and broad recovery retain the full project.
  const docsSourceTestFiles = docsTestOnly && paths.every(repositoryFileExists)
    ? [...new Set(paths.filter(isDocsSourceTest))].sort()
    : null;
  const referenceDocsRequired = state.evidence.has('docs');
  // Isolated Playwright specs and proven browser-only support are not inputs
  // of product Vitest or conformance type tests. Keep lint, repository
  // contracts and scoped browser builds without generic conformance rebuilds.
  const componentLintOnly = !state.repositoryWide && paths.length > 0
    && state.evidence.has('browser') && state.packages.size === 0 && state.ownedUnits.size === 0
    && paths.every((filePath) => {
      if (state.browserOnlySupportPaths.has(filePath) || isExistingToolingTest(filePath) || (docsTestOnly && isDocsTest(filePath))) return true;
      const owned = componentForOwnedPath(discovery, filePath);
      return owned?.area === 'product'
        && /^test\/browser\/tests\/(?:[\w-]+\/)*[\w.-]+\.spec\.mjs$/.test(filePath.slice(owned.root.length));
    });
  const docsRequired = state.evidence.has('docs');
  const docsBuildRequired = docsRequired && !(
    docsBrowserFiles?.length === 0 && docsSourceTestFiles?.length > 0 &&
    docsSourceTestFiles.every(file => buildIndependentDocsTests.has(file))
  );
  const semanticEvidence = ordered(state.evidence, evidenceOrder);
  const browserPorts = ordered(state.browserPorts, preferredPortOrder);
  const browserScopes = browserPorts.map((port) => ({
    port,
    components: [...(state.browserScopes.get(port) ?? [])].sort(),
  }));
  const browserSpecFiles = componentLintOnly && (!docsRequired || docsTestOnly) &&
    (!docsTestOnly || paths.every(repositoryFileExists))
    ? selectProductBrowserSpecFiles(paths.filter(file => !isDocsTest(file) && !isExistingToolingTest(file)), discovery, browserScopes)
    : null;
  const packageArtifactPackages = state.evidence.has('package-artifacts')
    ? [...(state.packageArtifactPackages.size
      ? state.packageArtifactPackages
      : discovery.packages.map((item) => item.name))].sort()
    : [];

  // Source/helper changes may affect multiple tooling owners; run the one
  // complete tooling project rather than a collection of overlapping jobs.
  // Otherwise preserve the impact sentinel and add only selected evidence.
  const packageTestFiles = isolatedPackageTestFiles(paths, state);
  const independentLeafProfile = state.productUnitProfile ?? selectIndependentLeafProfile({
    paths, modifiedPaths, packageTestFiles, repositoryWide: state.repositoryWide, mode,
    fileExists: repositoryFileExists,
    readJson: file => JSON.parse(readFileSync(new URL('../../' + file, import.meta.url), 'utf8')),
  });
  if (independentLeafProfile) addReason(state.reasons, 'evidence:architecture',
    'Git-proven independent leaf retains repository contracts; unrelated planner regression is not applicable');
  const toolingSourceChanged = paths.some((file) => file.startsWith('tooling/') && !toolingTestPattern.test(file));
  const toolingTestMissing = paths.some(file => toolingTestPattern.test(file) && !repositoryFileExists(file));
  const toolingTestFiles = state.repositoryWide || toolingSourceChanged || toolingTestMissing || paths.includes('.github/workflows/ci.yml') ? null : independentLeafProfile ? [] : [...new Set([
    'tooling/impact/',
    ...paths.filter((file) => toolingTestPattern.test(file)),
    ...(docsRequired ? ['tooling/docs/framework-documentation.test.mjs'] : []),
    ...(state.evidence.has('release') ? ['tooling/release/changesets.test.mjs'] : []),
    ...(paths.includes('.github/workflows/docs-pages.yml') ? ['tooling/ci/pages-promotion.test.mjs'] : []),
    ...(paths.includes('.github/workflows/actions-retention.yml')
      ? readdirSync('tooling/ci')
        .map((name) => `tooling/ci/${name}`)
        .filter((file) => toolingTestPattern.test(file) && isRetentionTooling(file))
      : []),
  ])].sort();

  return {
    mode,
    toolingTestFiles,
    changedPaths: [...new Set(paths)].sort(),
    components: [...state.components].sort(),
    packages: [...state.packages].sort(),
    ownedUnits: [...state.ownedUnits].sort(),
    browserPorts,
    browserScopes,
    browserExecution: browserExecution({ mode, repositoryWide: state.repositoryWide, browserScopes }),
    browserSpecFiles,
    ssrOnlyPackages: state.ssrOnlyPackages,
    typeOnlyProjects: state.typeOnlyProjects,
    packageTestFiles,
    independentLeafProfile,
    docsBrowserFiles,
    docsSourceTestFiles,
    packageArtifactPackages,
    unknownPaths: [...state.unknownPaths].sort(),
    repositoryWide: state.repositoryWide,
    semanticEvidence,
    validationScopes: logicalValidationScopes(state, discovery, browserScopes, packageArtifactPackages),
    executionPrerequisites: executionPrerequisites(state, browserScopes, packageArtifactPackages, docsBuildRequired),
    selectors: {
      toolingLintRequired: paths.some((file) => file.startsWith('tooling/') && !file.startsWith('tooling/docs/')),
      standaloneDocsToolingLintRequired: !docsRequired && paths.some((file) => file.startsWith('tooling/docs/')),
      configFormattingRequired: state.repositoryWide || paths.includes('tooling/testing/angular-vitest.setup.mjs'),
      compatibilityRequired: state.repositoryWide || paths.some((filePath) =>
        ['tooling/verify/compatibility.mjs', 'tooling/testing/compatibility/support-status.json'].includes(filePath)),
      // Component execution is independent of Reference page evidence. In
      // particular owner-local docs/examples may name a component without
      // changing its implementation or requiring its unit/browser suite.
      componentsRequired: state.productUnitProfile !== null || state.typeOnlyProjects !== null || state.repositoryWide
        || [...state.packages].some((name) => Boolean(packageDefinition(name)))
        || state.ownedUnits.size > 0
        || state.evidence.has('browser')
        || state.evidence.has('visual')
        || packageArtifactPackages.some((name) => Boolean(packageDefinition(name))),
      componentLintOnly,
      packageArtifactsRequired: state.evidence.has('package-artifacts'),
      browserRequired: state.evidence.has('browser') || state.evidence.has('visual'),
      docsRequired,
      docsBuildRequired,
      docsBrowserRequired: docsRequired && (docsBrowserFiles === null || docsBrowserFiles.length > 0),
      docsDeployRequired: referenceDocsRequired && !docsTestOnly,
      releaseRequired: state.evidence.has('release'),
      // Keep the existing formatting policy, but do not scan all composite
      // widgets for changes that cannot affect their authored source.
      compositeFormattingRequired: state.repositoryWide || paths.some((filePath) =>
        filePath.startsWith('product/components/composite-widgets/')),
    },
    reasons: [...state.reasons.values()].sort(
      (a, b) => a.scope.localeCompare(b.scope)
        || (a.path ?? '').localeCompare(b.path ?? '')
        || a.because.localeCompare(b.because),
    ),
    orchestration: 'nx',
    availableBrowserPorts: actualBrowserPorts(discovery),
  };
}
