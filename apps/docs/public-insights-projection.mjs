// Shared narrow projection of canonical measurements, never raw report output.
import { sourceViews } from '../../tooling/insights/source-report.mjs';
import { runtimeCategories } from '../../tooling/insights/source-classification.mjs';
import { compositionGroups } from './public-insights-data.mjs';
const counts = r => ({files:r.files,sloc:r.coveredSloc,bytes:r.coveredBytes,lineStatus:r.lineStatus,
  byteStatus:r.byteStatus,unavailableLineFiles:r.unavailableLineFiles,unknownByteFiles:r.unknownByteFiles});
export const measurementStamp = e => ({revision:e.commitSha,measuredAt:e.measuredAt});
function sourceBreakdown(report,component) {
  const records=report.measurement.source.records.filter(row=>row.owner.id===component&&runtimeCategories.has(row.category)&&row.availability==='included');
  const views=sourceViews(records,report.inventory);
  const group=(dimension,entries)=>Object.entries(entries).map(([id,value])=>({dimension,id,...counts(value),
    lineStatus:report.measurement.source.coverage.unknownPaths?'partial':value.lineStatus}));
  return [...group('surface',views.byExclusiveSurface),...group('category',views.byCategory)];
}
export function projectSourceSummary(report,extended=false) {
  return {...measurementStamp(report.measurement),...counts(report.views.includedRuntime),
    unknownPaths:report.measurement.source.coverage.unknownPaths,
    components:Object.entries(report.views.byComponent).map(([component,value])=>({component,...counts(value),...(extended?{breakdown:sourceBreakdown(report,component)}:{})}))};
}
function contributionGroup(input) {
  if(input==='insights-consumer.mjs') return 'fixture';
  if(input.startsWith('node_modules/')) {
    const parts=input.slice('node_modules/'.length).split('/');
    const name=parts[0].startsWith('@')?parts.slice(0,2).join('/'):parts[0];
    if(compositionGroups.includes(name)&&!['fixture','unattributed','other-retained'].includes(name)) return name;
  }
  return 'other-retained';
}
function composition(files) {
  return Object.fromEntries(['javascript','css'].map(kind=>{
    const groups=new Map();
    const add=(id,n)=>groups.set(id,(groups.get(id)??0)+n);
    for(const file of files.filter(item=>item.category===kind)) {
      let retained=0;
      for(const input of file.retainedInputs) {
        add(contributionGroup(input.path),input.bytesInOutput);
        retained+=input.bytesInOutput;
      }
      add('unattributed',file.bytes-retained);
    }
    return [kind,[...groups].filter(([,n])=>n>0).sort(([a],[b])=>a.localeCompare(b)).map(([id,bytes])=>({id,bytes}))];
  }));
}
export function projectBundleObservation(s,t,details=null) {
  return {component:s.component,surface:s.surface,selection:s.selection,route:s.route,cssPolicy:s.cssPolicy,peerPolicy:s.peerPolicy,
    exports:[...new Set(s.imports.flatMap(i=>i.exports))].sort(),status:t?'measured':'unavailable',
    jsBytes:t?.javascript.bytes??null,jsGzipBytes:t?.javascript.gzipBytes??null,jsBrotliBytes:t?.javascript.brotliBytes??null,
    cssBytes:t?.css.bytes??null,cssGzipBytes:t?.css.gzipBytes??null,cssBrotliBytes:t?.css.brotliBytes??null,
    ...(details?{scenarioId:s.id,scenarioVersion:s.version,minify:s.minify,imports:s.imports.map(i=>({specifier:i.specifier,exports:[...i.exports]})),stylesheets:[...s.css],status:t?'measured':details.status,composition:t?composition(details.files):null}:{})};
}
