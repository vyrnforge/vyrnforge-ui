import {test,expect} from 'vitest';
import {outputBytes,compareRoutes} from '../../component-insights-analysis.mjs';
const root={component:'component:button',surface:'react',selection:'representative-named-export',route:'root',cssPolicy:'automatic-browser-css',peerPolicy:'external',exports:['Button'],status:'measured',jsBytes:100,jsGzipBytes:80,jsBrotliBytes:70,cssBytes:30,cssGzipBytes:20,cssBrotliBytes:18};
const sub={...root,route:'subpath',jsGzipBytes:75};
test('compares separate outputs for one compatible pair',()=>{
  expect(compareRoutes([root,sub],sub,'gzip')).toEqual({root:{javascript:80,css:20},subpath:{javascript:75,css:20},javascriptDelta:-5,cssDelta:0});
  expect(compareRoutes([root,sub],root,'brotli').javascriptDelta).toBe(0);
});
test('rejects incompatible, duplicate and unavailable pairs',()=>{
  for(const change of [{exports:['Other']},{surface:'web'},{cssPolicy:'no-explicit-css'},{peerPolicy:'included'},{status:'unavailable'},{component:'component:dialog'}]) expect(compareRoutes([root,{...sub,...change}],root,'gzip')).toBeNull();
  expect(compareRoutes([root,root,sub],root,'gzip')).toBeNull();
  expect(outputBytes({...root,status:'unavailable'},'gzip')).toEqual({javascript:null,css:null});
  expect(outputBytes({...root,selection:'stylesheet'},'gzip')).toEqual({javascript:null,css:20});
});
