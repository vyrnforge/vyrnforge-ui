// Documentation-only comparison semantics, shared by Native Web and React.
const encodingKeys = {raw:'Bytes',gzip:'GzipBytes',brotli:'BrotliBytes'};
const selections = {'representative-named-export':'Representative export','native-public-behavior-exports':'Native behavior exports','all-named-runtime-exports':'All named runtime exports',stylesheet:'Stylesheet only','compound-facet-exports':'Compound component facets','class-and-registration-export':'Class and registration','combined-representative-exports':'Combined component exports','combined-style-exports':'Combined styles'};
const policies = {'automatic-browser-css':'Automatic browser CSS','no-explicit-css':'No explicit CSS import','explicit-web-css':'Explicit Web stylesheet','explicit-css-only':'Stylesheet only','explicit-foundation-and-component-css':'Foundation and component CSS'};
export function scenarioLabel(row) {
  return [row.route==='root'?'Package root':'Component subpath',selections[row.selection]??row.selection,
    policies[row.cssPolicy]??row.cssPolicy,row.peerPolicy==='external'?'Selected peers external':row.peerPolicy==='included'?'Peers included':'Peer policy not applicable',row.minify===false?'Non-minified':'Minified'].join(' · ');
}
export function outputBytes(row,encoding) {
  const suffix=encodingKeys[encoding];
  if (!row || row.status!=='measured' || !suffix) return {javascript:null,css:null};
  return {javascript:['stylesheet','combined-style-exports'].includes(row.selection)?null:row['js'+suffix],css:row['css'+suffix]};
}
const identity = row=>JSON.stringify([row.component,row.surface,row.selection,row.cssPolicy,row.peerPolicy,row.minify??true,row.scenarioVersion??1,row.stylesheets??null,[...row.exports].sort()]);
// Input must be a single validated report section. Public v1/v2 admit only
// canonical version-1 minified scenarios. Never join different revisions.
export function compareRoutes(rows,selected,encoding) {
  if (!selected || selected.status!=='measured' || selected.selection==='stylesheet') return null;
  const matching=rows.filter(row=>row.status==='measured'&&identity(row)===identity(selected));
  const roots=matching.filter(row=>row.route==='root'), subs=matching.filter(row=>row.route==='subpath');
  if (roots.length!==1||subs.length!==1) return null;
  if(roots[0].imports||subs[0].imports) {
    const a=roots[0].imports,b=subs[0].imports;
    if(!a||!b||a.length!==b.length||a.some((item,i)=>!b[i].specifier.startsWith(item.specifier+'/')||
      JSON.stringify([...item.exports].sort())!==JSON.stringify([...b[i].exports].sort()))) return null;
  }
  const root=outputBytes(roots[0],encoding), subpath=outputBytes(subs[0],encoding);
  if ([root.javascript,root.css,subpath.javascript,subpath.css].some(n=>!Number.isSafeInteger(n)||n<0)) return null;
  return {root,subpath,javascriptDelta:subpath.javascript-root.javascript,cssDelta:subpath.css-root.css};
}
export function deltaLabel(n) {
  return n===0?'No difference':new Intl.NumberFormat('en').format(Math.abs(n))+' B '+(n<0?'less via subpath':'more via subpath');
}

// Stable across SSR serialization; never depend on shared object references.
export function scenarioKey(row) {
  return row.scenarioId??JSON.stringify([identity(row),row.route]);
}
export function selectScenario(rows,surface,key,preferred) {
  const candidates=rows.filter(row=>row.surface===surface);
  return candidates.find(row=>scenarioKey(row)===key) ??
    candidates.find(row=>preferred&&scenarioKey(row)===scenarioKey(preferred)) ??
    candidates.find(row=>row.route==='subpath'&&row.status==='measured'&&row.minify!==false&&row.peerPolicy!=='included') ??
    candidates.find(row=>row.status==='measured')??candidates[0]??null;
}
export function fixtureLines(row) {
  if(!row?.imports||!row.stylesheets) return null;
  let index=0;
  return [...row.imports.map(item=>'export { '+item.exports.map(name=>name+' as selected'+index++).join(', ')+' } from '+JSON.stringify(item.specifier)+';'),
    ...row.stylesheets.map(specifier=>'import '+JSON.stringify(specifier)+';')];
}
export function readableBytes(n) {
  if(n===null) return 'Unavailable';
  if(n>=1024*1024) return (n/(1024*1024)).toFixed(2)+' MiB';
  if(n>=1024) return (n/1024).toFixed(2)+' KiB';
  return new Intl.NumberFormat('en').format(n)+' B';
}
export function statusLabel(status) {
  return ({measured:'Measured',partial:'Partial coverage',failed:'Measurement failed',unsupported:'Unsupported scenario',notApplicable:'Not applicable',missing:'Not measured',unavailable:'Not published'})[status]??'Not published';
}
export function groupLabel(id) {
  return ({web:'Native Web',react:'React',angular:'Angular',vue:'Vue',elements:'Custom Elements',core:'Core',shared:'Shared implementation',notApplicable:'No exclusive surface',
    foundation:'Foundation',tokens:'Tokens',styling:'CSS & styling',componentShared:'Shared component',framework:'Framework implementation',behavior:'Behavior',catalog:'Runtime catalog',packageRuntime:'Package runtime',runtimeAsset:'Runtime assets',
    'other-retained':'Other retained inputs',fixture:'Measurement fixture',unattributed:'Unattributed output'})[id]??id;
}
export function frameworkObservations(insights) {
  return insights.surfaces.map(surface=>{
    const rows=(insights.bundles?.rows??[]).filter(row=>row.surface===surface.id);
    const selected=selectScenario(rows,surface.id,null,insights.primaryBundle);
    const source=insights.source?.breakdown?.find(group=>group.dimension==='surface'&&group.id===surface.id)??null;
    return {surface,selected,source,status:surface.entrypoints.length===0?'Not declared':selected?statusLabel(selected.status):'Not measured'};
  });
}
