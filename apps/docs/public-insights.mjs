import { mkdir, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { discoverProductGraph } from '../../tooling/product/discover-product-graph.mjs';
import { documentationFrameworks } from '../../tooling/docs/framework-documentation.mjs';

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const count = new Intl.NumberFormat('en');

// Public boundary: explicitly project only facts already declared by public
// source metadata and manifests. Never serialize a graph, report, environment,
// raw history, source paths, dependency evidence, private anchors or credentials.
export function projectPublicInsights(graph) {
  const surfaces = Object.values(documentationFrameworks).map(({ surface, label }) => ({ id: surface, label }));
  const components = graph.components.map(owner => ({
    id: owner.unitId,
    title: owner.name,
    surfaces: surfaces.filter(({ id }) => (owner.surfaces[id]?.publicEntrypoints?.length ?? 0) > 0).map(({ id }) => id),
  })).filter(owner => owner.surfaces.length).sort((a,b) => a.title.localeCompare(b.title));
  const packages = graph.packages.map(({ name, version, manifest }) => ({
    name, version,
    exportKeys: Object.keys(manifest.exports ?? {}).length,
    publication: manifest.private === true ? 'Private rebuild package' : 'Publication not established',
  })).sort((a,b) => a.name.localeCompare(b.name));
  return {
    schemaVersion: 1,
    components,
    packages,
    surfaces: surfaces.map(surface => ({ ...surface, components: components.filter(owner => owner.surfaces.includes(surface.id)).length })),
  };
}

export function renderPublicInsights(data) {
  const number = n => count.format(n);
  const active = data.surfaces.filter(s => s.components > 0).length;
  const cards = [
    ['Component identities', data.components.length, 'Unique owners with a declared component entrypoint'],
    ['Framework surfaces', active, 'Surfaces with at least one declared component entrypoint'],
    ['Package manifests', data.packages.length, 'Workspace package declarations; not npm releases'],
    ['Export keys', data.packages.reduce((sum,p) => sum+p.exportKeys,0), 'Declared package export keys; not symbol count'],
  ];
  const cardHtml = cards.map(([label,value,note]) => '<article class="insight-panel metric"><span>'+escape(label)+'</span><strong>'+number(value)+'</strong><p>'+escape(note)+'</p></article>').join('');
  const surfaceRows = data.surfaces.map(s => '<tr><th scope="row">'+escape(s.label)+'</th><td><meter aria-label="'+escape(s.label)+' declared coverage" min="0" max="'+Math.max(1,data.components.length)+'" value="'+s.components+'"></meter></td><td class="num">'+number(s.components)+' / '+number(data.components.length)+'</td></tr>').join('');
  const packageRows = data.packages.map(p => '<tr><th scope="row">'+escape(p.name)+'</th><td>'+escape(p.version ?? 'Unavailable')+'</td><td class="num">'+number(p.exportKeys)+'</td><td>'+escape(p.publication)+'</td></tr>').join('');
  const componentRows = data.components.map(c => '<tr data-insight-component><th scope="row">'+escape(c.title)+'</th>'+data.surfaces.map(s => '<td>'+ (c.surfaces.includes(s.id) ? 'Declared' : 'Not declared')+'</td>').join('')+'</tr>').join('');
  return `<!doctype html><html lang="en" data-vf-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="description" content="Explore VyrnForge's public component and package declarations."><title>Insights · VyrnForge</title><link rel="stylesheet" href="../../assets/vyrnforge-web/styles.css"><link rel="stylesheet" href="./insights.css"><script defer src="./insights.js"></script></head><body>
  <a class="skip" href="#main">Skip to content</a>
  <div data-vf-app-shell class="insight-shell">
  <header data-vf-app-shell-header class="insight-header"><a data-vf-link class="insight-brand" href="../native-web/">VyrnForge <span>Insights</span></a><nav aria-label="Documentation surfaces" data-vf-flow data-vf-flow-direction="inline" data-vf-flow-wrap="wrap" data-vf-flow-gap="md"><a data-vf-link href="../native-web/">Native Web</a><a data-vf-link href="../react/">React</a><a data-vf-link href="./" aria-current="page">Insights</a></nav><div class="theme-control"><label for="insight-theme">Theme</label><select data-vf-native-select id="insight-theme"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></div></header>
  <div data-vf-app-shell-body class="insight-body"><aside data-vf-app-shell-navigation class="insight-nav"><nav data-vf-side-nav aria-label="Insights sections"><ul data-vf-side-nav-list>${[['overview','Overview'],['coverage','Framework coverage'],['components','Component explorer'],['packages','Package explorer'],['measurements','Size & history'],['method','Methodology']].map(([id,title])=>'<li data-vf-side-nav-item><a data-vf-side-nav-link href="#'+id+'">'+title+'</a></li>').join('')}</ul></nav></aside>
  <main id="main" data-vf-app-shell-main tabindex="-1" data-vf-flow data-vf-flow-gap="xl">
  <section id="overview" data-vf-flow data-vf-flow-gap="md"><p class="eyebrow">Library intelligence / Public overview</p><h1>VyrnForge Insights</h1><p class="intro">Explore the library's component surface, package structure and declared integration coverage. Facts are generated from the public Product Graph and package manifests at documentation build time.</p><div data-vf-auto-grid data-vf-auto-grid-gap="md" class="insight-metrics">${cardHtml}</div><p class="note">Declaration coverage is not verified framework support, accessibility compliance, package publication or production readiness.</p></section>
  <section id="coverage" class="insight-panel" data-vf-flow data-vf-flow-gap="md"><h2>Framework coverage</h2><p>Declared component entrypoints per surface, against the unique component identities in this public catalog. An owner may appear in several surfaces; do not add these counts.</p><div class="table-scroll" role="region" aria-label="Framework coverage table" tabindex="0"><table><thead><tr><th scope="col">Surface</th><th scope="col">Declared share</th><th scope="col">Components</th></tr></thead><tbody>${surfaceRows}</tbody></table></div></section>
  <section id="components" class="insight-panel" data-vf-flow data-vf-flow-gap="md"><h2>Component explorer</h2><p>Browse declared component entrypoints by integration. A missing declaration does not imply a defect.</p><div class="filter" hidden id="insight-filter-control"><label for="insight-filter">Filter components</label><input data-vf-input id="insight-filter" type="search" placeholder="Find a component"><p id="insight-filter-status" role="status"></p></div><div class="table-scroll" role="region" aria-label="Component declarations table" tabindex="0"><table><thead><tr><th scope="col">Component</th>${data.surfaces.map(s=>'<th scope="col">'+escape(s.label)+'</th>').join('')}</tr></thead><tbody>${componentRows}</tbody></table></div></section>
  <section id="packages" class="insight-panel" data-vf-flow data-vf-flow-gap="md"><h2>Package explorer</h2><p>Declared workspace manifest metadata. Export keys may resolve to different conditions and do not count named JavaScript exports.</p><div class="table-scroll" role="region" aria-label="Package manifests table" tabindex="0"><table><thead><tr><th scope="col">Package</th><th scope="col">Version</th><th scope="col">Export keys</th><th scope="col">Publication</th></tr></thead><tbody>${packageRows}</tbody></table></div></section>
  <section id="measurements" data-vf-flow data-vf-flow-gap="md"><h2>Size &amp; history</h2><p>These require an explicitly admitted public measurement projection. No restricted production report is loaded into this site.</p><div data-vf-auto-grid data-vf-auto-grid-gap="md">${[['Authored source','Lexical SLOC and covered bytes'],['Distribution','Packed tarball and unpacked payload'],['Consumer bundles','Raw, gzip and Brotli by scenario'],['Historical comparisons','Compatible observed revision pairs']].map(([label,note])=>'<article class="insight-panel"><h3>'+label+'</h3><p><strong>Not available publicly yet</strong></p><p>'+note+'</p></article>').join('')}</div></section>
  <section id="method" class="insight-panel" data-vf-flow data-vf-flow-gap="sm"><h2>Methodology &amp; limitations</h2><p>Source: public Product Graph and package manifests in the documentation build. Counts describe declared availability, not the result of a test run. No data is fetched at runtime, no private history is included, and missing measurements are never reported as zero.</p><a data-vf-link href="https://github.com/vyrnforge/vyrnforge-ui">View public source repository</a></section></main></div></div></body></html>`;
}

export async function buildPublicInsights(root, channelRoot) {
  const data = projectPublicInsights(discoverProductGraph(root));
  const destination = path.join(channelRoot, 'insights');
  await mkdir(destination, { recursive: true });
  await writeFile(path.join(destination, 'index.html'), renderPublicInsights(data));
  await copyFile(path.join(root, 'apps/docs/public-insights.css'), path.join(destination, 'insights.css'));
  await copyFile(path.join(root, 'apps/docs/public-insights.js'), path.join(destination, 'insights.js'));
}
