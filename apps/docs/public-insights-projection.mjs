// Shared narrow projection of canonical measurements, never raw report output.
const counts = r => ({files:r.files,sloc:r.coveredSloc,bytes:r.coveredBytes,lineStatus:r.lineStatus,
  byteStatus:r.byteStatus,unavailableLineFiles:r.unavailableLineFiles,unknownByteFiles:r.unknownByteFiles});
export const measurementStamp = e => ({revision:e.commitSha,measuredAt:e.measuredAt});
export function projectSourceSummary(report) {
  return {...measurementStamp(report.measurement),...counts(report.views.includedRuntime),
    unknownPaths:report.measurement.source.coverage.unknownPaths,
    components:Object.entries(report.views.byComponent).map(([component,value])=>({component,...counts(value)}))};
}
export function projectBundleObservation(s,t) {
  return {component:s.component,surface:s.surface,selection:s.selection,route:s.route,cssPolicy:s.cssPolicy,peerPolicy:s.peerPolicy,
    exports:[...new Set(s.imports.flatMap(i=>i.exports))].sort(),status:t?'measured':'unavailable',
    jsBytes:t?.javascript.bytes??null,jsGzipBytes:t?.javascript.gzipBytes??null,jsBrotliBytes:t?.javascript.brotliBytes??null,
    cssBytes:t?.css.bytes??null,cssGzipBytes:t?.css.gzipBytes??null,cssBrotliBytes:t?.css.brotliBytes??null};
}
