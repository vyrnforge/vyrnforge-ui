import { components as witnesses, selectedExport, externals } from '../../product/_test-support/performance/representative-bundle-scenarios.mjs';
import { flattenExportTargets } from '../verify/package-export-targets.mjs';
import { publicRuntimeExports } from './bundle-engine.mjs';

const ports = ['web', 'react', 'angular', 'vue', 'elements'];
const peerPorts = ['react', 'angular', 'vue'];
const cssFor = component => component.surfaces.web?.publicEntrypoints.find(value => value.endsWith('.css'));
const make = (component, surface, selection, imports, css, peerPolicy, minify, route, cssPolicy) => ({
  id: [component, surface, selection, route, peerPolicy, minify ? 'minified' : 'nonminified', cssPolicy].join(':'),
  version: 1, component, surface, selection, imports, css, peerPolicy, minify, route, cssPolicy,
  external: peerPolicy === 'external' ? externals[surface] ?? [] : [],
});

// The source exports of these compound owners were inspected. A root-only
// named export is distinct from retaining the listed composition facets.
// This is an import-cost fixture, not a rendered app or Angular linker build.
const compounds = {
  react: {
    tabs: ['TabsRoot', 'TabsList', 'TabsTab', 'TabsPanel'],
    dialog: ['DialogRoot', 'DialogTitle', 'DialogDescription', 'DialogHeader', 'DialogFooter', 'DialogBody', 'DialogClose'],
  },
  vue: {
    tabs: ['TabsRoot', 'TabsList', 'TabsTab', 'TabsPanel'],
    dialog: ['DialogRoot', 'DialogTitle', 'DialogDescription', 'DialogHeader', 'DialogFooter', 'DialogBody', 'DialogClose'],
  },
  angular: {
    tabs: ['VfTabsRootDirective', 'VfTabsListDirective', 'VfTabsTabDirective', 'VfTabsPanelDirective'],
    dialog: ['VfDialogRootDirective', 'VfDialogTitleDirective', 'VfDialogDescriptionDirective', 'VfDialogHeaderDirective',
      'VfDialogFooterDirective', 'VfDialogBodyDirective', 'VfDialogCloseDirective'],
  },
  elements: {
    tabs: ['VfTabsElement', 'defineTabsElement'],
    dialog: ['VfDialogElement', 'defineDialogElement'],
  },
};

function webBehavior(component, web) {
  const surface = component.surfaces.web;
  const key = './' + component.unitId;
  if (!surface?.authoringPaths.length || !Object.hasOwn(web.manifest.exports, key)) return null;
  // The graph currently lists Web CSS as component entrypoints. Only admit
  // additional JS subpaths whose public targets are owned by the graph's
  // projected component directory, not a similarly named unrelated helper.
  const projection = surface.projectionPath?.replace(/^packages\/web\/src\//u, './dist/');
  if (!projection) return null;
  const prefix = projection.endsWith('/') ? projection : projection + '/';
  const targets = flattenExportTargets(web.manifest.exports[key]);
  return targets.some(target => target.startsWith(prefix) && /\.[cm]?js$/u.test(target)) &&
    targets.every(target => target.startsWith(prefix)) ? web.name + '/' + component.unitId : null;
}

export function componentEntrypointInventory(graph) {
  const web = graph.packages.find(pkg => pkg.id === 'web');
  if (!web) throw new Error('Missing Web package ownership');
  return graph.components.flatMap(component => ports.map(surface => ({
    component: component.id, surface,
    publicEntrypoints: [...new Set([...(component.surfaces[surface]?.publicEntrypoints ?? []),
      ...(surface === 'web' && webBehavior(component, web) ? [webBehavior(component, web)] : [])])].sort(),
  }))).sort((a, b) => (a.component + ':' + a.surface).localeCompare(b.component + ':' + b.surface));
}

export async function consumerScenarios(graph, root, { allComponents = false, components = null } = {}) {
  const scenarios = [];
  const unavailable = [];
  const inventory = componentEntrypointInventory(graph);
  const witnessImports = new Map();
  const web = graph.packages.find(pkg => pkg.id === 'web');
  if (components?.some(id => !graph.components.some(component => component.unitId === id))) throw new Error('Unknown component selection');
  const included = component => components ? components.includes(component.unitId) : allComponents || witnesses.includes(component.unitId);
  const unavailableEntry = (component, surface, status, reason) => unavailable.push({ component, surface, status, reason });
  const addPair = (component, port, selection, exports, packageName, publicEntry, css, peerPolicy, minify, cssPolicy) => {
    for (const [route, specifier] of [['root', packageName], ['subpath', publicEntry]]) {
      scenarios.push(make(component, port, selection, [{ specifier, exports }], css, peerPolicy, minify, route, cssPolicy));
    }
  };
  for (const component of graph.components) {
    for (const port of ports) {
      const surface = component.surfaces[port];
      const entries = inventory.find(row => row.component === component.id && row.surface === port).publicEntrypoints;
      if (!entries.length) {
        unavailableEntry(component.id, port, 'notApplicable', 'No admitted public component entrypoint');
        continue;
      }
      if (!included(component)) {
        unavailableEntry(component.id, port, 'unsupported', 'Outside selected component coverage');
        continue;
      }
      const witness = witnesses.includes(component.unitId);
      const css = cssFor(component);
      if (port === 'web' && css) {
        for (const minify of [true, false]) scenarios.push(make(component.id, port, 'stylesheet', [], [css],
          'notApplicable', minify, 'subpath', 'explicit-css-only'));
      }
      const publicEntry = entries.find(value => !value.endsWith('.css'));
      if (!publicEntry) continue;
      const symbol = selectedExport[port]?.[component.unitId] ??
        (port === 'elements' && component.unitId === 'dialog' ? 'VfDialogElement' : null);
      let exports;
      try {
        exports = symbol ? [symbol] : await publicRuntimeExports(root, publicEntry, externals[port] ?? []);
      } catch {
        unavailableEntry(component.id, port, 'failed', 'Installed public export discovery failed');
        continue;
      }
      if (!exports.length) {
        // Input's admitted Web JS subpath is a type-only module. Its
        // native behavior needs no runtime import; the stylesheet remains
        // a real measured scenario. Never generalize this to other empty exports.
        const typeOnlyInput = component.id === 'component:input' && port === 'web' &&
          publicEntry === web.name + '/input' && Boolean(css);
        unavailableEntry(component.id, port, typeOnlyInput ? 'notApplicable' : 'unsupported',
          typeOnlyInput ? 'Reviewed type-only Web Input subpath; stylesheet measured separately' : 'No named runtime export discovered');
        continue;
      }
      const selection = symbol ? 'representative-named-export' :
        port === 'web' ? 'native-public-behavior-exports' : 'all-named-runtime-exports';
      const packageName = graph.packages.find(pkg => pkg.id === surface.package)?.name;
      if (!packageName) throw new Error('Missing package ownership');
      const cssPolicy = port === 'react' ? 'automatic-browser-css' : 'no-explicit-css';
      const peerPolicy = peerPorts.includes(port) ? 'external' : 'notApplicable';
      addPair(component.id, port, selection, exports, packageName, publicEntry, [], peerPolicy, true, cssPolicy);
      if (witness) {
        addPair(component.id, port, selection, exports, packageName, publicEntry, [], peerPolicy, false, cssPolicy);
        if (peerPorts.includes(port)) addPair(component.id, port, selection, exports, packageName, publicEntry, [], 'included', true, cssPolicy);
      }
      if ((witness || port === 'web') && port !== 'react' && css) {
        addPair(component.id, port, selection, exports, packageName, publicEntry, [css], peerPolicy, true, 'explicit-web-css');
      }
      const facets = compounds[port]?.[component.unitId];
      if (facets) {
        const label = port === 'elements' ? 'class-and-registration-export' : 'compound-facet-exports';
        addPair(component.id, port, label, facets, packageName, publicEntry, [], peerPolicy, true, cssPolicy);
        if (port !== 'react' && css) addPair(component.id, port, label, facets, packageName, publicEntry, [css],
          peerPolicy, true, 'explicit-web-css');
      }
      if (symbol && witness) {
        const entries = witnessImports.get(port) ?? [];
        entries.push({ component: component.id, specifier: publicEntry, exports });
        witnessImports.set(port, entries);
      }
    }
  }
  // Combined fixtures have a fixed complete selection. Explicit component
  // filters do not silently change the meaning of a versioned composition.
  if (!components) {
    for (const [port, entries] of witnessImports) {
      const expected = port === 'elements' ? ['component:tabs', 'component:dialog'] : witnesses.map(id => 'component:' + id);
      if (entries.length !== expected.length || expected.some(id => !entries.some(entry => entry.component === id))) continue;
      const ordered = [...entries].sort((a, b) => a.component.localeCompare(b.component));
      const imports = ordered.map(({ specifier, exports }) => ({ specifier, exports }));
      const peerPolicy = peerPorts.includes(port) ? 'external' : 'notApplicable';
      const id = port === 'elements' ? 'composition:tabs-dialog' : 'composition:button-tabs-dialog';
      scenarios.push(make(id, port, 'combined-representative-exports', imports, [],
        peerPolicy, true, 'subpath', port === 'react' ? 'automatic-browser-css' : 'no-explicit-css'));
      if (port !== 'react') {
        const css = ordered.map(entry => cssFor(graph.components.find(component => component.id === entry.component))).filter(Boolean);
        if (css.length === ordered.length) scenarios.push(make(id, port, 'combined-representative-exports', imports, css,
          peerPolicy, true, 'subpath', 'explicit-web-css'));
      }
    }
    const globalCss = ['styles/tokens.css', 'styles/foundation.css'].filter(key => Object.hasOwn(web.manifest.exports, './' + key))
      .map(key => web.name + '/' + key);
    for (const specifier of globalCss) {
      scenarios.push(make('foundation:' + specifier.split('/').at(-1), 'web', 'stylesheet', [], [specifier],
        'notApplicable', true, 'subpath', 'explicit-css-only'));
    }
    const witnessCss = witnesses.map(id => graph.components.find(component => component.unitId === id)).map(component => component && cssFor(component));
    if (witnessCss.every(Boolean) && globalCss.length === 2) {
      scenarios.push(make('composition:button-tabs-dialog', 'web', 'combined-style-exports', [], [...globalCss, ...witnessCss],
        'notApplicable', true, 'subpath', 'explicit-foundation-and-component-css'));
    }
  }
  return { inventory, scenarios: scenarios.sort((a, b) => a.id < b.id ? -1 : 1),
    unavailable: unavailable.sort((a, b) => (a.component + a.surface).localeCompare(b.component + b.surface)) };
}
