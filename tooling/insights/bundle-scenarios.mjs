import { components as witnesses, selectedExport, externals } from '../../product/_test-support/performance/representative-bundle-scenarios.mjs';
import { publicRuntimeExports } from './bundle-engine.mjs';

const ports = ['web', 'react', 'angular', 'vue', 'elements'];
const peerPorts = ['react', 'angular', 'vue'];
const cssFor = component => component.surfaces.web?.publicEntrypoints.find(value => value.endsWith('.css'));
const make = (component, surface, selection, imports, css, peerPolicy, minify, route, cssPolicy) => ({
  id: [component, surface, selection, route, peerPolicy, minify ? 'minified' : 'nonminified', cssPolicy].join(':'),
  version: 1, component, surface, selection, imports, css, peerPolicy, minify, route, cssPolicy,
  external: peerPolicy === 'external' ? externals[surface] ?? [] : [],
});

export async function consumerScenarios(graph, root, { allComponents = false } = {}) {
  const scenarios = [];
  const unavailable = [];
  const witnessImports = new Map();
  for (const component of graph.components) {
    for (const port of ports) {
      const surface = component.surfaces[port];
      const publicEntry = surface?.publicEntrypoints[0];
      if (!publicEntry) {
        unavailable.push({ component: component.id, surface: port, status: 'notApplicable', reason: 'No admitted public component entrypoint' });
        continue;
      }
      const witness = witnesses.includes(component.unitId);
      if (!witness && !allComponents) {
        unavailable.push({ component: component.id, surface: port, status: 'unsupported', reason: 'Outside representative selection; use --all-components' });
        continue;
      }
      if (port === 'web') {
        scenarios.push(make(component.id, port, 'stylesheet', [], [publicEntry], 'notApplicable', true, 'subpath', 'explicit-css-only'));
        scenarios.push(make(component.id, port, 'stylesheet', [], [publicEntry], 'notApplicable', false, 'subpath', 'explicit-css-only'));
        continue;
      }
      const symbol = selectedExport[port]?.[component.unitId];
      let exports;
      try {
        exports = symbol ? [symbol] : await publicRuntimeExports(root, publicEntry, externals[port] ?? []);
      } catch {
        unavailable.push({ component: component.id, surface: port, status: 'failed', reason: 'Installed public export discovery failed' });
        continue;
      }
      if (!exports.length) {
        unavailable.push({ component: component.id, surface: port, status: 'unsupported', reason: 'No named runtime export discovered' });
        continue;
      }
      const selection = symbol ? 'representative-named-export' : 'all-named-runtime-exports';
      const packageName = graph.packages.find(pkg => pkg.id === surface.package)?.name;
      if (!packageName) throw new Error('Missing package ownership');
      const cssPolicy = port === 'react' ? 'automatic-browser-css' : 'no-explicit-css';
      const peerPolicy = peerPorts.includes(port) ? 'external' : 'notApplicable';
      for (const [route, specifier] of [['root', packageName], ['subpath', publicEntry]]) {
        scenarios.push(make(component.id, port, selection, [{ specifier, exports }], [], peerPolicy, true, route, cssPolicy));
        if (witness) {
          scenarios.push(make(component.id, port, selection, [{ specifier, exports }], [], peerPolicy, false, route, cssPolicy));
          if (peerPorts.includes(port)) scenarios.push(make(component.id, port, selection, [{ specifier, exports }], [], 'included', true, route, cssPolicy));
          const css = cssFor(component);
          if (port !== 'react' && css) scenarios.push(make(component.id, port, selection, [{ specifier, exports }], [css], peerPolicy, true, route, 'explicit-web-css'));
        }
      }
      if (symbol) {
        const entries = witnessImports.get(port) ?? [];
        entries.push({ component: component.id, specifier: publicEntry, exports });
        witnessImports.set(port, entries);
      }
    }
  }
  for (const [port, entries] of witnessImports) {
    if (entries.length < 2) continue;
    const imports = entries.map(({ specifier, exports }) => ({ specifier, exports }));
    const peerPolicy = peerPorts.includes(port) ? 'external' : 'notApplicable';
    scenarios.push(make('composition:button-tabs-dialog', port, 'combined-representative-exports', imports, [],
      peerPolicy, true, 'subpath', port === 'react' ? 'automatic-browser-css' : 'no-explicit-css'));
    if (port !== 'react') {
      const css = entries.map(entry => cssFor(graph.components.find(component => component.id === entry.component))).filter(Boolean);
      if (css.length) scenarios.push(make('composition:button-tabs-dialog', port, 'combined-representative-exports',
        imports, css, peerPolicy, true, 'subpath', 'explicit-web-css'));
    }
  }
  return { scenarios: scenarios.sort((a, b) => a.id < b.id ? -1 : 1),
    unavailable: unavailable.sort((a, b) => (a.component + a.surface).localeCompare(b.component + b.surface)) };
}
