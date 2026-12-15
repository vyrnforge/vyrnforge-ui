import { mkdir, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { discoverProductGraph } from '../../tooling/product/discover-product-graph.mjs';
import { documentationFrameworks } from '../../tooling/docs/framework-documentation.mjs';
import { emptyPublicMeasurements, validatePublicMeasurements } from './public-insights-data.mjs';
import { readPublicMeasurements } from './component-insights.mjs';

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

const value = n => n === null ? 'Unavailable' : count.format(n);
const size = n => n === null ? 'Unavailable' : count.format(n) + ' B';
const revisionLink = sha => '<a data-vf-link href="https://github.com/vyrnforge/vyrnforge-ui/commit/'+sha+'"><code>'+sha.slice(0,12)+'</code></a>';
const provenance = (section,basis) => '<p class="note">'+(basis==='documentation-build'?'Documentation-build preview (not a packed release benchmark). ':basis==='committed-source'?'Committed public source. ':'Reviewed public snapshot. ')+'Measured revision '+revisionLink(section.revision)+' · '+escape(section.measuredAt.slice(0,10))+' UTC. This may predate the current documentation build.</p>';
const absent = (label,description) => '<article class="insight-panel" data-vf-flow data-vf-flow-gap="sm"><h3>'+label+'</h3><p><strong>Not available publicly yet</strong></p><p>'+description+'</p></article>';
const sectionTable = (label,headers,rows) => '<div class="table-scroll" role="region" aria-label="'+label+'" tabindex="0"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+escape(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
function renderMeasurements(data,origins) {
  const {source,distribution,bundles,history}=validatePublicMeasurements(data);
  const sourceHtml = source ? '<article class="insight-panel" data-vf-flow data-vf-flow-gap="md"><h3>Authored implementation</h3>'+provenance(source,origins.source)+
    '<div data-vf-auto-grid data-vf-auto-grid-gap="md" class="insight-metrics">'+[
      ['Covered lexical SLOC',value(source.sloc),source.lineStatus+' line coverage'],
      ['Known admitted files',value(source.files),source.unknownPaths?'Partial classification':'Known runtime inventory'],
      ['Covered authored bytes',size(source.bytes),source.byteStatus+' byte coverage'],
    ].map(([label,n,note])=>'<div class="metric"><span>'+label+'</span><strong>'+n+'</strong><p>'+note+'</p></div>').join('')+'</div><p class="note">'+value(source.unknownPaths)+' unclassified repository paths; '+value(source.unavailableLineFiles)+' known runtime files without line coverage; '+value(source.unknownByteFiles)+' known runtime files without byte coverage. Covered subtotals are not complete totals when coverage is partial.</p></article>' : absent('Authored source','Lexical SLOC and covered bytes');
  const packageHtml = distribution ? '<article class="insight-panel" data-vf-flow data-vf-flow-gap="md"><h3>Distribution sizes</h3>'+provenance(distribution)+sectionTable('Measured package sizes',['Package','Version','Status','Tarball','Unpacked payload'],distribution.rows.map(r=>'<tr><th scope="row">'+escape(r.name)+'</th><td>'+escape(r.version??'Unavailable')+'</td><td>'+escape(r.status)+'</td><td class="num">'+size(r.tarballBytes)+'</td><td class="num">'+size(r.payloadBytes)+'</td></tr>'))+'<p class="note">Tarball and unpacked regular-file payload are different observations; neither is a consumer bundle.</p></article>' : absent('Distribution','Packed tarball and unpacked payload');
  const bundleHtml = bundles ? '<article class="insight-panel" data-vf-flow data-vf-flow-gap="md"><h3>Consumer bundle analyzer</h3>'+provenance(bundles,origins.bundles)+'<p>Measured consumer fixtures retain import selection, build format, CSS policy and peer policy. Older reviewed summaries may contain only minified single-component observations. Bytes are per emitted-file compression totals, not combined network transfer.</p><div id="insight-bundle-controls" hidden data-vf-flow data-vf-flow-gap="sm"><div class="filter"><label for="insight-bundle-filter">Filter bundle scenarios</label><input data-vf-input id="insight-bundle-filter" type="search"></div><div class="bundle-pagination"><p id="insight-bundle-status" role="status"></p><button data-vf-button id="insight-bundle-prev" type="button">Previous</button><button data-vf-button id="insight-bundle-next" type="button">Next</button></div></div>'+
    sectionTable('Consumer bundle scenarios',['Component','Surface','Route','Selection / exports','CSS policy','Peers','Status','JS raw','JS gzip','JS Brotli','CSS raw','CSS gzip','CSS Brotli'],bundles.rows.map(r=>'<tr data-insight-bundle><th scope="row">'+escape(r.component.replace(/^component:/u,''))+'</th>'+[r.surface,r.route,r.selection+(r.minify===false?' · Non-minified':' · Minified')+(r.exports.length?' · '+r.exports.join(', '):''),r.cssPolicy,r.peerPolicy,r.status].map(x=>'<td>'+escape(x)+'</td>').join('')+[r.jsBytes,r.jsGzipBytes,r.jsBrotliBytes,r.cssBytes,r.cssGzipBytes,r.cssBrotliBytes].map(n=>'<td class="num">'+size(n)+'</td>').join('')+'</tr>'))+(bundles.rows.length?'':'<p>No admitted scenarios for this public projection.</p>')+'</article>' : absent('Consumer bundles','Raw, gzip and Brotli by scenario');
  const historyHtml = history ? '<article class="insight-panel" data-vf-flow data-vf-flow-gap="md"><h3>Historical source comparison</h3>'+provenance(history)+'<p>Base '+revisionLink(history.baseRevision)+' → head '+revisionLink(history.revision)+'</p>'+(history.status==='measured'?sectionTable('Comparable implementation source',['Base lexical SLOC','Head lexical SLOC','Delta'],['<tr><td>'+value(history.baseSloc)+'</td><td>'+value(history.headSloc)+'</td><td>'+count.format(history.deltaSloc)+'</td></tr>']):'<p><strong>Comparable lexical observations unavailable.</strong> No change value is inferred.</p>')+'</article>' : absent('Historical comparisons','Compatible observed revision pairs');
  return sourceHtml+packageHtml+bundleHtml+historyHtml;
}

export function renderPublicInsights(data, measurements=emptyPublicMeasurements(), origins={}) {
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
  <section id="measurements" data-vf-flow data-vf-flow-gap="md"><h2>Size &amp; history</h2><p>Committed-source and documentation-build measurements, plus reviewed public snapshots where available. Each observation retains its measured revision; missing data is never a zero.</p>${renderMeasurements(measurements,origins)}</section>
  <section id="method" class="insight-panel" data-vf-flow data-vf-flow-gap="sm"><h2>Methodology &amp; limitations</h2><p>Source: public Product Graph and package manifests in the documentation build. Counts describe declared availability, not the result of a test run. Public build measurements reuse the existing measurement architecture and narrow field allowlist. Bundle previews use isolated copies of built Web/React packages and frozen workspace dependencies, not installed npm releases. Reviewed historical and packed distribution observations remain separate. No data is fetched at runtime, no private history is included, and missing measurements are never reported as zero.</p><a data-vf-link href="https://github.com/vyrnforge/vyrnforge-ui">View public source repository</a></section></main></div></div></body></html>`;
}

export async function buildPublicInsights(root, channelRoot, graph = discoverProductGraph(root), reviewedMeasurements = null, origins = {}) {
  const data = projectPublicInsights(graph);
  const measurements = reviewedMeasurements ?? await readPublicMeasurements(root);
  const destination = path.join(channelRoot, 'insights');
  await mkdir(destination, { recursive: true });
  await writeFile(path.join(destination, 'index.html'), renderPublicInsights(data,measurements,origins));
  await copyFile(path.join(root, 'apps/docs/public-insights.css'), path.join(destination, 'insights.css'));
  await copyFile(path.join(root, 'apps/docs/public-insights.js'), path.join(destination, 'insights.js'));
}
