import { mkdir, writeFile, copyFile, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { discoverProductGraph } from './build-support/product-documentation.mjs';
import { documentationFrameworks } from './build-support/framework-documentation.mjs';
import { emptyPublicMeasurements, validatePublicMeasurements } from './public-insights-data.mjs';
import { readPublicMeasurements, primaryBundleObservation } from './component-insights.mjs';
import { scenarioLabel, statusLabel, outputBytes, readableBytes, groupLabel } from './component-insights-analysis.mjs';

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
const provenance = (section,basis) => '<p class="note">'+(basis==='documentation-build'?'Documentation-build preview (not a packed release benchmark). ':basis==='committed-source'?'Committed component implementation source. ':'Reviewed public snapshot. ')+'Measured revision '+revisionLink(section.revision)+' · '+escape(section.measuredAt.slice(0,10))+' UTC. This may predate the current documentation build.</p>';
const absent = (label,description) => '<article class="insight-panel" data-vf-flow data-vf-flow-gap="sm"><h3>'+label+'</h3><p><strong>Not available publicly yet</strong></p><p>'+description+'</p></article>';
const sectionTable = (label,headers,rows) => '<div class="table-scroll" role="region" aria-label="'+label+'" tabindex="0"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+escape(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';

// The comparison explorer uses only one validated public report. A row always
// retains its exact fixture identity; different components are not ranked.
const option=(v,label)=>'<option value="'+escape(v)+'">'+escape(label)+'</option>';
const select=(id,label,choices)=>'<div class="insight-field"><label for="'+id+'">'+label+'</label><select data-vf-native-select id="'+id+'">'+choices.map(([v,title])=>option(v,title)).join('')+'</select></div>';
const subjectName=(id,components)=>components.find(item=>'component:'+item.id===id)?.title??
  ({'composition:button-tabs-dialog':'Button + Tabs + Dialog','composition:tabs-dialog':'Tabs + Dialog','foundation:tokens.css':'Token stylesheet','foundation:foundation.css':'Foundation stylesheet'})[id]??id.replace(/^component:/u,'');
function costCell(component,surface,measurements,links) {
  if(!component.surfaces.includes(surface.id)) return '<td data-explorer-surface="'+escape(surface.id)+'">Not declared</td>';
  const rows=(measurements.bundles?.rows??[]).filter(row=>row.component==='component:'+component.id&&row.surface===surface.id);
  const primary=primaryBundleObservation(rows,surface.id);
  const observed=primary?outputBytes(primary,'gzip'):null;
  const href=links?.[component.id]?.[surface.id];
  const link=href?'<a data-vf-link href="'+escape(href)+'">Open component Insights</a>':'';
  return '<td data-explorer-surface="'+escape(surface.id)+'">'+(observed?
    '<div class="insight-component-values"><span>JS <strong>'+escape(observed.javascript===null?'Not selected':readableBytes(observed.javascript))+'</strong></span><span>CSS <strong>'+escape(readableBytes(observed.css))+'</strong></span></div><small>'+escape(scenarioLabel(primary))+'</small>':
    '<span>'+escape(rows.length?rows.map(row=>statusLabel(row.status)).filter((item,i,all)=>all.indexOf(item)===i).join(' / '):'Not measured')+'</span>')+link+'</td>';
}
function bundleControls(surfaces) {
  return '<div id="insight-bundle-controls" hidden data-vf-flow data-vf-flow-gap="sm"><div class="insight-explorer-controls"><div class="insight-field"><label for="insight-bundle-filter">Filter bundle scenarios</label><input data-vf-input id="insight-bundle-filter" type="search" placeholder="Component or fixture"></div>'+
    select('insight-bundle-surface','Integration',[['all','All integrations'],...surfaces.map(s=>[s.id,s.label])])+
    select('insight-bundle-route','Import route',[['all','All routes'],['root','Package root'],['subpath','Component subpath']])+
    select('insight-bundle-build','Build format',[['all','All builds'],['true','Minified'],['false','Non-minified']])+
    select('insight-bundle-peer','Peer policy',[['all','All peer policies'],['external','Selected peers external'],['included','Peers included'],['notApplicable','Not applicable']])+
    select('insight-bundle-encoding','Output format',[['gzip','Gzip'],['brotli','Brotli'],['raw','Raw output']])+'</div><div class="bundle-pagination"><p id="insight-bundle-status" role="status"></p><button data-vf-button id="insight-bundle-prev" type="button">Previous</button><button data-vf-button id="insight-bundle-next" type="button">Next</button></div></div>';
}
function scenarioRow(row,components) {
  const cell=(kind,encoding,n)=>'<td class="num" data-bundle-format="'+encoding+'">'+escape(kind==='javascript'&&['stylesheet','combined-style-exports'].includes(row.selection)?'Not selected':size(n))+'</td>';
  const fixture=row.imports||row.stylesheets?'<details><summary>Exact imports</summary>'+[...(row.imports??[]).map(i=>i.specifier+' · '+i.exports.join(', ')),...(row.stylesheets??[])].map(line=>'<code>'+escape(line)+'</code>').join('')+'</details>':'';
  return '<tr data-insight-bundle data-surface="'+escape(row.surface)+'" data-route="'+escape(row.route)+'" data-build="'+String(row.minify!==false)+'" data-peer="'+escape(row.peerPolicy)+'"><th scope="row">'+escape(subjectName(row.component,components))+'</th><td>'+escape(groupLabel(row.surface))+'</td><td>'+escape(scenarioLabel(row))+fixture+'</td><td>'+escape(statusLabel(row.status))+'</td>'+
    cell('javascript','raw',row.jsBytes)+cell('javascript','gzip',row.jsGzipBytes)+cell('javascript','brotli',row.jsBrotliBytes)+cell('css','raw',row.cssBytes)+cell('css','gzip',row.cssGzipBytes)+cell('css','brotli',row.cssBrotliBytes)+'</tr>';
}
function bundleTable(rows,components) {
  const header=(label,encoding)=>'<th scope="col" data-bundle-format="'+encoding+'">'+label+'</th>';
  return '<div class="table-scroll" role="region" aria-label="Consumer bundle scenarios" tabindex="0"><table><thead><tr><th scope="col">Component or fixture</th><th scope="col">Integration</th><th scope="col">Scenario</th><th scope="col">Status</th>'+header('JS raw','raw')+header('JS gzip','gzip')+header('JS Brotli','brotli')+header('CSS raw','raw')+header('CSS gzip','gzip')+header('CSS Brotli','brotli')+'</tr></thead><tbody>'+rows.map(row=>scenarioRow(row,components)).join('')+'</tbody></table></div>';
}

function renderMeasurements(data,origins,catalog) {
  const {source,distribution,bundles,history}=validatePublicMeasurements(data);
  const sourceHtml = source ? '<article class="insight-panel" data-vf-flow data-vf-flow-gap="md"><h3>Authored implementation</h3>'+provenance(source,origins.source)+
    '<div data-vf-auto-grid data-vf-auto-grid-gap="md" class="insight-metrics">'+[
      ['Covered lexical SLOC',value(source.sloc),source.lineStatus+' line coverage'],
      ['Known admitted files',value(source.files),source.unknownPaths?'Partial classification':'Known measured component inventory'],
      ['Covered authored bytes',size(source.bytes),source.byteStatus+' byte coverage'],
    ].map(([label,n,note])=>'<div class="metric"><span>'+label+'</span><strong>'+n+'</strong><p>'+note+'</p></div>').join('')+'</div><p class="note">'+value(source.unknownPaths)+' unclassified paths in measured scope; '+value(source.unavailableLineFiles)+' known runtime files without line coverage; '+value(source.unknownByteFiles)+' known runtime files without byte coverage. Covered subtotals are not complete totals when coverage is partial.</p></article>' : absent('Authored source','Lexical SLOC and covered bytes');
  const packageHtml = distribution ? '<article class="insight-panel" data-vf-flow data-vf-flow-gap="md"><h3>Distribution sizes</h3>'+provenance(distribution)+sectionTable('Measured package sizes',['Package','Version','Status','Tarball','Unpacked payload'],distribution.rows.map(r=>'<tr><th scope="row">'+escape(r.name)+'</th><td>'+escape(r.version??'Unavailable')+'</td><td>'+escape(r.status)+'</td><td class="num">'+size(r.tarballBytes)+'</td><td class="num">'+size(r.payloadBytes)+'</td></tr>'))+'<p class="note">Tarball and unpacked regular-file payload are different observations; neither is a consumer bundle.</p></article>' : absent('Distribution','Packed tarball and unpacked payload');
  const bundleHtml = bundles ? '<article class="insight-panel" data-vf-flow data-vf-flow-gap="md"><h3>Consumer bundle analyzer</h3>'+provenance(bundles,origins.bundles)+'<p>Explore single components, compound selections, combined fixtures and foundation styles. Each row retains its own selection, build, CSS and peer policy. Different component functionality is not a performance ranking. Compression totals sum separately emitted files.</p>'+bundleControls(catalog.surfaces)+bundleTable(bundles.rows,catalog.components)+(bundles.rows.length?'':'<p>No admitted scenarios for this public projection.</p>')+'</article>' : absent('Consumer bundles','Raw, gzip and Brotli by scenario');
  const historyHtml = history ? '<article class="insight-panel" data-vf-flow data-vf-flow-gap="md"><h3>Historical source comparison</h3>'+provenance(history)+'<p>Base '+revisionLink(history.baseRevision)+' → head '+revisionLink(history.revision)+'</p>'+(history.status==='measured'?sectionTable('Comparable implementation source',['Base lexical SLOC','Head lexical SLOC','Delta'],['<tr><td>'+value(history.baseSloc)+'</td><td>'+value(history.headSloc)+'</td><td>'+count.format(history.deltaSloc)+'</td></tr>']):'<p><strong>Comparable lexical observations unavailable.</strong> No change value is inferred.</p>')+'</article>' : absent('Historical comparisons','Compatible observed revision pairs');
  return sourceHtml+packageHtml+bundleHtml+historyHtml;
}

export function renderPublicInsights(data, measurements=emptyPublicMeasurements(), origins={}, links={}) {
  const number = n => count.format(n);
  validatePublicMeasurements(measurements);
  const measuredRows=(measurements.bundles?.rows??[]).filter(row=>row.status==='measured');
  const measuredOwners=new Set(measuredRows.filter(row=>row.component.startsWith('component:')).map(row=>row.component));
  const cards = [
    ['Covered lexical SLOC',measurements.source?.sloc??null,measurements.source?'Authored runtime · '+measurements.source.lineStatus+' coverage':'Not measured'],
    ['Measured components',measurements.bundles?measuredOwners.size:null,'At least one observed consumer fixture'],
    ['Measured scenarios',measurements.bundles?measuredRows.length:null,'Separate fixture observations, not additive costs'],
    ['Declared components',data.components.length,'Unique component identities with entrypoints'],
  ];
  const cardHtml = cards.map(([label,value,note]) => '<article class="insight-panel metric"><span>'+escape(label)+'</span><strong>'+escape(value===null?'Unavailable':number(value))+'</strong><p>'+escape(note)+'</p></article>').join('');
  const surfaceRows = data.surfaces.map(s => {
    const measured = new Set(measuredRows.filter(row=>row.surface===s.id&&data.components.some(owner=>'component:'+owner.id===row.component&&owner.surfaces.includes(s.id))).map(row=>row.component)).size;
    const maximum=Math.max(1,data.components.length);
    const bar=(label,n,kind)=>'<div class="insight-coverage-bar" data-insight-series="'+kind+'"><span>'+label+'</span><strong>'+number(n)+' / '+number(data.components.length)+'</strong><meter aria-label="'+escape(s.label+' '+label.toLowerCase())+'" min="0" max="'+maximum+'" value="'+n+'"></meter></div>';
    return '<tr><th scope="row">'+escape(s.label)+'</th><td>'+bar('Declared',s.components,'declared')+'</td><td>'+(measurements.bundles?bar('Measured',measured,'measured'):'<span class="note">Not measured</span>')+'</td></tr>';
  }).join('');
  const packageRows = data.packages.map(p => '<tr><th scope="row">'+escape(p.name)+'</th><td>'+escape(p.version ?? 'Unavailable')+'</td><td class="num">'+number(p.exportKeys)+'</td><td>'+escape(p.publication)+'</td></tr>').join('');
  const componentRows = data.components.map(c => {
    const source=measurements.source?.components?.find(row=>row.component==='component:'+c.id);
    return '<tr data-insight-component><th scope="row">'+escape(c.title)+'</th><td class="num">'+escape(value(source?.sloc??null))+'<small>'+escape(source?source.lineStatus+' coverage':'Not measured')+'</small></td>'+data.surfaces.map(s=>costCell(c,s,measurements,links)).join('')+'</tr>';
  }).join('');
  return `<!doctype html><html lang="en" data-vf-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="description" content="Explore VyrnForge's public component and package declarations."><title>Insights · VyrnForge</title><link rel="stylesheet" href="../../assets/vyrnforge-web/styles.css"><link rel="stylesheet" href="./insights.css"><script defer src="./insights.js"></script></head><body>
  <a class="skip" href="#main">Skip to content</a>
  <div data-vf-app-shell class="insight-shell">
  <header data-vf-app-shell-header class="insight-header"><a data-vf-link class="insight-brand" href="../native-web/">VyrnForge <span>Insights</span></a><nav aria-label="Documentation surfaces" data-vf-flow data-vf-flow-direction="inline" data-vf-flow-wrap="wrap" data-vf-flow-gap="md"><a data-vf-link href="../native-web/">Native Web</a><a data-vf-link href="../react/">React</a><a data-vf-link href="./" aria-current="page">Insights</a></nav><div class="theme-control"><label for="insight-theme">Theme</label><select data-vf-native-select id="insight-theme"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></div></header>
  <div data-vf-app-shell-body class="insight-body"><aside data-vf-app-shell-navigation class="insight-nav"><nav data-vf-side-nav aria-label="Insights sections"><ul data-vf-side-nav-list>${[['overview','Overview'],['coverage','Framework coverage'],['components','Component explorer'],['packages','Package explorer'],['measurements','Size & history'],['method','Methodology']].map(([id,title],index)=>'<li data-vf-side-nav-item><a data-vf-side-nav-link href="#'+id+'"><span class="insight-nav-index" aria-hidden="true">'+String(index+1).padStart(2,'0')+'</span>'+title+'</a></li>').join('')}</ul></nav></aside>
  <main id="main" data-vf-app-shell-main tabindex="-1" data-vf-flow data-vf-flow-gap="xl">
  <section id="overview" data-vf-flow data-vf-flow-gap="md"><div class="insight-overview-heading"><div><p class="eyebrow">Library intelligence · Public overview</p><h1>VyrnForge Insights</h1><p class="intro">Explore what it costs to adopt VyrnForge, compare components and inspect the evidence behind each measurement.</p></div><div class="insight-overview-actions"><a data-vf-link href="#components">Explore components</a><a data-vf-link href="#measurements">Analyze bundles</a></div></div><div data-vf-auto-grid data-vf-auto-grid-gap="md" class="insight-metrics">${cardHtml}</div>${measurements.source?provenance(measurements.source,origins.source):''}${measurements.bundles?provenance(measurements.bundles,origins.bundles):''}<p class="note">Declaration coverage is not verified framework support, accessibility compliance, package publication or production readiness.</p></section>
  <section id="coverage" class="insight-panel" data-vf-flow data-vf-flow-gap="md"><div class="insight-section-heading"><div><p class="eyebrow">Coverage</p><h2>Framework coverage</h2></div><span class="note">Declared vs. measured owners</span></div><p>Both bars use the same total of unique component identities. Measured means at least one published consumer fixture, not verified support. Owners can appear in several integrations.</p><div class="table-scroll" role="region" aria-label="Framework coverage table" tabindex="0"><table><thead><tr><th scope="col">Integration</th><th scope="col">Declared entrypoints</th><th scope="col">Measured fixtures</th></tr></thead><tbody>${surfaceRows}</tbody></table></div></section>
  <section id="components" class="insight-panel" data-vf-flow data-vf-flow-gap="md"><div class="insight-section-heading"><div><p class="eyebrow">Adoption</p><h2>Component explorer</h2></div><span class="note">Default fixtures · gzip</span></div><p>Find an owned component and inspect its measured default fixture for the chosen integration. JS and CSS are shown separately in gzip; exact fixture policies differ and do not form a ranking. Source is exclusive owned implementation across all integrations.</p><div class="insight-explorer-controls" hidden id="insight-filter-control"><div class="insight-field"><label for="insight-filter">Filter components</label><input data-vf-input id="insight-filter" type="search" placeholder="Find a component"></div>${select('insight-component-surface','Component integration',[['all','All integrations'],...data.surfaces.map(s=>[s.id,s.label])])}<p id="insight-filter-status" role="status"></p></div><div class="table-scroll" role="region" aria-label="Component declarations table" tabindex="0"><table><thead><tr><th scope="col">Component</th><th scope="col">Owned SLOC</th>${data.surfaces.map(s=>'<th scope="col" data-explorer-surface="'+escape(s.id)+'">'+escape(s.label)+'</th>').join('')}</tr></thead><tbody>${componentRows}</tbody></table></div></section>
  <section id="packages" class="insight-panel" data-vf-flow data-vf-flow-gap="md"><div class="insight-section-heading"><div><p class="eyebrow">Distribution</p><h2>Package explorer</h2></div></div><p>Declared workspace manifest metadata. Export keys may resolve to different conditions and do not count named JavaScript exports.</p><div class="table-scroll" role="region" aria-label="Package manifests table" tabindex="0"><table><thead><tr><th scope="col">Package</th><th scope="col">Version</th><th scope="col">Export keys</th><th scope="col">Publication</th></tr></thead><tbody>${packageRows}</tbody></table></div></section>
  <section id="measurements" data-vf-flow data-vf-flow-gap="md"><div class="insight-section-heading"><div><p class="eyebrow">Measurement</p><h2>Size &amp; history</h2></div></div><p>Committed-source and documentation-build measurements, plus reviewed public snapshots where available. Each observation retains its measured revision; missing data is never a zero.</p>${renderMeasurements(measurements,origins,data)}</section>
  <section id="method" class="insight-panel" data-vf-flow data-vf-flow-gap="sm"><h2>Methodology &amp; limitations</h2><p>Source: public Product Graph and package manifests in the documentation build. Counts describe declared availability, not the result of a test run. Public build measurements reuse the existing measurement architecture and narrow field allowlist. Bundle previews use isolated copies of built workspace packages and frozen workspace dependencies, not installed npm releases. Angular and Vue peer-included closures are not measured by this preview; Angular APF observations are pre-linker import fixtures. Reviewed historical and packed distribution observations remain separate. No data is fetched at runtime, no private history is included, and missing measurements are never reported as zero.</p><a data-vf-link href="https://github.com/vyrnforge/vyrnforge-ui">View public source repository</a></section></main></div></div></body></html>`;
}

export async function buildPublicInsights(root, channelRoot, graph = discoverProductGraph(root), reviewedMeasurements = null, origins = {}) {
  const data = projectPublicInsights(graph);
  const measurements = reviewedMeasurements ?? await readPublicMeasurements(root);
  const destination = path.join(channelRoot, 'insights');
  await mkdir(destination, { recursive: true });
  // The site manifests and emitted files are the authority for reachable
  // guides; never infer a documented route merely from a declared entrypoint.
  const links={};
  const native=JSON.parse(await readFile(path.join(channelRoot,'site-manifest.json'),'utf8'));
  const react=JSON.parse(await readFile(path.join(channelRoot,'react/site-manifest.json'),'utf8'));
  const nativeRoutes=new Set(native.pages.map(page=>page.slug)), reactRoutes=new Set(react.routes.map(page=>page.route));
  for(const component of data.components) {
    const route='components/'+component.id+'/';
    if(!/^[a-z0-9-]+$/u.test(component.id)) continue;
    const candidates=[['web','native-web',nativeRoutes],['react','react',reactRoutes]];
    for(const [surface,folder,routes] of candidates) {
      if(!routes.has(route)||!component.surfaces.includes(surface)) continue;
      const emitted=path.join(channelRoot,folder,route,'index.html');
      if(!(await stat(emitted)).isFile()) continue;
      (links[component.id]??={})[surface]='../'+folder+'/'+route+(surface==='react'?'#studio-insights':'#component-insights');
    }
  }
  await writeFile(path.join(destination, 'index.html'), renderPublicInsights(data,measurements,origins,links));
  await copyFile(path.join(root, 'apps/docs/public-insights.css'), path.join(destination, 'insights.css'));
  await copyFile(path.join(root, 'apps/docs/public-insights.js'), path.join(destination, 'insights.js'));
}
