// Explicit publication contract. No graph, raw report, history anchor, attempt
// identifier, evidence digest, file path, dependency record, or free-text
// diagnostics are admitted. The Pages build accepts only this reviewed shape.
const fail = () => { throw new Error('Invalid public Insights measurement summary'); };
const keys = (value, expected) => {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== expected.length || expected.some(key=>!Object.hasOwn(value,key))) fail();
};
const integer = n => Number.isSafeInteger(n) && n >= 0;
const nullableCount = n => n === null || integer(n);
const revision = n => typeof n === 'string' && /^[a-f0-9]{40}$/u.test(n);
const timestamp = n => typeof n === 'string' && Number.isFinite(Date.parse(n)) && new Date(n).toISOString() === n;
const oneOf = (n, values) => values.includes(n);
const packages = ['core','web','icons','react','angular','vue','elements'].map(n => '@vyrnforge/' + n);
const surfaces = ['web','react','angular','vue','elements'];
const selections = ['representative-named-export','native-public-behavior-exports','all-named-runtime-exports','stylesheet'];
const cssPolicies = ['automatic-browser-css','no-explicit-css','explicit-web-css','explicit-css-only'];
const statuses = ['measured','unavailable'];
const extendedStatuses = [...statuses,'partial','failed','unsupported','notApplicable','missing'];
const extendedSelections = [...selections,'compound-facet-exports','class-and-registration-export','combined-representative-exports','combined-style-exports'];
const extendedCssPolicies = [...cssPolicies,'explicit-foundation-and-component-css'];
export const compositionGroups = [...packages,'react','react-dom','scheduler','tslib','other-retained','fixture','unattributed'];
const sourceSurfaces = [...surfaces,'core','shared','notApplicable'];
const sourceCategories = ['foundation','tokens','styling','componentShared','framework','behavior','catalog','packageRuntime','runtimeAsset'];
const publicSpecifier = value => typeof value==='string' && value.length<=240 &&
  packages.some(name=>value===name||value.startsWith(name+'/')) &&
  /^@vyrnforge\/[a-z0-9-]+(?:\/[a-z0-9./-]+)?$/u.test(value) &&
  value.split('/').every(part=>part&&part!=='.'&&part!=='..');
const exportName = n=>typeof n==='string'&&/^[A-Za-z_$][A-Za-z0-9_$]{0,150}$/u.test(n);
const subjectId = value => componentId(value)||['composition:button-tabs-dialog','composition:tabs-dialog','foundation:tokens.css','foundation:foundation.css'].includes(value);
const coverage = ['measured','partial','notApplicable'];
const sourceCountKeys = ['files','sloc','bytes','lineStatus','byteStatus','unavailableLineFiles','unknownByteFiles'];
const sourceKeys = ['revision','measuredAt','unknownPaths',...sourceCountKeys];
const componentId = value => typeof value === 'string' && /^component:[a-z0-9][a-z0-9-]{0,100}$/u.test(value);
function sourceCounts(s, unknownPaths) {
  if (![s.files,s.unavailableLineFiles,s.unknownByteFiles].every(integer) ||
      !nullableCount(s.sloc) || !integer(s.bytes) || !oneOf(s.lineStatus,coverage) ||
      !oneOf(s.byteStatus,['measured','partial']) || s.unavailableLineFiles > s.files || s.unknownByteFiles > s.files ||
      (s.lineStatus === 'measured' && (s.sloc === null || unknownPaths || s.unavailableLineFiles)) ||
      (s.lineStatus === 'notApplicable' && s.sloc !== null) ||
      (s.byteStatus === 'measured' && s.unknownByteFiles)) fail();
}
const deltaKeys = ['status','baseSloc','headSloc','deltaSloc'];
function lexicalDelta(h) {
  if (!oneOf(h.status,statuses) ||
      (h.status === 'measured' ? (!integer(h.baseSloc) || !integer(h.headSloc) ||
      h.deltaSloc !== h.headSloc - h.baseSloc) :
      [h.baseSloc,h.headSloc,h.deltaSloc].some(n=>n!==null))) fail();
}
function stamp(row) { if (!revision(row.revision) || !timestamp(row.measuredAt)) fail(); }
function rows(section, limit, validate, identity) {
  if (!Array.isArray(section.rows) || section.rows.length > limit) fail();
  section.rows.forEach(validate);
  if (new Set(section.rows.map(identity)).size !== section.rows.length) fail();
}
function distribution(row) {
  keys(row,['name','version','status','tarballBytes','payloadBytes']);
  if (!packages.includes(row.name) || !oneOf(row.status,statuses) ||
      (row.version !== null && (typeof row.version !== 'string' || !/^\d+\.\d+\.\d+(?:[-+][a-zA-Z0-9.-]+)*$/u.test(row.version)))) fail();
  const values = [row.tarballBytes,row.payloadBytes];
  if (row.status === 'measured' ? (!row.version || !values.every(integer) || row.tarballBytes === 0) :
    (row.version !== null || values.some(n => n !== null))) fail();
}
function bundle(row,extended=false) {
  keys(row,['component','surface','selection','route','cssPolicy','peerPolicy','exports','status','jsBytes','jsGzipBytes','jsBrotliBytes','cssBytes','cssGzipBytes','cssBrotliBytes',...(extended?['scenarioId','scenarioVersion','minify','imports','stylesheets','composition']:[])]);
  if (extended) {
    if (row.scenarioVersion!==1||typeof row.minify!=='boolean'||
        row.scenarioId!==[row.component,row.surface,row.selection,row.route,row.peerPolicy,row.minify?'minified':'nonminified',row.cssPolicy].join(':')||
        !Array.isArray(row.imports)||row.imports.length>50||!Array.isArray(row.stylesheets)||row.stylesheets.length>50||
        row.stylesheets.some(s=>!publicSpecifier(s)||!s.endsWith('.css'))||new Set(row.stylesheets).size!==row.stylesheets.length) fail();
    for(const item of row.imports) {
      keys(item,['specifier','exports']);
      if(!publicSpecifier(item.specifier)||!Array.isArray(item.exports)||!item.exports.length||item.exports.length>500||
          item.exports.some(n=>!exportName(n))||new Set(item.exports).size!==item.exports.length) fail();
    }
    if(!row.imports.length&&!row.stylesheets.length) fail();
    if(!Array.isArray(row.exports)||JSON.stringify([...new Set(row.imports.flatMap(item=>item.exports))].sort())!==JSON.stringify([...row.exports].sort())) fail();
    if(row.status==='measured') {
      keys(row.composition,['javascript','css']);
      for(const [kind,total] of [['javascript',row.jsBytes],['css',row.cssBytes]]) {
        const groups=row.composition[kind];
        rows({rows:groups},compositionGroups.length,group=>{
          keys(group,['id','bytes']);
          if(!compositionGroups.includes(group.id)||!integer(group.bytes)) fail();
        },group=>group.id);
        if(groups.reduce((sum,group)=>sum+group.bytes,0)!==total) fail();
      }
    } else if(row.composition!==null) fail();
  }
  if (typeof row.component !== 'string' || !(extended?subjectId(row.component):componentId(row.component)) ||
      !oneOf(row.surface,surfaces) || !oneOf(row.selection,extended?extendedSelections:selections) || !oneOf(row.route,['root','subpath']) ||
      !oneOf(row.cssPolicy,extended?extendedCssPolicies:cssPolicies) || !oneOf(row.peerPolicy,extended?['external','included','notApplicable']:['external','notApplicable']) || !oneOf(row.status,extended?extendedStatuses:statuses) ||
      !Array.isArray(row.exports) || row.exports.length > 500 || new Set(row.exports).size !== row.exports.length ||
      row.exports.some(n=>typeof n !== 'string' || !/^[A-Za-z_$][A-Za-z0-9_$]{0,150}$/u.test(n))) fail();
  const values = [row.jsBytes,row.jsGzipBytes,row.jsBrotliBytes,row.cssBytes,row.cssGzipBytes,row.cssBrotliBytes];
  if (row.status === 'measured' ? !values.every(integer) : values.some(n => n !== null)) fail();
}
export function validatePublicMeasurements(data) {
  keys(data,['schemaVersion','source','distribution','bundles','history']);
  if (![1,2,3].includes(data.schemaVersion)) fail();
  const extended = data.schemaVersion === 3;
  const componentRows = data.schemaVersion >= 2;
  if (data.source !== null) {
    const s = data.source;
    keys(s,componentRows?[...sourceKeys,'components']:sourceKeys); stamp(s);
    if (!integer(s.unknownPaths)) fail();
    sourceCounts(s,s.unknownPaths);
    if (componentRows) rows({rows:s.components},1000,row=>{
      keys(row,['component',...sourceCountKeys,...(extended?['breakdown']:[])]);
      if (!componentId(row.component) || row.files > s.files || row.bytes > s.bytes ||
          (row.sloc !== null && (s.sloc === null || row.sloc > s.sloc))) fail();
      sourceCounts(row,s.unknownPaths);
      if(extended) {
        rows({rows:row.breakdown},sourceSurfaces.length+sourceCategories.length,group=>{
          keys(group,['dimension','id',...sourceCountKeys]);
          if(!['surface','category'].includes(group.dimension)||!(group.dimension==='surface'?sourceSurfaces:sourceCategories).includes(group.id)) fail();
          sourceCounts(group,s.unknownPaths);
        },group=>group.dimension+':'+group.id);
        for(const dimension of ['surface','category']) {
          const groups=row.breakdown.filter(group=>group.dimension===dimension);
          if(!groups.length||['files','bytes','unavailableLineFiles','unknownByteFiles'].some(key=>groups.reduce((sum,g)=>sum+g[key],0)!==row[key])) fail();
          const sloc=groups.filter(g=>g.sloc!==null);
          if((sloc.length?sloc.reduce((sum,g)=>sum+g.sloc,0):null)!==row.sloc) fail();
        }
      }
    },row=>row.component);
  }
  if (data.distribution !== null) {
    keys(data.distribution,['revision','measuredAt','rows']); stamp(data.distribution);
    rows(data.distribution,packages.length,distribution,r=>r.name);
  }
  if (data.bundles !== null) {
    keys(data.bundles,['revision','measuredAt','rows']); stamp(data.bundles);
    rows(data.bundles,10000,row=>bundle(row,extended),r=>extended?r.scenarioId:[r.component,r.surface,r.selection,r.route,r.cssPolicy,r.peerPolicy].join(':'));
  }
  if (data.history !== null) {
    const h = data.history;
    keys(h,['revision','measuredAt','baseRevision',...deltaKeys,...(componentRows?['components']:[])]); stamp(h);
    if (!revision(h.baseRevision) || h.baseRevision === h.revision) fail();
    lexicalDelta(h);
    if (componentRows) rows({rows:h.components},1000,row=>{
      keys(row,['component',...deltaKeys]);
      if (!componentId(row.component)) fail();
      lexicalDelta(row);
    },row=>row.component);
  }
  return data;
}
export const emptyPublicMeasurements = () => ({schemaVersion:1,source:null,distribution:null,bundles:null,history:null});
export function isPublicBundleScenario(s) {
  return s.version===1 && typeof s.minify==='boolean' && subjectId(s.component) &&
    extendedSelections.includes(s.selection) && surfaces.includes(s.surface) && extendedCssPolicies.includes(s.cssPolicy) &&
    ['external','included','notApplicable'].includes(s.peerPolicy) &&
    s.imports.every(item=>publicSpecifier(item.specifier)) && s.css.every(publicSpecifier);
}
