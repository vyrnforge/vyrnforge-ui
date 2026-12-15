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
function bundle(row) {
  keys(row,['component','surface','selection','route','cssPolicy','peerPolicy','exports','status','jsBytes','jsGzipBytes','jsBrotliBytes','cssBytes','cssGzipBytes','cssBrotliBytes']);
  if (typeof row.component !== 'string' || !/^component:[a-z0-9][a-z0-9-]{0,100}$/u.test(row.component) ||
      !oneOf(row.surface,surfaces) || !oneOf(row.selection,selections) || !oneOf(row.route,['root','subpath']) ||
      !oneOf(row.cssPolicy,cssPolicies) || !oneOf(row.peerPolicy,['external','notApplicable']) || !oneOf(row.status,statuses) ||
      !Array.isArray(row.exports) || row.exports.length > 500 || new Set(row.exports).size !== row.exports.length ||
      row.exports.some(n=>typeof n !== 'string' || !/^[A-Za-z_$][A-Za-z0-9_$]{0,150}$/u.test(n))) fail();
  const values = [row.jsBytes,row.jsGzipBytes,row.jsBrotliBytes,row.cssBytes,row.cssGzipBytes,row.cssBrotliBytes];
  if (row.status === 'measured' ? !values.every(integer) : values.some(n => n !== null)) fail();
}
export function validatePublicMeasurements(data) {
  keys(data,['schemaVersion','source','distribution','bundles','history']);
  if (![1,2].includes(data.schemaVersion)) fail();
  const componentRows = data.schemaVersion === 2;
  if (data.source !== null) {
    const s = data.source;
    keys(s,componentRows?[...sourceKeys,'components']:sourceKeys); stamp(s);
    if (!integer(s.unknownPaths)) fail();
    sourceCounts(s,s.unknownPaths);
    if (componentRows) rows({rows:s.components},1000,row=>{
      keys(row,['component',...sourceCountKeys]);
      if (!componentId(row.component) || row.files > s.files || row.bytes > s.bytes ||
          (row.sloc !== null && (s.sloc === null || row.sloc > s.sloc))) fail();
      sourceCounts(row,s.unknownPaths);
    },row=>row.component);
  }
  if (data.distribution !== null) {
    keys(data.distribution,['revision','measuredAt','rows']); stamp(data.distribution);
    rows(data.distribution,packages.length,distribution,r=>r.name);
  }
  if (data.bundles !== null) {
    keys(data.bundles,['revision','measuredAt','rows']); stamp(data.bundles);
    rows(data.bundles,10000,bundle,r=>[r.component,r.surface,r.selection,r.route,r.cssPolicy,r.peerPolicy].join(':'));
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
  return s.version === 1 && s.minify === true && typeof s.component === 'string' && s.component.startsWith('component:') &&
    selections.includes(s.selection) && surfaces.includes(s.surface) && cssPolicies.includes(s.cssPolicy) &&
    ['external','notApplicable'].includes(s.peerPolicy);
}
