import { existsSync, readdirSync } from 'node:fs';
import { packageDefinition } from '../package-model.mjs';
import { browserSpecPort } from '../testing/browser-spec-scope.mjs';
import { selectProductBrowserSpecFiles } from './browser-spec-selection.mjs';
import { discoverProductGraph } from '../product/discover-product-graph.mjs';
import { impactProductView } from '../product/product-graph-view.mjs';
import {
  broadInfrastructure,
  broadModes,
  broadWorkflowPaths,
  docsPackageDependencies,
  graphicsDocsInput,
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
    repositoryWide: false,
  };
  addReason(state.reasons, 'evidence:architecture', 'repository invariants are always part of validation');

  if (options.forceBroad && mode !== 'main') throw new Error('Forced broad recovery requires main mode');
  if (broadModes.has(mode) || options.forceBroad) {
    broaden(state, discovery, options.forceBroad ? 'No trustworthy successful main ancestor; broad recovery is required' : `${mode} is an explicit broad safety-net tier`);
    selectReferencedPatternEvidence(state, discovery, paths);
    return finishImpact(paths, mode, discovery, state);
  }

  const ssrOnlyPackages = isolatedSsrProjects(discovery, paths);
  if (ssrOnlyPackages) {
    state.ssrOnlyPackages = ssrOnlyPackages;
    for (const port of ssrOnlyPackages) {
      state.packages.add(port);
      addReason(state.reasons, 'package:' + port, 'direct owner-local SSR contract consumer; execute explicit package tests');
    }
    return finishImpact(paths, mode, discovery, state);
  }

  for (const filePath of paths) classifyPath(state, discovery, filePath);
  selectReferencedPatternEvidence(state, discovery, paths);
  return finishImpact(paths, mode, discovery, state);
}

function selectReferencedPatternEvidence(state, discovery, paths) {
  // Pattern browser evidence has its own owner. Components used by the pattern
  // remain fixture dependencies; selecting the pattern must not run every
  // AppShell spec merely because its fixture hosts the representative task.
  const selected = new Map([...state.browserScopes].map(([port, components]) => [port, new Set(components)]));
  const onlyComponentEvidenceChanges = paths.length > 0 && paths.every((filePath) => {
    if (state.browserOnlySupportPaths.has(filePath)) return true;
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
// test files (including deletions) cannot narrow assurance.
const toolingTestPattern = /^tooling\/(?:[\w-]+\/)*[\w.-]+\.test\.mjs$/;

function classifyPath(state, discovery, filePath) {
  if (toolingTestPattern.test(filePath)) {
    if (!existsSync(filePath)) {
      broaden(state, discovery, 'deleted or unavailable tooling evidence requires broad assurance', filePath);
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
  // Graphics is a private evaluation package, not an eighth public port.
  // Every candidate change must select its actual packed-consumer verifier.
  if (filePath.startsWith('packages/graphics/') || filePath === '.github/workflows/graphics-candidate.yml') {
    state.packages.add('graphics');
    addReason(state.reasons, 'package:graphics', 'private graphics candidate changed', filePath);
    addPackageArtifactEvidence(state, ['graphics'], 'private candidate build, packed consumer and browser evidence required', filePath);
    if (graphicsDocsInput(filePath)) addEvidence(state, 'docs', 'private graphics source is a declared documentation build input', filePath);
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

function finishImpact(paths, mode, discovery, state) {
  // Narrow only isolated test files. Mixed changes, configuration, helpers and
  // all source changes retain complete documentation browser evidence.
  const docsBrowserSpec = /^apps\/docs\/test\/browser\/(?:[\w-]+\/)*[\w.-]+\.spec\.mjs$/;
  const docsSourceTest = /^apps\/docs\/test\/source\/(?:[\w-]+\/)*[\w.-]+\.test\.mjs$/;
  const docsTestOnly = !state.repositoryWide && paths.length > 0 && paths.every((file) =>
    docsBrowserSpec.test(file) || docsSourceTest.test(file));
  let docsBrowserFiles = docsTestOnly ? [...new Set(paths.filter((file) => docsBrowserSpec.test(file)))].sort() : null;
  const referenceDocsRequired = state.evidence.has('docs');
  // Isolated Playwright specs and proven browser-only support are not inputs
  // of product Vitest or conformance type tests. Keep lint, repository
  // contracts and scoped browser builds without generic conformance rebuilds.
  const componentLintOnly = !state.repositoryWide && paths.length > 0
    && state.evidence.has('browser') && state.packages.size === 0 && state.ownedUnits.size === 0
    && paths.every((filePath) => {
      if (state.browserOnlySupportPaths.has(filePath)) return true;
      const owned = componentForOwnedPath(discovery, filePath);
      return owned?.area === 'product'
        && /^test\/browser\/tests\/(?:[\w-]+\/)*[\w.-]+\.spec\.mjs$/.test(filePath.slice(owned.root.length));
    });
  // Broad PR/Main recovery includes the private candidate, not public release scope.
  if (state.repositoryWide && !broadModes.has(mode)) {
    state.packages.add('graphics');
    state.packageArtifactPackages.add('graphics');
    addReason(state.reasons, 'package:graphics', 'broad PR/Main assurance includes the private candidate');
  }
  const graphicsCandidateRequired = state.packageArtifactPackages.has('graphics');
  const graphicsPreviewRequired = !broadModes.has(mode) && (state.repositoryWide || paths.some((file) =>
    graphicsDocsInput(file) || file === '.github/workflows/graphics-candidate.yml' ||
    file.startsWith('documentation/graphics/') ||
    file === 'apps/docs/test/browser/graphics-docs.spec.mjs' ||
    (file.startsWith('apps/docs/') && !docsBrowserSpec.test(file) && !docsSourceTest.test(file) && !file.endsWith('.md'))) ||
    (referenceDocsRequired && [...state.packages].some((name) => docsPackageDependencies.has(name))));
  // Preview is a documentation consumer: run its extra typed and visual
  // evidence in Pages, not in a second job building and testing the same site.
  if (graphicsPreviewRequired) {
    const previewSpec = 'apps/docs/test/browser/graphics-docs.spec.mjs';
    addEvidence(state, 'docs', 'Graphics preview requires the shared documentation build and browser execution');
    if (!referenceDocsRequired) docsBrowserFiles = [previewSpec];
    else if (docsBrowserFiles !== null) docsBrowserFiles = [...new Set([...docsBrowserFiles, previewSpec])].sort();
  }
  const docsRequired = state.evidence.has('docs');
  const semanticEvidence = ordered(state.evidence, evidenceOrder);
  const browserPorts = ordered(state.browserPorts, preferredPortOrder);
  const browserScopes = browserPorts.map((port) => ({
    port,
    components: [...(state.browserScopes.get(port) ?? [])].sort(),
  }));
  const browserSpecFiles = componentLintOnly && !docsRequired
    ? selectProductBrowserSpecFiles(paths, discovery, browserScopes)
    : null;
  const packageArtifactPackages = state.evidence.has('package-artifacts')
    ? [...(state.packageArtifactPackages.size
      ? state.packageArtifactPackages
      : discovery.packages.map((item) => item.name))].sort()
    : [];

  // Source/helper changes may affect multiple tooling owners; run the one
  // complete tooling project rather than a collection of overlapping jobs.
  // Otherwise preserve the impact sentinel and add only selected evidence.
  const toolingSourceChanged = paths.some((file) => file.startsWith('tooling/') && !toolingTestPattern.test(file));
  const toolingTestFiles = state.repositoryWide || toolingSourceChanged ? null : [...new Set([
    'tooling/impact/',
    ...paths.filter((file) => toolingTestPattern.test(file)),
    ...(docsRequired ? ['tooling/docs/framework-documentation.test.mjs'] : []),
    ...(state.evidence.has('release') ? ['tooling/release/changesets.test.mjs'] : []),
    ...(paths.includes('.github/workflows/docs-pages.yml') ? ['tooling/ci/pages-promotion.test.mjs'] : []),
    ...(paths.includes('.github/workflows/actions-retention.yml')
      ? ['tooling/ci/github-api.test.mjs', ...readdirSync('tooling/ci')
        .map((name) => `tooling/ci/${name}`)
        .filter((file) => toolingTestPattern.test(file) && isRetentionTooling(file))]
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
    browserSpecFiles,
    ssrOnlyPackages: state.ssrOnlyPackages,
    docsBrowserFiles,
    packageArtifactPackages,
    unknownPaths: [...state.unknownPaths].sort(),
    repositoryWide: state.repositoryWide,
    semanticEvidence,
    validationScopes: logicalValidationScopes(state, discovery, browserScopes, packageArtifactPackages),
    executionPrerequisites: executionPrerequisites(state, browserScopes, packageArtifactPackages),
    selectors: {
      toolingLintRequired: paths.some((file) => file.startsWith('tooling/') && !file.startsWith('tooling/docs/')),
      standaloneDocsToolingLintRequired: !docsRequired && paths.some((file) => file.startsWith('tooling/docs/')),
      configFormattingRequired: state.repositoryWide || paths.includes('tooling/testing/angular-vitest.setup.mjs'),
      compatibilityRequired: state.repositoryWide || paths.some((filePath) =>
        ['tooling/verify/compatibility.mjs', 'tooling/testing/compatibility/support-status.json'].includes(filePath)),
      // Component execution is independent of Reference page evidence. In
      // particular owner-local docs/examples may name a component without
      // changing its implementation or requiring its unit/browser suite.
      componentsRequired: state.repositoryWide
        || [...state.packages].some((name) => Boolean(packageDefinition(name)))
        || state.ownedUnits.size > 0
        || state.evidence.has('browser')
        || state.evidence.has('visual')
        || packageArtifactPackages.some((name) => Boolean(packageDefinition(name))),
      componentLintOnly,
      packageArtifactsRequired: state.evidence.has('package-artifacts'),
      browserRequired: state.evidence.has('browser') || state.evidence.has('visual'),
      docsRequired,
      docsBrowserRequired: docsRequired && (docsBrowserFiles === null || docsBrowserFiles.length > 0),
      docsDeployRequired: referenceDocsRequired && !docsTestOnly,
      graphicsCandidateRequired,
      graphicsPreviewRequired,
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
