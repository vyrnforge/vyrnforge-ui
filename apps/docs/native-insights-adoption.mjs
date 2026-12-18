import {scenarioLabel,scenarioKey,selectScenario,outputBytes,compareRoutes,deltaLabel,fixtureLines,readableBytes,statusLabel,groupLabel} from './component-insights-analysis.mjs';
export const escape = value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const count=new Intl.NumberFormat('en');
export const number=n=>n===null?'Unavailable':count.format(n);
export const exactBytes=n=>n===null?'Unavailable':number(n)+' B';
export const metric=(label,n,detail)=>'<div class="vf-docs-insight-metric"><dt>'+escape(label)+'</dt><dd><span class="vf-docs-insight-value">'+escape(n)+'</span><span class="vf-docs-insight-note">'+escape(detail)+'</span></dd></div>';
export const metrics=items=>'<dl class="vf-docs-insight-metrics">'+items.map(item=>metric(...item)).join('')+'</dl>';
export const bar=(label,n,max,unit='bytes',series=null)=>{
  const text=unit==='bytes'?exactBytes(n):number(n)+' '+unit;
  return '<div class="vf-docs-insight-bar"'+(series?' data-vf-insight-series="'+escape(series)+'"':'')+'><span>'+escape(label)+'</span><meter aria-label="'+escape(label)+'" aria-valuetext="'+escape(text)+'" min="0" max="'+Math.max(1,max)+'" value="'+n+'"></meter><span>'+escape(text)+'</span></div>';
};
export const provenance=stamp=>'<p class="vf-docs-insight-note">'+(stamp.basis==='documentation-build'?'Documentation-build preview (not a packed release benchmark)':stamp.basis==='committed-source'?'Committed component implementation source':'Reviewed public snapshot')+' · <time datetime="'+escape(stamp.measuredAt)+'">'+escape(stamp.measuredAt.slice(0,10))+' UTC</time> · revision <a data-vf-link href="https://github.com/vyrnforge/vyrnforge-ui/commit/'+escape(stamp.revision)+'"><code>'+escape(stamp.revision.slice(0,12))+'</code></a>.</p>';
const option=(value,label,selected)=>'<option value="'+escape(value)+'"'+(selected?' selected':'')+'>'+escape(label)+'</option>';
export function scenarioOptions(rows,surface,row) {
  const candidates=rows.filter(item=>item.surface===surface);
  return candidates.length?candidates.map(item=>option(scenarioKey(item),scenarioLabel(item)+(item.status==='measured'?'':' · '+statusLabel(item.status)),row&&scenarioKey(row)===scenarioKey(item))).join(''):option('','No published observations',true);
}
export function renderNativeControls(insights,id) {
  const rows=insights.bundles?.rows??[],row=selectScenario(rows,insights.surface,'',insights.primaryBundle);
  return '<div class="vf-docs-insight-controls" data-vf-insight-controls hidden><div class="vf-docs-insight-field"><label for="'+escape(id)+'-integration">Integration</label><select data-vf-native-select data-vf-insight-integration id="'+escape(id)+'-integration">'+insights.surfaces.filter(item=>item.entrypoints.length>0).map(item=>option(item.id,item.label,item.id===insights.surface)).join('')+'</select></div><div class="vf-docs-insight-field"><label for="'+escape(id)+'-scenario">Import scenario</label><select data-vf-native-select data-vf-insight-scenario id="'+escape(id)+'-scenario"'+(row?'':' disabled')+'>'+scenarioOptions(rows,insights.surface,row)+'</select></div><div class="vf-docs-insight-field"><label for="'+escape(id)+'-encoding">Output format</label><select data-vf-native-select data-vf-insight-encoding id="'+escape(id)+'-encoding">'+option('gzip','Gzip',true)+option('brotli','Brotli',false)+option('raw','Raw output',false)+'</select></div></div>';
}
export function renderNativeAdoption(insights,row,encoding) {
  const output=outputBytes(row,encoding),format=encoding==='raw'?(row?.minify===false?'non-minified':'minified'):encoding;
  const fixture=fixtureLines(row),comparison=compareRoutes(insights.bundles?.rows??[],row,encoding);
  const cssReduction=comparison&&comparison.root.css>0&&comparison.cssDelta<0?(-comparison.cssDelta/comparison.root.css*100).toFixed(1):null;
  const detail=fixture?'<div class="vf-docs-insight-fixture"><p><strong>Exact measured fixture</strong></p><pre dir="ltr"><code>'+escape(fixture.join('\n'))+'</code></pre><p class="vf-docs-insight-note">Retained-export benchmark, not a complete running application.</p></div>':row?'<p><code>'+escape(row.exports.join(', ')||'Stylesheet only')+'</code> · Exact specifiers absent in older snapshot.</p>':'';
  const compare=comparison?'<section class="vf-docs-insight-comparison" aria-label="Compatible import comparison"><div class="vf-docs-insight-section-heading"><div><h3>Compare import routes</h3><p class="vf-docs-insight-note">Matching exports, build, CSS and peer policy · '+escape(format)+' output.</p></div>'+(cssReduction!==null?'<div class="vf-docs-insight-finding"><strong>'+escape(cssReduction)+'%</strong><span>less CSS via subpath</span></div>':'')+'</div><div class="vf-docs-insight-chart-grid">'+['javascript','css'].map(kind=>'<div class="vf-docs-insight-chart"><strong>'+(kind==='javascript'?'JavaScript':'CSS')+'</strong>'+['root','subpath'].map(route=>bar(route==='root'?'Package root':'Component subpath',comparison[route][kind],Math.max(comparison.root[kind],comparison.subpath[kind]),'bytes',route)).join('')+'<p>'+escape(deltaLabel(kind==='javascript'?comparison.javascriptDelta:comparison.cssDelta))+'</p></div>').join('')+'</div><p class="vf-docs-insight-note">Observed fixture differences, not universal application savings.</p></section>':'<p class="vf-docs-insight-note">No compatible measured root/subpath pair for this selection.</p>';
  return '<div data-vf-docs-size-headline aria-live="polite">'+metrics([['JavaScript · '+format,row?.selection==='stylesheet'?'Not selected':readableBytes(output.javascript),exactBytes(output.javascript)],['CSS · '+format,readableBytes(output.css),exactBytes(output.css)],['Covered source lines',number(insights.source?.sloc??null),insights.source?insights.source.lineStatus+' lexical coverage · all surfaces':'Owned implementation']])+'</div>'+(row?'<div class="vf-docs-insight-scenario-context"><span data-vf-insight-status="'+escape(row.status)+'">'+escape(statusLabel(row.status))+'</span><p class="vf-docs-insight-note">'+escape(scenarioLabel(row))+'</p></div>':'<p>No measured fixture for this integration.</p>')+compare+detail+(row&&insights.bundles?provenance(insights.bundles):'');
}
export function renderNativeDependencies(row) {
  return row?.composition?'<p class="vf-docs-insight-note">Raw emitted output by retained package group, not declared dependencies. Compression cannot be attributed to individual inputs. Unknown packages are grouped; unattributed output includes bundler overhead.</p>'+['javascript','css'].map(kind=>{
    const total=kind==='javascript'?row.jsBytes:row.cssBytes;
    return '<div class="vf-docs-insight-chart"><strong>'+(kind==='javascript'?'JavaScript':'CSS')+' · '+exactBytes(total)+'</strong>'+(kind==='javascript'&&row.selection==='stylesheet'?'<p>JavaScript not selected in this fixture.</p>':row.composition[kind].length?row.composition[kind].slice().sort((a,b)=>b.bytes-a.bytes).map(group=>bar(groupLabel(group.id),group.bytes,total)).join(''):'<p>No retained output bytes.</p>')+'</div>';
  }).join(''):'<p class="vf-docs-insight-note">Retained input attribution is not published for this scenario.</p>';
}
export function renderNativeBundleRows(insights,surface,encoding) {
  const rows=(insights.bundles?.rows??[]).filter(row=>row.surface===surface);
  return rows.length?rows.map(row=>{
    const output=outputBytes(row,encoding);
    return '<tr><th scope="row">'+escape(scenarioLabel(row))+'<div><code>'+escape(row.exports.join(', ')||'Stylesheet')+'</code></div></th><td>'+exactBytes(output.javascript)+'</td><td>'+exactBytes(output.css)+'</td><td>'+escape(statusLabel(row.status))+'</td></tr>';
  }).join(''):'<tr><td colspan="4">No public bundle measurements for this integration.</td></tr>';
}
