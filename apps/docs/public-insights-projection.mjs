import { compositionGroups } from './public-insights-data.mjs';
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
