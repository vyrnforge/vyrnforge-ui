import { test, expect } from 'vitest';
import { emptyPublicMeasurements, validatePublicMeasurements } from '../../public-insights-data.mjs';
import { renderPublicInsights } from '../../public-insights.mjs';
import { projectComponentInsights, primaryBundleObservation } from '../../component-insights.mjs';
import { projectBundleObservation } from '../../public-insights-projection.mjs';
const sha = 'a'.repeat(40);
const measuredAt = '2026-01-01T00:00:00.000Z';

test('a reviewed measurements snapshot publishes only validated aggregates', () => {
  const summary = {
    revision: sha, measuredAt, files: 1, sloc: 2, bytes: 12,
    lineStatus: 'measured', byteStatus: 'measured', unknownPaths: 0,
    unavailableLineFiles: 0, unknownByteFiles: 0,
  };
  const data = { ...emptyPublicMeasurements(), schemaVersion: 2, source: {
    ...summary, components: [{ component:'component:synthetic', files: 1, sloc: 2, bytes: 12,
      lineStatus:'measured', byteStatus:'measured', unavailableLineFiles:0, unknownByteFiles:0 }],
  } };
  expect(validatePublicMeasurements(data)).toEqual(data);
  const graph = { components: [
    { id:'component:synthetic', name:'Synthetic', surfaces:{react:{publicEntrypoints:['@vyrnforge/react/synthetic']}} },
    { id:'component:other', name:'Other', surfaces:{react:{publicEntrypoints:['@vyrnforge/react/other']}} },
  ] };
  expect(projectComponentInsights(graph, data, 'component:synthetic', 'react', 1).source.sloc).toBe(2);
  expect(projectComponentInsights(graph, data, 'component:other', 'react', 0).source).toBeNull();
  expect(projectComponentInsights(graph, data, 'component:synthetic', 'web', 1)).toBeNull();
  const leaked = structuredClone(data);
  leaked.source.components[0].path = 'private-path';
  expect(() => validatePublicMeasurements(leaked)).toThrow();
  const duplicate = structuredClone(data);
  duplicate.source.components.push(duplicate.source.components[0]);
  expect(() => validatePublicMeasurements(duplicate)).toThrow();
  const html = renderPublicInsights({ components:[], packages:[], surfaces:[] }, data);
  expect(html).toContain('Covered lexical SLOC');
  expect(html).toContain('/commit/' + sha);
});

test('rejects unknown fields, fabricated availability and incompatible history',()=>{
  const data=emptyPublicMeasurements();
  expect(validatePublicMeasurements(data)).toBe(data);
  expect(()=>validatePublicMeasurements({...data,anchor:sha})).toThrow();
  const valid={...data,distribution:{revision:sha,measuredAt,rows:[{name:'@vyrnforge/react',version:'0.0.0-rebuild',status:'measured',tarballBytes:10,payloadBytes:20}]}};
  expect(validatePublicMeasurements(valid)).toBe(valid);
  for(const change of [{status:'unavailable'},{privatePath:'hidden'},{name:'@private/secret'}]){
    const next=structuredClone(valid);Object.assign(next.distribution.rows[0],change);
    expect(()=>validatePublicMeasurements(next)).toThrow();
  }
  expect(()=>validatePublicMeasurements({...data,history:{revision:sha,baseRevision:'c'.repeat(40),measuredAt,status:'measured',baseSloc:3,headSloc:4,deltaSloc:2}})).toThrow();
  const row={component:'component:button',surface:'react',selection:'representative-named-export',route:'subpath',cssPolicy:'automatic-browser-css',peerPolicy:'external',exports:['Button'],status:'measured',jsBytes:10,jsGzipBytes:8,jsBrotliBytes:7,cssBytes:3,cssGzipBytes:5,cssBrotliBytes:5};
  const bundles={...data,bundles:{revision:sha,measuredAt,rows:[row]}};
  expect(validatePublicMeasurements(bundles)).toBe(bundles);
  expect(()=>validatePublicMeasurements({...bundles,bundles:{...bundles.bundles,rows:[row,row]}})).toThrow();
  expect(()=>validatePublicMeasurements({...bundles,bundles:{...bundles.bundles,rows:[{...row,exports:['../private']}]}})).toThrow();
});

test('headline selects measured current-surface subpath, not a root or unrelated surface',()=>{
  const scenario={component:'component:button',surface:'react',route:'subpath',selection:'representative-named-export',
    cssPolicy:'automatic-browser-css',peerPolicy:'external',imports:[{exports:['Button']}]};
  const totals={javascript:{bytes:100,gzipBytes:80,brotliBytes:70},css:{bytes:25,gzipBytes:20,brotliBytes:18}};
  const row=projectBundleObservation(scenario,totals);
  expect(row.jsGzipBytes).toBe(80);
  expect(row.cssBrotliBytes).toBe(18);
  expect(projectBundleObservation(scenario,null).jsGzipBytes).toBeNull();
  expect(primaryBundleObservation([{...row,route:'root'},{...row,surface:'web'},row],'react')).toBe(row);
  expect(primaryBundleObservation([projectBundleObservation(scenario,null)],'react')).toBeNull();
  expect(primaryBundleObservation([row],'web')).toBeNull();
});

test('v3 retains exact fixture specifiers and reconciled safe output groups',()=>{
  const scenario={id:'component:button:react:representative-named-export:subpath:external:minified:automatic-browser-css',version:1,component:'component:button',surface:'react',route:'subpath',selection:'representative-named-export',cssPolicy:'automatic-browser-css',peerPolicy:'external',minify:true,imports:[{specifier:'@vyrnforge/react/button',exports:['Button']}],css:[]};
  const totals={javascript:{bytes:100,gzipBytes:80,brotliBytes:70},css:{bytes:25,gzipBytes:20,brotliBytes:18}};
  const files=[{category:'javascript',bytes:100,retainedInputs:[{path:'node_modules/@vyrnforge/react/dist/private-file.js',bytesInOutput:60},{path:'node_modules/secret-package/index.js',bytesInOutput:25}]},{category:'css',bytes:25,retainedInputs:[]}];
  const row=projectBundleObservation(scenario,totals,{files,status:'measured'});
  const data={...emptyPublicMeasurements(),schemaVersion:3,bundles:{revision:sha,measuredAt,rows:[row]}};
  expect(validatePublicMeasurements(data)).toBe(data);
  expect(row.composition.javascript).toEqual(expect.arrayContaining([{id:'@vyrnforge/react',bytes:60},{id:'other-retained',bytes:25},{id:'unattributed',bytes:15}]));
  expect(JSON.stringify(data)).not.toMatch(/secret-package|private-file|node_modules/);
  const invalid=structuredClone(data);invalid.bundles.rows[0].composition.javascript[0].bytes++;
  expect(()=>validatePublicMeasurements(invalid)).toThrow();
});
