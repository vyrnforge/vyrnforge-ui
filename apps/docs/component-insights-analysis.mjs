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
  return {javascript:row.selection==='stylesheet'?null:row['js'+suffix],css:row['css'+suffix]};
}
const identity = row=>JSON.stringify([row.component,row.surface,row.selection,row.cssPolicy,row.peerPolicy,row.minify??true,row.scenarioVersion??1,row.stylesheets??null,[...row.exports].sort()]);
// Input must be a single validated report section. Public v1/v2 admit only
// canonical version-1 minified scenarios. Never join different revisions.
export function compareRoutes(rows,selected,encoding) {
  if (!selected || selected.status!=='measured' || selected.selection==='stylesheet') return null;
  const matching=rows.filter(row=>row.status==='measured'&&identity(row)===identity(selected));
  const roots=matching.filter(row=>row.route==='root'), subs=matching.filter(row=>row.route==='subpath');
  if (roots.length!==1||subs.length!==1) return null;
  const root=outputBytes(roots[0],encoding), subpath=outputBytes(subs[0],encoding);
  if ([root.javascript,root.css,subpath.javascript,subpath.css].some(n=>!Number.isSafeInteger(n)||n<0)) return null;
  return {root,subpath,javascriptDelta:subpath.javascript-root.javascript,cssDelta:subpath.css-root.css};
}
export function deltaLabel(n) {
  return n===0?'No difference':new Intl.NumberFormat('en').format(Math.abs(n))+' B '+(n<0?'less via subpath':'more via subpath');
}
