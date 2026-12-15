// Public checkout only. No private history, fresh capture, package installation,
// raw report output or new deployment infrastructure.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { measureRepository } from '../../tooling/insights/source-collector.mjs';
import { consumerScenarios } from '../../tooling/insights/bundle-scenarios.mjs';
import { esbuildVersion, measureConsumerBundle, missingBundleRouteStatus } from '../../tooling/insights/bundle-engine.mjs';
import { readPublicMeasurements } from './component-insights.mjs';
import { emptyPublicMeasurements, isPublicBundleScenario, validatePublicMeasurements } from './public-insights-data.mjs';
import { projectSourceSummary, projectBundleObservation } from './public-insights-projection.mjs';

const surfaces = ['web','react','angular','vue','elements'];
const git = (root,args) => execFileSync('git',args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const manifestAt = directory => JSON.parse(readFileSync(path.join(directory,'package.json'),'utf8'));
function stageConsumer(root,stage) {
  const scope=path.join(stage,'node_modules','@vyrnforge');
  mkdirSync(scope,{recursive:true});
  for(const name of ['core','web','icons','react','angular','vue','elements']) {
    const source=path.join(root,'packages',name), target=path.join(scope,name);
    const manifest=manifestAt(source);
    if(manifest.name!=='@vyrnforge/'+name) throw new Error('Unexpected package identity');
    mkdirSync(target);
    cpSync(path.join(source,'dist'),path.join(target,'dist'),{recursive:true});
    writeFileSync(path.join(target,'package.json'),JSON.stringify(manifest));
  }
  // Canonical React scenarios externalize React, but can retain React DOM.
  // Reuse the frozen workspace installation, with no registry resolution.
  const require=createRequire(path.join(root,'package.json'));
  const dom=path.dirname(realpathSync(require.resolve('react-dom/package.json')));
  const manifest=manifestAt(dom);
  if(manifest.name!=='react-dom'||manifest.version!==manifestAt(root).devDependencies['react-dom']||
    Object.keys(manifest.dependencies??{}).some(name=>name!=='scheduler')) throw new Error('Unexpected React DOM dependencies');
  const scheduler=path.dirname(realpathSync(createRequire(path.join(dom,'package.json')).resolve('scheduler/package.json')));
  if(manifestAt(scheduler).name!=='scheduler'||Object.keys(manifestAt(scheduler).dependencies??{}).length) throw new Error('Unexpected scheduler dependencies');
  const react=path.dirname(realpathSync(require.resolve('react/package.json')));
  if(manifestAt(react).name!=='react'||manifestAt(react).version!==manifestAt(root).devDependencies.react||
    Object.keys(manifestAt(react).dependencies??{}).length) throw new Error('Unexpected React dependencies');
  // Angular's emitted APF can retain tslib even with Angular and RxJS
  // externalized. Resolve the actual frozen dependency from its package.
  const angularRequire=createRequire(path.join(root,'packages/angular/package.json'));
  const tslib=path.dirname(realpathSync(angularRequire.resolve('tslib/package.json')));
  if(manifestAt(tslib).name!=='tslib'||Object.keys(manifestAt(tslib).dependencies??{}).length) throw new Error('Unexpected tslib dependencies');
  for(const [name,source] of [['react',react],['react-dom',dom],['scheduler',scheduler],['tslib',tslib]]) {
    cpSync(source,path.join(stage,'node_modules',name),{recursive:true,
      filter:file=>!path.relative(source,file).split(path.sep).includes('node_modules')});
  }
}
export async function measureDocumentationBuild(root,graph) {
  const revision=git(root,['rev-parse','HEAD']);
  if(!/^[a-f0-9]{40}$/u.test(revision)||git(root,['status','--porcelain','--untracked-files=no'])) {
    if(process.env.CI||process.env.GITHUB_ACTIONS) throw new Error('Public measurement requires a clean checkout');
    return null;
  }
  if(manifestAt(root).devDependencies.esbuild!==esbuildVersion) throw new Error('Unexpected bundle toolchain');
  const report=measureRepository(root);
  if(report.measurement.commitSha!==revision) throw new Error('Source revision changed');
  const summary={...emptyPublicMeasurements(),schemaVersion:3,source:projectSourceSummary(report,true)};
  const stage=mkdtempSync(path.join(tmpdir(),'vf-docs-consumer-'));
  try {
    stageConsumer(root,stage);
    const docsGraph={...graph,components:graph.components.map(component=>({...component,
      surfaces:Object.fromEntries(Object.entries(component.surfaces).filter(([surface])=>surfaces.includes(surface)))}))};
    const plan=await consumerScenarios(docsGraph,stage,{allComponents:true});
    const scenarios=plan.scenarios.filter(isPublicBundleScenario);
    if(!scenarios.length||scenarios.length>2500) throw new Error('Unexpected public scenario count');
    const rows=[];
    for(const scenario of scenarios) {
      let result=null,status='missing';
      // Only React has an independently staged peer-included closure in
      // documentation previews. Other included-peer scenarios remain absent
      // until a compatible reviewed packed observation is available.
      if(scenario.peerPolicy!=='included'||scenario.surface==='react') {
        try { result=await measureConsumerBundle(stage,scenario); }
        catch(error) { status=await missingBundleRouteStatus(stage,scenario,error); }
      }
      rows.push(projectBundleObservation(scenario,result?.totals??null,{files:result?.files??[],status}));
    }
    summary.bundles={revision,measuredAt:report.measurement.measuredAt,rows};
    const button=summary.source.components.find(row=>row.component==='component:button');
    const measured=(surface,route,selection)=>rows.find(row=>row.component==='component:button'&&row.surface===surface&&
      row.route===route&&row.selection===selection&&row.minify&&row.peerPolicy!=='included'&&row.status==='measured');
    if(!button||!(button.sloc>0)||
      !(measured('react','subpath','representative-named-export')?.jsGzipBytes>0)||
      !(measured('react','root','representative-named-export')?.jsGzipBytes>0)||
      !(measured('web','subpath','stylesheet')?.cssGzipBytes>0)||
      !(measured('angular','subpath','representative-named-export')?.jsGzipBytes>0)||
      !(measured('vue','subpath','representative-named-export')?.jsGzipBytes>0)||
      !rows.some(row=>row.component==='component:tabs'&&row.surface==='elements'&&row.selection==='class-and-registration-export'&&row.route==='subpath'&&row.status==='measured'&&row.jsGzipBytes>0)) throw new Error('Required public measurement witness unavailable');
    if(git(root,['rev-parse','HEAD'])!==revision||git(root,['status','--porcelain','--untracked-files=no'])) throw new Error('Checkout changed during measurement');
    return validatePublicMeasurements(summary);
  } finally {rmSync(stage,{recursive:true,force:true});}
}
const sessions=new Map();
export function readDocumentationMeasurements(root,graph) {
  if(!sessions.has(root)) sessions.set(root,(async()=>{
    const reviewed=await readPublicMeasurements(root);
    let current;
    try {current=await measureDocumentationBuild(root,graph);}
    catch {
      if(process.env.CI||process.env.GITHUB_ACTIONS) throw new Error('Public documentation measurement failed');
      return {measurements:reviewed,origins:{}};
    }
    if(!current) return {measurements:reviewed,origins:{}};
    const measurements={...current,distribution:reviewed.distribution,
      history:reviewed.history?{...reviewed.history,components:reviewed.history.components??[]}:null};
    return {measurements:validatePublicMeasurements(measurements),origins:{source:'committed-source',bundles:'documentation-build'}};
  })());
  return sessions.get(root);
}
