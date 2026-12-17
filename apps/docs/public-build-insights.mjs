import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { build } from 'esbuild';
import { files, inside } from '../../tooling/repository.mjs';
import { externals, selectedExport } from '../../product/_test-support/performance/representative-bundle-scenarios.mjs';
import { readPublicMeasurements } from './component-insights.mjs';
import { emptyPublicMeasurements, validatePublicMeasurements } from './public-insights-data.mjs';
import { projectBundleObservation } from './public-insights-projection.mjs';
import { languageFor, measureLines } from './insights-source-lines.mjs';

function counts(items) {
  const available = items.filter(item => item.sloc !== null);
  return {
    files: items.length, bytes: items.reduce((n,item) => n + item.bytes,0),
    sloc: available.length ? available.reduce((n,item) => n + item.sloc,0) : null,
    lineStatus: available.length === items.length && items.length ? 'measured' : 'partial',
    byteStatus: 'measured', unavailableLineFiles: items.length - available.length, unknownByteFiles: 0,
  };
}
function group(items, dimension) {
  return [...new Set(items.map(item => item[dimension]))].map(id => ({
    dimension, id, ...counts(items.filter(item => item[dimension] === id)),
  }));
}
function sourceSummary(root, graph, stamp) {
  const all = [], components = [];
  for (const unit of graph.components) {
    const items = [];
    for (const port of ['core','web','react','angular','vue','elements','shared','icons']) {
      for (const file of files(root,unit.path+'/'+port).filter(file => /\.(?:[cm]?[jt]sx?|css|vue|html)$/.test(file) && !/\.(?:test|spec)\./.test(file))) {
        const data = readFileSync(inside(root,file));
        const result = measureLines(data.toString('utf8'),languageFor(file));
        items.push({ bytes:data.length, sloc:result.sloc, surface:port==='icons'?'notApplicable':port,
          category:file.endsWith('.css')?'styling':port==='shared'?'componentShared':port==='web'||port==='core'?'behavior':'framework' });
      }
    }
    if (items.length) {
      all.push(...items);
      components.push({component:unit.id,...counts(items),breakdown:[...group(items,'surface'),...group(items,'category')]});
    }
  }
  return {...stamp,...counts(all),unknownPaths:0,components};
}
function scenario(component,surface,route,selection,imports,css,peerPolicy,cssPolicy) {
  return {id:[component,surface,selection,route,peerPolicy,'minified',cssPolicy].join(':'),
    version:1,component,surface,route,selection,imports,css,peerPolicy,cssPolicy,minify:true};
}
async function observe(root,s) {
  if (s.peerPolicy==='included') return projectBundleObservation(s,null,{status:'missing',files:[]});
  const code = [...s.imports.flatMap((item,i)=>item.exports.map((name,j)=>'export { '+name+' as witness'+i+'_'+j+' } from '+JSON.stringify(item.specifier)+';')),
    ...s.css.map(specifier=>'import '+JSON.stringify(specifier)+';')].join('\n');
  const result = await build({absWorkingDir:root,stdin:{contents:code,resolveDir:root,sourcefile:'insights-consumer.mjs'},
    bundle:true,write:false,metafile:true,minify:true,format:'esm',platform:'browser',target:'es2022',outdir:'.tooling/insights-preview',
    external:s.peerPolicy==='external'?(externals[s.surface]??[]):[],conditions:['browser','module','production'],logLevel:'silent',
    define:{'process.env.NODE_ENV':'"production"'}});
  const totals = {javascript:{bytes:0,gzipBytes:0,brotliBytes:0},css:{bytes:0,gzipBytes:0,brotliBytes:0}};
  const output = [];
  for (const file of result.outputFiles) {
    const category = file.path.endsWith('.css')?'css':'javascript';
    const bytes=file.contents.length, total=totals[category];
    total.bytes+=bytes; total.gzipBytes+=gzipSync(file.contents).length; total.brotliBytes+=brotliCompressSync(file.contents).length;
    const metadata=Object.entries(result.metafile.outputs).find(([name])=>inside(root,name)===file.path)?.[1];
    output.push({category,bytes,retainedInputs:Object.entries(metadata?.inputs??{}).map(([path,value])=>({path:path.replaceAll('\\','/'),bytesInOutput:value.bytesInOutput}))});
  }
  return projectBundleObservation(s,totals,{files:output,status:'measured'});
}

// Bounded public preview, distinct from reviewed packed-release measurements.
// This intentionally measures representative fixtures rather than every permutation.
export async function readDocumentationMeasurements(root,graph) {
  const reviewed=await readPublicMeasurements(root);
  if (process.env.VF_DOCS_MEASURE !== '1') return {measurements:reviewed,origins:{}};
  const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
  if (execFileSync('git',['status','--porcelain','--untracked-files=no'],{cwd:root,encoding:'utf8'}).trim()) {
    throw new Error('Documentation measurement requires a clean tracked checkout');
  }
  const stamp={revision,measuredAt:new Date().toISOString()};
  const rows=[];
  for (const unit of graph.components.filter(unit=>['button','tabs','dialog'].includes(unit.unitId))) {
    const css=unit.surfaces.web?.publicEntrypoints.find(value=>value.endsWith('.css'));
    if(css) rows.push(await observe(root,scenario(unit.id,'web','subpath','stylesheet',[],[css],'notApplicable','explicit-css-only')));
    for (const surface of ['react','angular','vue','elements']) {
      const name=selectedExport[surface]?.[unit.unitId];
      const specifier=unit.surfaces[surface]?.publicEntrypoints.find(value=>!value.endsWith('.css'));
      if(!name||!specifier) continue;
      const peer=surface==='elements'?'notApplicable':'external';
      const policy=surface==='react'?'automatic-browser-css':'no-explicit-css';
      for (const route of ['subpath','root']) {
        // Root entrypoints are not universally declared (notably Elements).
        const manifest=graph.packages.find(pkg=>pkg.id===surface).manifest;
        if(route==='root'&&!manifest.exports['.']) continue;
        const selection=surface==='elements'&&unit.unitId==='tabs'?'class-and-registration-export':'representative-named-export';
        const imports=[{specifier:route==='root'?'@vyrnforge/'+surface:specifier,exports:selection==='class-and-registration-export'?[name,'defineTabsElement']:[name]}];
        rows.push(await observe(root,scenario(unit.id,surface,route,selection,imports,[],peer,policy)));
        if(['angular','vue'].includes(surface)) rows.push(await observe(root,scenario(unit.id,surface,route,'representative-named-export',imports,[],'included',policy)));
      }
    }
  }
  const measurements={...emptyPublicMeasurements(),schemaVersion:3,source:sourceSummary(root,graph,stamp),bundles:{...stamp,rows},
    distribution:reviewed.distribution,history:reviewed.history?{...reviewed.history,components:reviewed.history.components??[]}:null};
  return {measurements:validatePublicMeasurements(measurements),origins:{source:'committed-source',bundles:'documentation-build'}};
}
